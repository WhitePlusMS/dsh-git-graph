import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Exercise graph menus and read Git independently of the Host response. */
export async function checkMerge({ page, graph, frontend, frontendPath, backend, git, select, row, output }) {
  const base = git(frontend, 'rev-parse', 'main')
  const other = git(backend, 'show-ref', '--head')
  const seed = join(output, 'merge-source-repo')
  const file = join(frontend, 'shared.txt')
  const marker = join(frontend, '.git', 'MERGE_HEAD')
  git(output, 'clone', frontend, seed)
  git(seed, 'switch', '-c', 'topic', base)
  writeFileSync(join(seed, 'shared.txt'), 'incoming merge change')
  git(seed, 'add', 'shared.txt')
  git(seed, '-c', 'user.name=Merge Test', '-c', 'user.email=merge@example.invalid', 'commit', '-m', 'Incoming merge change')
  const incoming = git(seed, 'rev-parse', 'HEAD')
  git(frontend, 'remote', 'add', 'merge-remote', seed)
  git(frontend, 'fetch', 'merge-remote')
  git(frontend, 'branch', 'merge-source', incoming)
  git(frontend, 'switch', '-c', 'merge-target', base)
  const head = () => git(frontend, 'rev-parse', 'HEAD')
  const parents = () => git(frontend, 'show', '-s', '--format=%P')
  const reload = async () => {
    await select(graph, backend, 'backend/shared')
    await select(graph, frontend, frontendPath)
  }
  const menu = async ref => {
    await graph.locator('[data-git-graph-branch-trigger]').click()
    await graph.locator('[data-git-graph-dropdown] [data-branch-ref="' + ref + '"]').click({ button: 'right' })
  }
  const dialog = graph.locator('[data-remote-dialog=merge]')
  const open = async (source, flags = []) => {
    if (source === 'commit') {
      await row(graph, incoming).locator('.dsh-git-graph-subject').click({ button: 'right' })
      await graph.locator('[data-commit-action=merge]').click()
    } else {
      await menu(source)
      await graph.locator('[data-branch-action=merge]').click()
    }
    await dialog.waitFor()
    const boxes = dialog.getByRole('checkbox')
    assert.equal(await boxes.count(), 3)
    for (const index of flags) await boxes.nth(index).check()
  }
  const submit = () => dialog.getByRole('button', { name: '确认合并', exact: true }).click()
  const active = graph.locator('[data-active-merge]')
  const complete = async action => {
    const label = action === 'abortMerge' ? '中止合并' : '继续合并'
    await active.getByRole('button', { name: label }).click()
    await graph.locator('[data-remote-dialog=' + action + ']').getByRole('button', { name: label }).click()
    await active.waitFor({ state: 'hidden', timeout: 20000 })
    await graph.locator('[data-remote-feedback]').waitFor({ state: 'hidden', timeout: 20000 })
  }
  try {
    await select(graph, frontend, frontendPath)
    await open('refs/heads/merge-source', [2])
    assert.deepEqual(await dialog.locator('b i').allTextContents(), ['merge-source', 'merge-target'])
    await page.screenshot({ path: join(output, 'merge-dialog.png') })
    await page.keyboard.press('Escape')
    assert.equal(head(), base)
    await open('refs/heads/merge-source', [2])
    await submit()
    await graph.locator('[data-merge-result]').waitFor()
    assert.equal(head(), incoming)
    assert.equal(existsSync(marker), false)

    git(frontend, 'reset', '--hard', base)
    await reload()
    await open('refs/remotes/merge-remote/topic', [0, 2])
    await submit()
    await active.waitFor()
    assert.equal(head(), base)
    assert.equal(git(frontend, 'rev-parse', 'MERGE_HEAD'), incoming)
    assert.equal(git(frontend, 'show', ':shared.txt'), 'incoming merge change')
    await complete('continueMerge')
    assert.equal(parents(), base + ' ' + incoming)

    git(frontend, 'reset', '--hard', base)
    await reload()
    await open('commit', [0, 1, 2])
    await submit()
    await graph.locator('[data-merge-result]').filter({ hasText: '合并改动已暂存。' }).waitFor()
    assert.equal(head(), base)
    assert.equal(existsSync(marker), false)
    assert.equal(git(frontend, 'show', ':shared.txt'), 'incoming merge change')
    assert.equal(await active.count(), 0)

    git(frontend, 'reset', '--hard', base)
    await reload()
    await open('refs/remotes/merge-remote/topic', [0, 1])
    await submit()
    await graph.locator('[data-merge-result]').waitFor()
    assert.equal(parents(), base)
    assert.equal(git(frontend, 'show', '-s', '--format=%s'), "Merge remote-tracking branch 'merge-remote/topic'")

    git(frontend, 'reset', '--hard', base)
    writeFileSync(file, 'local conflicting version')
    git(frontend, 'add', 'shared.txt')
    git(frontend, 'commit', '-m', 'Local conflicting change')
    const local = head()
    await reload()
    const conflict = async () => {
      await open('commit')
      await submit()
      await graph.locator('[data-remote-error]').waitFor()
      await graph.locator('[data-remote-feedback] button').click()
      await active.waitFor()
      assert.equal(await active.getByRole('button', { name: '继续合并' }).count(), 0)
      assert.match(git(frontend, 'ls-files', '--unmerged'), /shared\.txt/u)
      assert.equal(head(), local)
    }
    await conflict()
    await complete('abortMerge')
    assert.equal(readFileSync(file, 'utf8'), 'local conflicting version')
    assert.equal(head(), local)
    assert.equal(existsSync(marker), false)
    await conflict()
    writeFileSync(file, 'resolved merge')
    git(frontend, 'add', 'shared.txt')
    await graph.locator('button[data-loading]').click()
    await complete('continueMerge')
    assert.equal(parents(), local + ' ' + incoming)
    assert.equal(readFileSync(file, 'utf8'), 'resolved merge')
    assert.equal(git(frontend, 'ls-files', '--unmerged'), '')
    assert.equal(git(backend, 'show-ref', '--head'), other)
  } finally {
    if (existsSync(marker)) git(frontend, 'merge', '--abort')
    git(frontend, 'reset', '--hard', 'HEAD')
    git(frontend, 'switch', 'main')
    git(frontend, 'branch', '-D', 'merge-source', 'merge-target')
    git(frontend, 'remote', 'remove', 'merge-remote')
  }
}
