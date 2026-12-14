// Run stage-1/verify.mjs in pack mode first, then: node stash.mjs PACK_DIRECTORY
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

const pack = resolve(process.argv[2])
const packed = JSON.parse(readFileSync(join(pack, 'summary.json'), 'utf8'))
assert.ok(packed.passed && packed.mode === 'pack')
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex')
assert.equal(digest(join(pack, packed.artifacts.archive.path)), packed.packageSha256)
assert.equal(digest(join(pack, packed.artifacts.installedClient.path)), packed.installedClientSha256)
const output = mkdtempSync(join(pack, 'stash-web-'))
const home = join(pack, 'home')
const repo = join(output, 'repository')
const git = (...args) => execFileSync('git', ['--no-optional-locks', '-C', repo, ...args], { encoding: 'utf8', windowsHide: true }).trimEnd()
const write = (name, body) => writeFileSync(join(repo, name), body)
const read = name => existsSync(join(repo, name)) ? readFileSync(join(repo, name), 'utf8') : null
mkdirSync(repo)
git('init', '-b', 'main')
git('config', 'user.name', 'Stash fixture')
git('config', 'user.email', 'stash@example.invalid')
git('config', 'core.autocrlf', 'false')
write('tracked.txt', 'base\n')
git('add', 'tracked.txt')
git('commit', '-m', 'Base for stash acceptance')
const base = git('rev-parse', 'HEAD')
write('tracked.txt', 'indexed\n')
git('add', 'tracked.txt')
write('tracked.txt', 'working\n')
write('extra.txt', 'untracked\n')

