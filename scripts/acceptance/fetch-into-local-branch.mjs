import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Drive the graph and dropdown against a separate real upstream; Git is the independent oracle.
export async function checkFetchIntoLocalBranch({ page, graph, frontend, frontendPath, backend, git, select, output }) {
  const upstream = join(output, 'upstream-work'), worktree = join(output, 'occupied-worktree')
  const name = 'release/ui', remote = 'source', ref = 'refs/heads/' + name
  const base = git(frontend, 'rev-parse', 'main'), divergent = git(frontend, 'rev-parse', 'feature')
  const other = git(backend, 'show-ref', '--head'), file = join(frontend, 'shared.txt')
  const tip = () => git(frontend, 'rev-parse', ref)
  git(output, 'clone', frontend, upstream)
  git(upstream, 'switch', '-c', name, base)
  git(upstream, '-c', 'user.name=Fetch Test', '-c', 'user.email=fetch@example.invalid', 'commit', '--allow-empty', '-m', 'Remote release advanced')
  const next = git(upstream, 'rev-parse', 'HEAD')
  git(upstream, 'branch', 'only-remote', next)
  git(frontend, 'branch', name, base)
  git(frontend, 'remote', 'add', remote, upstream)
  git(frontend, 'fetch', remote)
  writeFileSync(file, 'staged during fetch\n')
  git(frontend, 'add', 'shared.txt')
  writeFileSync(file, 'worktree during fetch\n')
  const index = git(frontend, 'ls-files', '--stage')
  const command = graph.locator('[data-branch-action=fetch-local]')
  const menu = graph.locator('[data-branch-menu]')
  const dialog = graph.locator('[data-remote-dialog=fetchBranch]')
  const label = branch => graph.getByRole('button', { name: '复制引用 ' + branch, exact: true })
    .or(graph.getByRole('button', { name: '检出分支 ' + branch, exact: true }))
  const open = async () => {
    await label(remote + '/' + name).click({ button: 'right' })
    await command.click()
    await dialog.waitFor()
  }
  const confirm = async () => {
    await dialog.getByRole('button', { name: '确认获取' }).click()
    await dialog.waitFor({ state: 'hidden' })
    await graph.locator('[data-remote-feedback] [role=status]').waitFor({ state: 'hidden', timeout: 18000 })
  }
  const reject = async (pattern) => {
    await confirm()
    const error = graph.locator('[data-remote-error]')
    await error.waitFor()
    assert.match(await error.locator('strong').innerText(), /无法获取到本地分支/u)
    assert.match(await error.innerText(), pattern)
    await graph.locator('[data-remote-feedback] button').click()
  }
  const absent = async branch => {
    await label(branch).click({ button: 'right' })
    await menu.waitFor()
    assert.equal(await command.count(), 0)
    await page.keyboard.press('Escape')
  }
  const refresh = async () => {
    await select(graph, backend, 'backend/shared')
    await select(graph, frontend, frontendPath)
  }
  const checkLocal = () => {
    assert.equal(git(frontend, 'symbolic-ref', 'HEAD'), 'refs/heads/main')
    assert.equal(git(frontend, 'rev-parse', 'main'), base)
    assert.equal(git(frontend, 'ls-files', '--stage'), index)
    assert.equal(readFileSync(file, 'utf8'), 'worktree during fetch\n')
    assert.equal(git(backend, 'show-ref', '--head'), other)
    assert.equal(git(frontend, 'for-each-ref', 'refs/dsh-git-graph/fetch'), '')
  }
  let occupied = false
  try {
    await select(graph, frontend, frontendPath)
    await absent(remote + '/main')
    await absent(remote + '/only-remote')
    await absent(name)
    await graph.locator('[data-git-graph-branch-trigger]').click()
    await graph.locator('[data-git-graph-dropdown] [data-branch-ref="refs/remotes/source/release/ui"]').click({ button: 'right' })
    await command.click()
    assert.deepEqual(await dialog.locator('b i').allTextContents(), [remote + '/' + name, name])
    assert.deepEqual(await dialog.getByRole('button').allTextContents(), ['确认获取', '取消'])
    const force = dialog.getByRole('checkbox', { name: '强制获取', exact: true })
    assert.equal(await force.isChecked(), false)
    await page.screenshot({ path: join(output, 'fetch-into-local-dialog.png') })
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(tip(), base)
    const branchList = graph.locator('[data-git-graph-branch-trigger]')
    if (await branchList.getAttribute('aria-expanded') === 'true') await branchList.click()
    await open()
    await confirm()
    assert.equal(tip(), next)
    await graph.locator('[data-commit-hash="' + next + '"]').locator('[data-branch-ref="refs/heads/release/ui"]').waitFor()
    checkLocal()

    git(frontend, 'update-ref', ref, divergent, next)
    await refresh()
    await open()
    await reject(/non-fast-forward|快进/u)
    assert.equal(tip(), divergent)
    await open()
    await force.check()
    await force.press('Enter')
    await dialog.waitFor({ state: 'hidden' })
    await graph.locator('[data-remote-feedback] [role=status]').waitFor({ state: 'hidden', timeout: 18000 })
    assert.equal(tip(), next)
    checkLocal()

    git(frontend, 'worktree', 'add', worktree, name)
    occupied = true
    await open()
    await force.check()
    await reject(/工作树|worktree/u)
    assert.equal(git(worktree, 'rev-parse', 'HEAD'), next)
    git(frontend, 'worktree', 'remove', worktree)
    occupied = false

    await open()
    git(frontend, 'update-ref', ref, divergent, next)
    await force.check()
    await reject(/改变|changed/u)
    assert.equal(tip(), divergent)
    git(frontend, 'config', 'git-graph.dialog.fetchIntoLocalBranch.forceFetch', 'true')
    await refresh()
    await open()
    assert.equal(await force.isChecked(), true)
    await page.keyboard.press('Escape')
    git(frontend, 'config', 'git-graph.contextMenuActionsVisibility.remoteBranch.fetch', 'false')
    await refresh()
    await absent(remote + '/' + name)
    checkLocal()
  } finally {
    if (occupied) git(frontend, 'worktree', 'remove', worktree)
    for (const key of ['git-graph.dialog.fetchIntoLocalBranch.forceFetch', 'git-graph.contextMenuActionsVisibility.remoteBranch.fetch']) {
      if (git(frontend, 'config', '--list').toLowerCase().includes(key.toLowerCase() + '=')) git(frontend, 'config', '--unset', key)
    }
    git(frontend, 'restore', '--source=HEAD', '--staged', '--worktree', 'shared.txt')
    git(frontend, 'remote', 'remove', remote)
    git(frontend, 'branch', '-D', name)
  }
}
