import assert from 'node:assert/strict'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Run against the real graph in an isolated multi-repository DSH workspace. */
export async function checkCommitCheckout({ page, graph, frontend, frontendPath, backend, git, select, row, output }) {
  const main = git(frontend, 'rev-parse', 'main')
  const feature = git(frontend, 'rev-parse', 'feature')
  const other = git(backend, 'show-ref', '--head')
  const path = join(frontend, 'shared.txt')
  const title = graph.locator('[data-git-graph-branch-trigger]')
  const dialog = page.getByRole('dialog', { name: '检出此提交', exact: true })
  const open = async () => {
    await row(graph, feature).locator('.dsh-git-graph-subject').click({ button: 'right' })
    return graph.locator('[data-commit-action="checkout"]')
  }
  const checkDetached = async () => {
    await graph.locator('[data-git-graph-branch-trigger][data-detached="true"]').waitFor()
    assert((await title.innerText()).includes(feature.slice(0, 7)))
    assert.equal(git(frontend, 'rev-parse', 'HEAD'), feature)
    assert.equal(git(frontend, 'branch', '--show-current'), '')
    assert.equal(git(frontend, 'rev-parse', 'main'), main)
    assert.equal(readFileSync(path, 'utf8').trim(), git(frontend, 'show', feature + ':shared.txt'))
  }
  const returnToMain = async () => {
    await row(graph, main).locator('[data-branch-ref="refs/heads/main"]').dblclick()
    await graph.locator('[data-git-graph-branch-trigger][data-detached="false"]').waitFor()
    assert.equal(git(frontend, 'symbolic-ref', 'HEAD'), 'refs/heads/main')
    assert.equal(git(frontend, 'rev-parse', 'HEAD'), main)
  }
  await select(graph, frontend, frontendPath)
  await (await open()).click()
  assert((await dialog.innerText()).includes(feature.slice(0, 7)))
  const always = dialog.getByRole('checkbox', { name: '总是接受' })
  assert.equal(await always.isChecked(), false)
  await always.check()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(git(frontend, 'symbolic-ref', 'HEAD'), 'refs/heads/main')

  await (await open()).click()
  assert.equal(await always.isChecked(), false)
  await dialog.getByRole('button', { name: '确认检出' }).click()
  await checkDetached()
  await page.screenshot({ path: join(output, 'detached-head.png') })
  await returnToMain()

  writeFileSync(path, 'staged version\n')
  git(frontend, 'add', 'shared.txt')
  writeFileSync(path, 'unstaged version\n')
  await (await open()).click()
  await dialog.getByRole('button', { name: '确认检出' }).click()
  await graph.locator('[data-checkout-feedback="failed"]').waitFor()
  assert.equal(git(frontend, 'symbolic-ref', 'HEAD'), 'refs/heads/main')
  assert.equal(git(frontend, 'rev-parse', 'HEAD'), main)
  assert.equal(git(frontend, 'show', ':shared.txt'), 'staged version')
  assert.equal(readFileSync(path, 'utf8'), 'unstaged version\n')
  git(frontend, 'restore', '--source=HEAD', '--staged', '--worktree', 'shared.txt')
  assert.equal(git(frontend, 'status', '--porcelain'), '')

  writeFileSync(join(frontend, 'keep.txt'), 'compatible change\n')
  await (await open()).click()
  await always.check()
  await dialog.getByRole('button', { name: '确认检出' }).click()
  await checkDetached()
  assert.equal(readFileSync(join(frontend, 'keep.txt'), 'utf8'), 'compatible change\n')
  await returnToMain()
  const action = await open()
  assert.equal((await action.innerText()).trim(), '检出此提交')
  await action.click()
  await checkDetached()
  assert.equal(await dialog.count(), 0)
  await returnToMain()
  unlinkSync(join(frontend, 'keep.txt'))
  assert.equal(git(backend, 'show-ref', '--head'), other)
}
