import assert from 'node:assert/strict'

/** Regression checks against the installed plugin in a real DSH browser session. */
export async function checkSidebarState({ test, expect, git, deepRepository, deepTitle }) {
  await test('find-clear-and-focus', async ({ graph, page }) => {
    const toggle = graph.getByRole('button', { name: '查找', exact: true })
    await toggle.focus()
    await page.keyboard.press('Control+Shift+F')
    await graph.locator('[data-settings-panel]').waitFor()
    await page.keyboard.press('Escape')
    await toggle.click()
    const input = graph.getByRole('searchbox')
    await input.fill('feature')
    await graph.getByRole('button', { name: '清除', exact: true }).click()
    assert.equal(await input.inputValue(), '')
    assert(await input.evaluate(element => document.activeElement === element))
    assert.equal(await graph.locator('.dsh-git-graph-find-highlight').count(), 0)
    await page.keyboard.press('Escape')
    await toggle.click()
    assert.equal(await input.inputValue(), '')
  })
  await test('history-limit-restoration', async ({ graph, page }) => {
    const rows = graph.locator('[data-commit-hash][aria-pressed]')
    await graph.locator('[data-settings-trigger]').click()
    const field = graph.locator('[data-history-initial]')
    await field.fill('2')
    await field.press('Tab')
    await graph.getByRole('button', { name: '关闭设置', exact: true }).click()
    await expect(async () => await rows.count() === 2, 'configured initial page')
    await graph.locator('button[title="筛选与排序"]').click()
    await graph.getByRole('button', { name: '重置筛选', exact: true }).click()
    await page.keyboard.press('Escape')
    await graph.locator('[data-settings-trigger]').click()
    assert.equal(await field.inputValue(), '2')
    assert.equal(await rows.count(), 2)
    await page.reload()
    await expect(async () => await rows.count() === 2, 'restored initial page after reload')
  })
  await test('preset-reload-over-32', async ({ page, graph }) => {
    await graph.locator('button[title="筛选与排序"]').click()
    const panel = graph.getByRole('dialog', { name: '筛选与排序', exact: true })
    await panel.getByRole('textbox', { name: '分支过滤', exact: true }).fill('feature*')
    for (let index = 1; index <= 33; index++) {
      await panel.locator('[data-branch-preset-name]').fill('audit-' + index)
      await panel.locator('[data-save-branch-preset]').click()
    }
    await page.reload()
    await graph.locator('[data-git-graph-branch-trigger]').click()
    const presets = graph.locator('[data-branch-preset]')
    await expect(async () => await presets.count() === 33, 'all 33 presets restored')
    await graph.locator('[data-branch-preset="audit-33"]').click()
    await graph.locator('button[title="筛选与排序"]').click()
    assert.equal(await panel.getByRole('textbox', { name: '分支过滤', exact: true }).inputValue(), 'feature*')
  })
  await test('sparse-located-head-ancestry', async ({ graph }) => {
    const hash = git(deepRepository, 'rev-parse', 'main~618')
    git(deepRepository, 'merge-base', '--is-ancestor', hash, 'HEAD')
    await graph.locator('[data-settings-trigger]').click()
    await graph.getByLabel('淡化非 HEAD 历史', { exact: true }).check()
    await graph.getByRole('button', { name: '关闭设置', exact: true }).click()
    await graph.getByRole('button', { name: '查找', exact: true }).click()
    const query = graph.getByRole('searchbox')
    // Check both sides to catch implementations that simply never dim any row.
    for (const [target, dimmed] of [[hash, false], [git(deepRepository, 'rev-parse', 'HEAD@{1}'), true]]) {
      await query.fill(target)
      await query.press('Enter')
      const row = graph.locator('[data-commit-hash="' + target + '"][aria-pressed=true]')
      await row.waitFor()
      assert.equal(await row.getAttribute('data-dimmed') === 'true', dimmed)
      assert.equal(await row.evaluate(element => Number(getComputedStyle(element).opacity) < 1), dimmed)
    }
  }, deepTitle)
}