// Register only this run's repository in the isolated, packaged Web profile.
const id = randomUUID()
const now = new Date().toISOString()
writeFileSync(join(home, 'storages/workspace.json'), JSON.stringify({
  unit: { name: 'workspace', version: 2 },
  global: { initialized: true, workspaceIds: [id], archivedSessionIds: [], pinnedSessionIds: [], defaultWorkspaceId: id },
  tables: { workspaces: { [id]: { path: repo, title: 'Stash fixture', sessionIds: [], createdAt: now, updatedAt: now } } },
}))
const probe = createServer()
const preferred = await new Promise(resolve => {
  probe.once('error', error => { if (error.code === 'EADDRINUSE') resolve(0); else throw error })
  probe.listen(7981, '127.0.0.1', () => probe.close(() => resolve(7981)))
})
const npm = join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')
const cli = process.env.DSH_CLI_JS ?? join(execFileSync(process.execPath, [npm, 'root', '-g'], { encoding: 'utf8' }).trim(), '@deepseek-ai/dsh/lib/bin.js')
const server = spawn(process.execPath, [cli, 'web', '--host', '127.0.0.1', '--port', String(preferred), '--no-open'], {
  cwd: repo, env: { ...process.env, DSH_HOME: home }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
})
const closed = once(server, 'close')
let log = ''
for (const stream of [server.stdout, server.stderr]) stream.on('data', chunk => { log += chunk.toString() })
const results = []
const state = () => ({
  branch: git('branch', '--show-current'), head: git('rev-parse', 'HEAD'), entries: git('ls-files', '--stage'),
  status: git('status', '--porcelain'), tracked: read('tracked.txt'), extra: read('extra.txt'), stashes: git('stash', 'list', '--format=%gd %H %gs'),
})
const save = name => results.push({ name, ...state() })
const until = async predicate => {
  for (let i = 0; i < 180; i++) {
    if (predicate()) return
    if (server.exitCode !== null) throw Error('DSH exited before the check completed')
    await delay(150)
  }
  throw Error('Timed out waiting for ' + predicate)
}
let context, page, origin, failure
try {
  const urlPattern = /http:\/\/127\.0\.0\.1:\d+\/\?token=[\w-]+/u
  await until(() => urlPattern.test(log))
  const url = log.match(urlPattern)[0]
  origin = new URL(url).origin
  context = await chromium.launchPersistentContext(join(output, 'chrome'), {
    channel: 'chrome', executablePath: process.env.CHROME_PATH, headless: true,
    viewport: { width: 1500, height: 900 }, locale: 'zh-CN',
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  page = context.pages()[0]
  page.setDefaultTimeout(15000)
  await page.addLocatorHandler(page.getByRole('dialog', { name: '预览版说明' }), dialog => dialog.getByRole('button', { name: '继续' }).click())
  await page.addLocatorHandler(page.getByRole('dialog', { name: '开始使用' }), dialog => dialog.getByRole('button', { name: '关闭' }).click())
  await page.goto(url)
  const chooser = page.getByRole('button', { name: '选择工作区', exact: true })
  const workspace = page.getByRole('menuitem', { name: 'Stash fixture', exact: true })
  // First-run welcome dialogs can close the workspace menu while Playwright is selecting it.
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!await workspace.isVisible()) await chooser.click()
    try { await workspace.click({ timeout: 3500 }); break }
    catch (error) { if (error.name !== 'TimeoutError' || attempt === 3) throw error }
  }
  const graph = page.locator('[data-git-graph]')
  const sidebar = page.getByRole('button', { name: '打开右侧边栏', exact: true })
  const guide = page.getByRole('button', { name: /dsh-git-graph 查看提交/u })
  for (let i = 0; i < 3; i++) {
    await graph.or(sidebar).or(guide).filter({ visible: true }).first().waitFor()
    if (await graph.isVisible()) break
    await (await sidebar.isVisible() ? sidebar : guide).click()
  }
  const work = graph.locator('[data-worktree-row]')
  const row = hash => graph.locator('[data-commit-hash="' + hash + '"]')
  const dialog = graph.locator('[data-remote-dialog]')
  const menu = graph.locator('[data-stash-action]')
  const capture = name => page.screenshot({ path: join(output, name + '.png') })
  const refresh = async () => {
    await graph.getByRole('button', { name: '刷新', exact: true }).click()
    await graph.locator('[aria-busy=true]').first().waitFor({ state: 'hidden' })
  }
  const open = async (target, key = false) => {
    if (key) { await target.focus(); await page.keyboard.press('Shift+F10') }
    else await target.click({ button: 'right' })
    await menu.first().waitFor()
  }
  const choose = async action => {
    await graph.locator('[data-stash-action="' + action + '"]').click()
    await dialog.waitFor()
  }
  const submit = async () => {
    await dialog.locator('button[type=submit]').click()
    await dialog.waitFor({ state: 'hidden' })
    await graph.locator('[data-remote-feedback] [role=status]').waitFor({ state: 'hidden' })
  }
  const cancel = async () => { await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' }) }
  const error = graph.locator('[data-remote-error]')
  const dismiss = async () => { await graph.locator('[data-remote-feedback] button').click(); await error.waitFor({ state: 'hidden' }) }
  const clearChanges = () => {
    git('restore', '--source=HEAD', '--staged', '--worktree', 'tracked.txt')
    git('clean', '-f', '--', 'extra.txt')
  }
  const stashList = () => git('stash', 'list', '--format=%H')
  // The graph shell mounts first, then the selected repository mounts its own controls.
  await row(base).waitFor()
  await graph.locator('[data-fetch-all]').waitFor()
  // The snapshot arrives before repository action preferences on a fresh DSH session.
  await graph.locator('[data-settings-trigger]').click()
  await graph.locator('[data-settings-tab="remote"]').click()
  await graph.locator('[data-remote-settings]').waitFor()
  await graph.locator('[data-settings-trigger]').click()
  const first = state()
  await open(work, true)
  await choose('pushStash')
  assert.equal(await dialog.getByRole('textbox').inputValue(), '')
  assert.ok(await dialog.getByRole('checkbox').isChecked())
  await capture('save')
  await cancel()
  assert.deepEqual(state(), first)
  save('Cancel save leaves index, worktree and stack intact')
  await open(work)
  await choose('pushStash')
  await dialog.getByRole('checkbox').uncheck()
  await submit()
  assert.equal(read('extra.txt'), first.extra)
  const original = stashList()
  assert.match(original, /^[a-f0-9]{40}$/u)
  assert.equal(read('tracked.txt'), 'base\n')
  assert.equal(git('diff', '--cached'), '')
  assert.match(git('stash', 'list'), /WIP on main/u)
  save('Save without untracked files or message')
  const badge = hash => row(hash).locator('[data-stash-ref]').first()
  await open(badge(original), true)
  assert.deepEqual(await menu.evaluateAll(items => items.map(item => item.dataset.stashAction)),
    ['applyStash', 'branchFromStash', 'popStash', 'dropStash', 'copyName', 'copyHash'])
  await capture('stash-menu')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), original)
  await open(row(original).locator('.dsh-git-graph-subject'))
  await graph.locator('[data-stash-action=copyName]').click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'refs/stash@{0}')
  await open(graph.locator('[data-commit-node="' + original + '"]'))
  await choose('applyStash')
  assert.equal(await dialog.getByRole('checkbox').isChecked(), false)
  await submit()
  assert.equal(stashList(), original)
  assert.equal(read('tracked.txt'), first.tracked)
  assert.equal(git('diff', '--cached'), '')
  save('Apply without restoring index')
  clearChanges()
  await open(badge(original))
  await choose('applyStash')
  await dialog.getByRole('checkbox').check()
  await capture('apply-index')
  await submit()
  assert.equal(stashList(), original)
  assert.equal(git('show', ':tracked.txt'), 'indexed')
  assert.equal(read('tracked.txt'), first.tracked)
  write('extra.txt', 'untracked\n')
  save('Apply restores staged and unstaged layers')
  await open(work)
  await choose('pushStash')
  await dialog.getByRole('textbox').fill('with untracked')
  await page.keyboard.press('Enter')
  await until(() => stashList().split('\n').length === 2)
  const newest = git('rev-parse', 'stash@{0}')
  await row(newest).waitFor()
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('show', newest + '^3:extra.txt'), 'untracked')
  assert.match(git('stash', 'list'), /with untracked/u)
  save('Save with message and untracked parent')
  await open(badge(newest))
  await choose('dropStash')
  write('tracked.txt', 'external change\n')
  git('stash', 'push', '-m', 'external stack move')
  const moved = state()
  await submit()
  assert.match(await error.innerText(), /Stash 栈已变化/u)
  assert.deepEqual(state(), moved)
  await capture('stale-stack')
  await dismiss()
  save('Stale confirmation rejects a renumbered stack')
  const external = git('rev-parse', 'stash@{0}')
  await open(badge(external))
  await choose('dropStash')
  assert.equal(await dialog.locator('input').count(), 0)
  await dialog.getByRole('button', { name: '取消' }).click()
  assert.deepEqual(state(), moved)
  await open(badge(external))
  await choose('dropStash')
  await submit()
  assert.equal(stashList(), newest + '\n' + original)
  assert.equal(git('status', '--porcelain'), '')
  save('Drop removes only the confirmed entry')
  await open(badge(newest))
  await choose('popStash')
  assert.equal(await dialog.getByRole('checkbox').isChecked(), false)
  await dialog.getByRole('checkbox').check()
  await submit()
  assert.deepEqual(state(), { ...first, stashes: state().stashes })
  assert.equal(stashList(), original)
  save('Pop restores worktree, index and untracked file, then removes exactly one entry')
  clearChanges()
  await open(badge(original))
  await choose('branchFromStash')
  assert.ok(await dialog.locator('button[type=submit]').isDisabled())
  await dialog.getByRole('textbox').fill('invalid.')
  assert.ok(await dialog.locator('button[type=submit]').isDisabled())
  await dialog.getByRole('textbox').fill('accepted-stash')
  await capture('branch-from-stash')
  await submit()
  assert.equal(stashList(), '')
  assert.equal(git('branch', '--show-current'), 'accepted-stash')
  assert.equal(git('rev-parse', 'HEAD'), base)
  assert.equal(git('show', ':tracked.txt'), 'indexed')
  assert.equal(read('tracked.txt'), 'working\n')
  save('Create branch at the stash base and restore its index')
  await open(work)
  await choose('pushStash')
  await submit()
  const conflict = stashList()
  write('tracked.txt', 'conflicting commit\n')
  git('add', 'tracked.txt')
  git('commit', '-m', 'Conflicting line')
  await refresh()
  await open(badge(conflict))
  await choose('popStash')
  await submit()
  assert.match(await error.innerText(), /CONFLICT/u)
  assert.equal(stashList(), conflict)
  assert.match(git('status', '--porcelain'), /UU tracked.txt/u)
  assert.equal(git('ls-files', '--unmerged').split('\n').length, 3)
  await capture('pop-conflict')
  save('Pop conflict retains the original stash and all three index stages')
  await dismiss()
  git('config', 'git-graph.contextMenuActionsVisibility.stash.drop', 'false')
  git('config', 'git-graph.dialog.general.referenceInputSpaceSubstitution', 'Hyphen')
  git('config', 'git-graph.dialog.popStash.reinstateIndex', 'true')
  await refresh()
  await open(badge(conflict))
  await graph.locator('[data-stash-action=dropStash]').waitFor({ state: 'detached' })
  await choose('popStash')
  assert.ok(await dialog.getByRole('checkbox').isChecked())
  await cancel()
  await open(badge(conflict))
  await choose('branchFromStash')
  await dialog.getByRole('textbox').fill('saved work')
  assert.equal(await dialog.getByRole('textbox').inputValue(), 'saved-work')
  await cancel()
  save('Repository options hide Drop and preselect Pop index restoration')
} catch (error) {
  failure = String(error.stack ?? error).replace(/([?&]token=)[\w-]+/gu, '$1[redacted]')
  if (page) {
    await page.screenshot({ path: join(output, 'failure.png') }).catch(() => {})
    writeFileSync(join(output, 'failure.txt'), await page.locator('body').innerText().catch(() => ''))
  }
} finally {
  writeFileSync(join(output, 'web.log'), log.replace(/([?&]token=)[\w-]+/gu, '$1[redacted]'))
  await context?.close()
  server.kill()
  await closed
  const portClosed = origin ? await fetch(origin).then(() => false, () => true) : null
  const receipt = { passed: !failure && portClosed === true, failure, origin, portClosed, repo, results,
    candidate: packed.sourceInput.head, packageSha256: packed.packageSha256, installedClientSha256: packed.installedClientSha256 }
  writeFileSync(join(output, 'summary.json'), JSON.stringify(receipt, null, 2))
  console.log(JSON.stringify({ passed: receipt.passed, checks: results.length, failure, receipt: join(output, 'summary.json') }))
  if (!receipt.passed) process.exitCode = 1
}
