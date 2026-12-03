import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Each parent introduces a different path: staging and reverting relative to parent 2 must affect only left.txt.
export async function checkReplay({ page, graph, frontend, frontendPath, backend, git, select, row, output }) {
  const base = git(frontend, 'rev-parse', 'main')
  const other = git(backend, 'show-ref', '--head')
  const command = (...args) => git(frontend, ...args)
  const head = () => command('rev-parse', 'HEAD')
  const waitForCommit = async previous => {
    for (let i = 0; i < 100 && head() === previous; i++) await new Promise(resolve => setTimeout(resolve, 100))
    assert.notEqual(head(), previous)
    await row(graph, head()).waitFor()
  }
  const change = name => {
    writeFileSync(join(frontend, name + '.txt'), name)
    command('add', name + '.txt')
    command('commit', '-m', name + ' change')
    return head()
  }
  command('switch', '-c', 'replay-left', base)
  const left = change('left')
  command('switch', '-c', 'replay-right', base)
  const right = change('right')
  command('switch', 'replay-left')
  command('merge', '--no-ff', 'replay-right', '-m', 'Replay merge')
  const merge = head()
  command('switch', '-c', 'replay-target', base)
  const open = async (hash, action) => {
    await row(graph, hash).locator('.dsh-git-graph-subject').click({ button: 'right' })
    await graph.locator('[data-commit-action=' + action + ']').click()
    const form = graph.locator('[data-remote-dialog=' + action + ']')
    await form.waitFor()
    return form
  }
  const submit = async form => {
    await form.locator('button[type=submit]').click()
    await form.waitFor({ state: 'hidden' })
    await graph.locator('[data-git-graph-context-menu]').waitFor({ state: 'hidden' })
  }
  const reload = async () => {
    await select(graph, backend, 'backend/shared')
    await select(graph, frontend, frontendPath)
  }
  try {
    await select(graph, frontend, frontendPath)
    let form = await open(merge, 'cherryPick')
    assert.equal(await form.locator('select').inputValue(), '1')
    assert.deepEqual(await form.locator('option').allTextContents(), [left.slice(0, 8) + ': left change', right.slice(0, 8) + ': right change'])
    await page.screenshot({ path: join(output, 'cherry-pick-mainline.png') })
    await page.keyboard.press('Escape')
    assert.equal(head(), base)
    form = await open(merge, 'cherryPick')
    await form.locator('select').selectOption('2')
    await form.getByRole('checkbox').nth(1).check()
    await submit(form)
    await graph.locator('[data-worktree-row][aria-expanded=true]').waitFor({ timeout: 20000 })
    assert.equal(head(), base)
    assert.equal(command('diff', '--cached', '--name-only'), 'left.txt')
    command('reset', '--hard', base)
    await reload()
    form = await open(left, 'cherryPick')
    assert.equal(await form.locator('select').count(), 0)
    await form.getByRole('checkbox').first().check()
    await submit(form)
    // Wait for the actual Git operation before reading the resulting commit.
    await waitForCommit(base)
    assert.match(command('show', '-s', '--format=%B'), new RegExp('cherry picked from commit ' + left))
    const picked = head()
    await row(graph, picked).waitFor()
    form = await open(picked, 'revert')
    assert.equal(await form.locator('input,select').count(), 0)
    await submit(form)
    await waitForCommit(picked)
    assert.equal(command('rev-parse', 'HEAD^{tree}'), command('rev-parse', base + '^{tree}'))
    await row(graph, head()).waitFor()
    command('reset', '--hard', merge)
    await reload()
    form = await open(merge, 'revert')
    assert.equal(await form.getByRole('checkbox').count(), 0)
    await form.locator('select').selectOption('2')
    await submit(form)
    await waitForCommit(merge)
    assert.equal(command('rev-parse', 'HEAD^{tree}'), command('rev-parse', right + '^{tree}'))
    // A second pick of right's identical change on the reverted tree leaves Git awaiting a decision.
    form = await open(right, 'cherryPick')
    await submit(form)
    await graph.locator('[data-remote-error]').waitFor({ timeout: 15000 })
    await graph.locator('[data-remote-feedback] button').click()
    const pending = graph.locator('[data-active-replay=cherryPick]')
    await pending.waitFor()
    await pending.getByRole('button', { name: '跳过' }).click()
    await submit(graph.locator('[data-remote-dialog=recoverReplay]'))
    await pending.waitFor({ state: 'hidden', timeout: 15000 })
    assert.equal(existsSync(join(frontend, '.git', 'CHERRY_PICK_HEAD')), false)
    assert.equal(git(backend, 'show-ref', '--head'), other)
  } finally {
    for (const [marker, cmd] of [['CHERRY_PICK_HEAD', 'cherry-pick'], ['REVERT_HEAD', 'revert']]) {
      if (existsSync(join(frontend, '.git', marker))) command(cmd, '--abort')
    }
    command('reset', '--hard', 'HEAD')
    command('switch', 'main')
    command('branch', '-D', 'replay-left', 'replay-right', 'replay-target')
  }
}
