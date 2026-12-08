/**
 * Development loop: rebuild on save and mirror the artifacts into the installed
 * profile copy.
 *
 * Why a mirror and not a symlink install: the Host half imports real runtime
 * packages (`@deepseek-ai/dsh-typert-protocol`, `@deepseek-ai/dsh-tools`). A
 * symlinked package resolves those from this workspace's `node_modules`, giving
 * the Harness a second instance of its own protocol module. The profile copy
 * keeps resolution identical to the released `.tgz`.
 *
 * What reloads and what does not:
 *   - Client half (`lib/client.js`): `dsh-client-hmr` polls the installed entry
 *     every 500 ms and swaps the plugin into the open page. No publish, no page
 *     refresh, no Host restart. Plugin React state is reset by the swap.
 *   - Host half (`lib/index.js`): loaded once at Host start. Restart the Host
 *     (or `dsh web`) to pick it up.
 *
 * Prepare a complete copy before swapping the installed package directory.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, watch } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PACKAGE = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).name
const DEBOUNCE_MS = 120

/** Either an explicit target (DSH_PLUGIN_DIR) or every profile that has the plugin. */
function resolveTargets() {
  const explicit = process.env.DSH_PLUGIN_DIR
  if (explicit !== undefined && explicit.length > 0) {
    const dir = resolve(explicit)
    const manifest = join(dir, 'package.json')
    if (!existsSync(manifest) || JSON.parse(readFileSync(manifest, 'utf8')).name !== PACKAGE) throw new Error(`DSH_PLUGIN_DIR 不是 ${PACKAGE} 安装目录：${dir}`)
    return [{ label: 'DSH_PLUGIN_DIR', dir }]
  }
  const base = join(homedir(), '.dsh', 'profiles')
  if (!existsSync(base)) return []
  const targets = []
  for (const profile of readdirSync(base)) {
    const dir = join(base, profile, 'node_modules', PACKAGE)
    if (existsSync(join(dir, 'package.json'))) targets.push({ label: `profile ${profile}`, dir })
  }
  return targets
}

function renameWithRetry(from, to) {
  const delays = [0, 40, 120, 300, 700]
  let failure
  for (const delay of delays) {
    if (delay > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delay)
    try {
      renameSync(from, to)
      return
    } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error
      failure = error
    }
  }
  throw failure
}

/** Mirror what an install needs: the built entries, the dictionaries, the patch. */
const MIRRORED = ['lib', 'locale']
const MIRRORED_FILES = ['cordis.patch.yml', 'package.json']

export function sync(targetDir) {
  const target = realpathSync(targetDir)
  const parent = dirname(target)
  const prefix = join(parent, '.' + basename(target) + '-sync-')
  if (target === realpathSync(ROOT) || parent === target) throw new Error('同步目标必须是独立安装目录')
  const staging = mkdtempSync(prefix)
  if (dirname(staging) !== parent || !staging.startsWith(prefix)) throw new Error('同步临时目录不在目标旁边')
  const next = join(staging, 'next')
  const previous = join(staging, 'previous')
  let keepBackup = false
  try {
    cpSync(target, next, { recursive: true, verbatimSymlinks: true })
    for (const name of [...MIRRORED, ...MIRRORED_FILES]) {
      const destination = join(next, name)
      rmSync(destination, { recursive: true, force: true })
      cpSync(join(ROOT, name), destination, { recursive: true })
    }
    renameWithRetry(target, previous)
    try {
      renameWithRetry(next, target)
    } catch (error) {
      try { renameWithRetry(previous, target) }
      catch (rollback) {
        keepBackup = true
        throw new AggregateError([error, rollback], `恢复安装目录失败，上一版保存在 ${previous}`)
      }
      throw error
    }
  } finally {
    if (!keepBackup) {
      try { rmSync(staging, { recursive: true, force: true }) }
      catch (error) { console.warn('[dev] 同步临时目录仍被占用：', staging, error) }
    }
  }
}

function build() {
  execFileSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs')], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, DSH_BUILD_ID: new Date().toISOString() } })
}

function main() {
  const targets = resolveTargets()
  if (targets.length === 0) {
    console.error(`[dev] 没找到已安装的 ${PACKAGE}。先执行一次 dsh plugin --profile <name> add <包地址>，`)
    console.error('[dev] 或者用 DSH_PLUGIN_DIR 指向插件安装目录。')
    process.exitCode = 1
    return
  }
  for (const target of targets) console.log(`[dev] 目标：${target.label} → ${target.dir}`)

  function pass(label) {
    try {
      build()
    } catch {
      console.error(`[dev] 构建失败（${label}），安装目录保持上一版，不写入半成品。`)
      return
    }
    for (const target of targets) {
      try {
        sync(target.dir)
        console.log(`[dev] ${new Date().toLocaleTimeString()} ${label} → 已同步到 ${target.label}`)
      } catch (error) {
        console.error(`[dev] ${target.label} 同步失败：`, error)
      }
    }
  }
  pass('初始同步')

  let timer
  const schedule = label => {
    clearTimeout(timer)
    timer = setTimeout(() => pass(label), DEBOUNCE_MS)
  }
  const watchers = [
    watch(join(ROOT, 'src'), { recursive: true }, () => schedule('src 变更')),
    watch(join(ROOT, 'locale'), { recursive: true }, () => schedule('locale 变更')),
    watch(ROOT, (_event, file) => { if (file !== null && MIRRORED_FILES.includes(file)) schedule(`${file} 变更`) }),
  ]
  console.log('[dev] 监听中：src/、locale/、package.json、cordis.patch.yml。Host 改动需重启。Ctrl+C 结束。')
  const shutdown = () => {
    clearTimeout(timer)
    for (const watcher of watchers) watcher.close()
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

if (import.meta.main) main()
