import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export async function checkPullBranch({ page, graph, frontend, frontendPath, backend, git, select, output }) {
  const remote = join(output, 'pull-upstream'), base = git(frontend, 'rev-parse', 'main')
  const otherRepo = git(backend, 'show-ref', '--head')
  const side = join(frontend, 'independent.txt'), file = join(frontend, 'shared.txt')
  const head = () => git(frontend, 'rev-parse', 'HEAD')
  const advance = text => {
    writeFileSync(join(remote, 'shared.txt'), text)
    git(remote, 'add', 'shared.txt')
    git(remote, '-c', 'user.name=Pull Test', '-c', 'user.email=pull@example.invalid', 'commit', '-m', text)
    return git(remote, 'rev-parse', 'HEAD')
  }
  git(output, 'clone', frontend, remote)
  git(remote, 'switch', '-c', 'incoming', base)
  git(frontend, 'remote', 'add', 'upstream', remote)
  git(frontend, 'fetch', 'upstream')
  git(frontend, 'switch', '-c', 'pull-target', base)
  const next = advance('advance from remote')
  const dialog = graph.locator('[data-remote-dialog=pullBranch]')
  const menuItem = graph.locator('[data-branch-action=pull]')
  const open = async (fromList = false) => {
    if (fromList) {
      await graph.locator('[data-git-graph-branch-trigger]').click()
      await graph.locator('[data-git-graph-dropdown] [data-branch-ref="refs/remotes/upstream/incoming"]').click({ button: 'right' })
    } else {
      await graph.locator('[data-commit-hash]').getByRole('button', { name: '复制引用 upstream/incoming', exact: true }).first().click({ button: 'right' })
    }
    await menuItem.click()
    await dialog.waitFor()
  }
  const confirm = async () => {
    await dialog.getByRole('button', { name: '确认拉取' }).click()
    await dialog.waitFor({ state: 'hidden' })
  }
  const error = async message => {
    const box = graph.locator('[data-remote-error]')
    await box.waitFor({ timeout: 20000 })
    assert.match(await box.innerText(), message)
    await graph.locator('[data-remote-feedback] button').click()
  }
  const success = async message => {
    const status = graph.locator('[data-pull-result]')
    await status.waitFor({ timeout: 20000 })
    assert.match(await status.innerText(), message)
    await status.getByRole('button').click()
  }
  try {
    await select(graph, frontend, frontendPath)
    await open(true)
    assert.deepEqual(await dialog.locator('b i').allTextContents(), ['upstream/incoming', 'pull-target'])
    assert.deepEqual(await dialog.getByRole('button').allTextContents(), ['确认拉取', '取消'])
    await page.screenshot({ path: join(output, 'pull-confirm.png') })
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(git(frontend, 'rev-parse', 'upstream/incoming'), base)

    // A tracked local edit that would be overwritten must survive while the fetch still advances.
    writeFileSync(file, 'local conflict')
    await open()
    await confirm()
    await error(/已获取远端提交.*当前 HEAD 未改变/su)
    assert.equal(head(), base)
    assert.equal(git(frontend, 'rev-parse', 'upstream/incoming'), next)
    assert.equal(readFileSync(file, 'utf8'), 'local conflict')
    git(frontend, 'restore', 'shared.txt')
    writeFileSync(side, 'index version')
    git(frontend, 'add', 'independent.txt')
    writeFileSync(side, 'worktree version')
    const staged = git(frontend, 'ls-files', '--stage', 'independent.txt')
    await open()
    await dialog.getByRole('button', { name: '确认拉取' }).press('Enter')
    await success(/已快进/u)
    assert.equal(head(), next)
    assert.equal(readFileSync(file, 'utf8'), 'advance from remote')
    assert.equal(readFileSync(side, 'utf8'), 'worktree version')
    assert.equal(git(frontend, 'ls-files', '--stage', 'independent.txt'), staged)
    await open()
    await confirm()
    await success(/已包含/u)

    git(frontend, 'restore', '--staged', 'independent.txt')
    rmSync(side)
    git(frontend, 'commit', '--allow-empty', '-m', 'local independent commit')
    const local = head()
    await select(graph, backend, 'backend/shared')
    await select(graph, frontend, frontendPath)
    await open()
    await confirm()
    await success(/已包含/u)
    const diverged = advance('divergent upstream')
    await open()
    await confirm()
    await error(/已获取远端提交.*当前 HEAD 未改变/su)
    assert.equal(head(), local)
    assert.equal(git(frontend, 'rev-parse', 'upstream/incoming'), diverged)
    assert.equal(existsSync(join(frontend, '.git', 'MERGE_HEAD')), false)
    assert.equal(git(frontend, 'ls-files', '--unmerged'), '')
    git(frontend, 'remote', 'set-url', 'upstream', join(output, 'missing-upstream.git'))
    await open()
    await confirm()
    await error(/远端获取未完成/u)
    assert.equal(head(), local)
    assert.equal(git(frontend, 'branch', '--show-current'), 'pull-target')
    assert.equal(git(frontend, 'rev-parse', 'main'), base)
    assert.equal(git(frontend, 'for-each-ref', 'refs/dsh-git-graph/pull'), '')
    assert.equal(git(backend, 'show-ref', '--head'), otherRepo)
  } finally {
    git(frontend, 'reset', '--hard', 'HEAD')
    if (existsSync(side)) rmSync(side)
    git(frontend, 'switch', 'main')
    git(frontend, 'branch', '-D', 'pull-target')
    git(frontend, 'remote', 'remove', 'upstream')
  }
}
