import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Bare repositories use an unrelated HEAD so only the actual destination ref can pass.
export async function checkPushLocalBranch({ page, graph, frontend, frontendPath, backend, git, select, output }) {
  const feature = git(frontend, 'rev-parse', 'feature'), base = git(frontend, 'rev-parse', 'main')
  const backendRefs = git(backend, 'show-ref', '--head')
  const file = join(frontend, 'shared.txt')
  const makeRemote = name => {
    const bare = join(output, 'push-' + name + '.git')
    mkdirSync(bare)
    git(bare, 'init', '--bare', '-b', 'unused')
    git(frontend, 'remote', 'add', name, bare.replaceAll('\\\\', '/'))
    return bare
  }
  const dest = repo => git(repo, 'for-each-ref', '--format=%(objectname)', 'refs/heads/feature')
  const upstream = () => git(frontend, 'for-each-ref', '--format=%(upstream:short)', 'refs/heads/feature')
  const checkout = graph.locator('[data-git-graph-branch-trigger]')
  const command = graph.locator('[data-branch-action=push]')
  const menu = graph.locator('[data-branch-menu]')
  const dialog = graph.locator('[data-remote-dialog=pushBranch]')
  const openMenu = async ref => {
    await checkout.click()
    await graph.locator('[data-git-graph-dropdown] [data-branch-ref="' + ref + '"]').click({ button: 'right' })
    await menu.waitFor()
  }
  const open = async () => {
    await openMenu('refs/heads/feature')
    await command.click()
    await dialog.waitFor()
  }
  const confirm = async () => {
    await dialog.getByRole('button', { name: '确认推送' }).click()
    await dialog.waitFor({ state: 'hidden' })
    await graph.locator('[data-remote-feedback] [role=status]').waitFor({ state: 'hidden', timeout: 25000 })
  }
  const reload = async () => {
    await select(graph, backend, 'backend/shared')
    await select(graph, frontend, frontendPath)
  }
  writeFileSync(file, 'staged while pushing\n')
  git(frontend, 'add', 'shared.txt')
  writeFileSync(file, 'working while pushing\n')
  const index = git(frontend, 'ls-files', '--stage')
  try {
    await select(graph, frontend, frontendPath)
    await openMenu('refs/heads/feature')
    assert.equal(await command.count(), 0)
    await page.keyboard.press('Escape')
    if (await checkout.getAttribute('aria-expanded') === 'true') await checkout.click()

    const origin = makeRemote('origin')
    await reload()
    await open()
    assert.deepEqual(await dialog.locator('b i').allTextContents(), ['feature', 'origin'])
    assert.equal(await dialog.locator('[data-push-remotes]').count(), 0)
    const setUpstream = dialog.getByLabel('设置上游', { exact: true })
    assert.equal(await setUpstream.isChecked(), true)
    await page.keyboard.press('Escape')
    assert.equal(dest(origin), '')
    await open()
    await setUpstream.uncheck()
    await confirm()
    assert.equal(dest(origin), feature)
    assert.equal(upstream(), '')
    await open()
    await confirm()
    assert.equal(upstream(), 'origin/feature')

    const alpha = makeRemote('alpha'), zeta = makeRemote('zeta')
    git(frontend, 'config', 'remote.pushDefault', 'zeta')
    git(frontend, 'config', 'branch.feature.pushRemote', 'alpha')
    await reload()
    await open()
    const choose = dialog.locator('[data-push-remotes]')
    await choose.locator('summary').click()
    assert.equal(await choose.getByLabel('alpha', { exact: true }).isChecked(), true)
    assert.equal(await choose.getByLabel('origin', { exact: true }).isChecked(), false)
    await choose.getByLabel('zeta', { exact: true }).check()
    await page.screenshot({ path: join(output, 'branch-push-remotes.png') })
    await confirm()
    assert.equal(dest(alpha), feature)
    assert.equal(dest(zeta), feature)
    assert.equal(upstream(), 'zeta/feature')

    const unrelated = git(frontend, 'commit-tree', 'main^{tree}', '-m', 'unrelated remote history')
    git(frontend, 'push', '--force', 'origin', unrelated + ':refs/heads/feature')
    git(alpha, 'update-ref', '-d', 'refs/heads/feature')
    git(zeta, 'update-ref', '-d', 'refs/heads/feature')
    await open()
    await choose.locator('summary').click()
    await choose.getByLabel('origin', { exact: true }).check()
    await choose.getByLabel('zeta', { exact: true }).check()
    await confirm()
    const error = graph.locator('[data-remote-error]')
    await error.waitFor()
    assert.match(await error.innerText(), /已推送：alpha.*origin/su)
    assert.equal(dest(alpha), feature)
    assert.equal(dest(origin), unrelated)
    assert.equal(dest(zeta), '')
    assert.equal(upstream(), 'alpha/feature')
    await graph.locator('[data-remote-feedback] button').click()
    assert.equal(git(frontend, 'branch', '--show-current'), 'main')
    assert.equal(git(frontend, 'rev-parse', 'main'), base)
    assert.equal(git(frontend, 'ls-files', '--stage'), index)
    assert.equal(readFileSync(file, 'utf8'), 'working while pushing\n')
    assert.equal(git(backend, 'show-ref', '--head'), backendRefs)
  } finally {
    git(frontend, 'restore', '--source=HEAD', '--staged', '--worktree', 'shared.txt')
    for (const name of git(frontend, 'remote').split(/\r?\n/u).filter(Boolean)) git(frontend, 'remote', 'remove', name)
    for (const key of ['branch.feature.pushRemote', 'remote.pushDefault']) {
      if (git(frontend, 'config', '--list').toLowerCase().includes(key.toLowerCase() + '=')) git(frontend, 'config', '--unset', key)
    }
  }
}
