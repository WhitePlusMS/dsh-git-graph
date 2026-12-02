import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// External repositories advance independently of the selected dirty working tree.
export async function checkRemoteOperations({ page, graph, frontend, frontendPath, backend, git, select, output }) {
  const seed = join(output, 'remote-seed')
  git(output, 'clone', frontend, seed)
  git(seed, 'config', 'user.name', 'Remote Fixture')
  git(seed, 'config', 'user.email', 'remote@example.invalid')
  const bare = name => {
    const path = join(output, name + '.git').replaceAll('\\\\', '/')
    mkdirSync(path)
    git(path, 'init', '--bare')
    git(seed, 'push', path, 'main')
    return path
  }
  const alpha = bare('alpha'), beta = bare('beta')
  const base = git(frontend, 'rev-parse', 'HEAD')
  const backendRefs = git(backend, 'show-ref', '--head')
  const path = join(frontend, 'shared.txt')
  writeFileSync(path, 'staged\n')
  git(frontend, 'add', 'shared.txt')
  writeFileSync(path, 'unstaged\n')
  const index = git(frontend, 'ls-files', '--stage')
  const refs = ref => git(frontend, 'for-each-ref', '--format=%(objectname)', ref)
  const stable = () => {
    assert.equal(git(frontend, 'symbolic-ref', 'HEAD'), 'refs/heads/main')
    assert.equal(git(frontend, 'rev-parse', 'main'), base)
    assert.equal(git(frontend, 'ls-files', '--stage'), index)
    assert.equal(readFileSync(path, 'utf8'), 'unstaged\n')
    assert.equal(git(backend, 'show-ref', '--head'), backendRefs)
  }
  await select(graph, frontend, frontendPath)
  const panel = graph.locator('[data-remote-settings]')
  const settings = async () => {
    if (!await panel.isVisible()) await graph.locator('[data-settings-trigger]').click()
    await panel.waitFor()
  }
  const dialog = graph.locator('[data-remote-dialog]')
  const row = name => panel.locator('[data-remote-name="' + name + '"]')
  const click = async (name, action) => {
    await settings()
    await row(name).locator('[data-remote-action="' + action + '"]').click()
    await dialog.waitFor()
  }
  const ok = async () => {
    await dialog.locator('button[type=submit]').click()
    await dialog.waitFor({ state: 'hidden' })
    await graph.getByRole('status').filter({ hasText: '正在执行远端操作' }).waitFor({ state: 'hidden', timeout: 18000 })
  }
  const add = async (name, url, immediate) => {
    await settings()
    await panel.locator('[data-remote-add]').click()
    await dialog.getByLabel('名称', { exact: true }).fill(name)
    await dialog.getByLabel('Fetch URL', { exact: true }).fill(url)
    assert.equal(await dialog.getByRole('checkbox').isChecked(), true)
    if (!immediate) await dialog.getByRole('checkbox').uncheck()
    await ok()
  }
  const closeSettings = async () => { if (await panel.isVisible()) await graph.locator('[data-settings-trigger]').click() }
  const dismissError = async () => {
    const error = graph.getByRole('dialog', { name: '远端配置', exact: true })
    await graph.locator('[data-remote-error]').waitFor()
    await error.getByRole('button', { name: '关闭' }).click()
  }
  try {
    await add('origin', alpha, true)
    assert.equal(refs('refs/remotes/origin/main'), base)
    await add('backup', beta, false)
    assert.equal(refs('refs/remotes/backup/main'), '')
    await click('backup', 'edit')
    await dialog.getByLabel('名称', { exact: true }).fill('mirror')
    await dialog.getByLabel('Push URL', { exact: true }).fill(alpha)
    await ok()
    assert.equal(git(frontend, 'remote', 'get-url', '--push', 'mirror'), alpha)
    assert.equal(git(frontend, 'remote', 'get-url', 'mirror'), beta)
    await click('mirror', 'edit')
    await dialog.getByLabel('Push URL', { exact: true }).fill('')
    await ok()
    assert.equal(git(frontend, 'remote', 'get-url', '--push', 'mirror'), beta)

    git(seed, 'commit', '--allow-empty', '-m', 'Advanced on both remote repositories')
    const tip = git(seed, 'rev-parse', 'HEAD')
    git(seed, 'push', alpha, 'main', 'HEAD:refs/heads/obsolete')
    git(seed, 'push', beta, 'main')
    await closeSettings()
    await graph.getByRole('button', { name: '刷新', exact: true }).click()
    assert.equal(refs('refs/remotes/origin/main'), base)
    await click('origin', 'fetch')
    assert.equal(await dialog.getByLabel('Prune', { exact: true }).isChecked(), false)
    assert.equal(await dialog.getByLabel('Prune Tags', { exact: true }).isChecked(), false)
    await ok()
    assert.equal(refs('refs/remotes/origin/main'), tip)
    assert.equal(refs('refs/remotes/mirror/main'), '')
    stable()
    await settings()
    await page.screenshot({ path: join(output, 'remote-settings.png') })
    await row('origin').getByRole('button', { name: '隐藏此远端的分支' }).click()
    await closeSettings()
    await graph.locator('[data-commit-hash="' + tip + '"]').waitFor({ state: 'hidden' })
    await settings()
    await row('origin').getByRole('button', { name: '显示此远端的分支' }).click()
    await closeSettings()
    await graph.locator('[data-commit-hash="' + tip + '"]').waitFor()
    await graph.locator('[data-fetch-all]').click()
    await page.waitForFunction(() => !document.querySelector('[data-fetch-all]')?.disabled)
    assert.equal(refs('refs/remotes/mirror/main'), tip)
    stable()
    git(alpha, 'update-ref', '-d', 'refs/heads/obsolete')
    await click('origin', 'prune')
    await dialog.getByRole('button', { name: '取消' }).click()
    assert.equal(refs('refs/remotes/origin/obsolete'), tip)
    await click('origin', 'prune')
    await ok()
    assert.equal(refs('refs/remotes/origin/obsolete'), '')
    git(frontend, 'tag', 'local-only-for-prune')
    await click('origin', 'fetch')
    await dialog.getByLabel('Prune Tags', { exact: true }).check()
    await ok()
    await dismissError()
    assert.equal(refs('refs/tags/local-only-for-prune'), base)
    await click('origin', 'fetch')
    await dialog.getByLabel('Prune', { exact: true }).check()
    await dialog.getByLabel('Prune Tags', { exact: true }).check()
    await ok()
    assert.equal(refs('refs/tags/local-only-for-prune'), '')
    await add('offline', join(output, 'does-not-exist.git'), true)
    await dismissError()
    assert.ok(git(frontend, 'remote').includes('offline'))
    for (const name of ['offline', 'mirror', 'origin']) {
      await click(name, 'remove')
      await ok()
    }
    assert.equal(git(frontend, 'remote'), '')
    stable()
  } finally {
    git(frontend, 'restore', '--source=HEAD', '--staged', '--worktree', 'shared.txt')
    for (const name of git(frontend, 'remote').split(/\r?\n/u).filter(Boolean)) git(frontend, 'remote', 'remove', name)
    if (refs('refs/tags/local-only-for-prune')) git(frontend, 'tag', '-d', 'local-only-for-prune')
  }
}
