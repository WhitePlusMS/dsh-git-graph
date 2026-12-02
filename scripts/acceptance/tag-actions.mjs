import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Exercise the installed sidebar in the multi-repository DSH fixture. */
export async function checkTagActions({ graph, page, frontend, frontendPath, backend, backendPath,
  git, select, remote, tags, row, output }) {
  const name = 'batch1/annotated'
  const light = 'batch1-light'
  const commit = git(frontend, 'rev-parse', 'feature')
  const path = join(frontend, 'shared.txt')
  const original = readFileSync(path)
  const target = tag => row(graph, commit).locator('[data-tag-ref="' + tag + '"]')
  const menu = graph.locator('[data-tag-menu]')
  const open = async tag => {
    await target(tag).click({ button: 'right' })
    await menu.waitFor()
  }
  const actions = () => menu.getByRole('menuitem').evaluateAll(items => items.map(item => item.dataset.tagAction))
  const dialog = action => graph.locator('[data-tag-dialog="' + action + '"]')
  const choose = action => menu.locator('[data-tag-action="' + action + '"]').click()
  const reconnect = async () => {
    await select(graph, backend, backendPath)
    await select(graph, frontend, frontendPath)
  }
  git(frontend, 'tag', '-a', name, '-m', 'Batch one annotated message', commit)
  git(frontend, 'tag', light, commit)
  writeFileSync(path, 'dirty working copy\n')
  try {
    await select(graph, frontend, frontendPath)
    await open(light)
    assert.deepEqual(await actions(), ['delete', 'archive', 'copy'])
    await choose('copy')
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), light)
    await open(name)
    assert.deepEqual(await actions(), ['details', 'delete', 'archive', 'copy'])
    await choose('details')
    await graph.locator('[data-tag-details]').getByText('Batch one annotated message', { exact: false }).first().waitFor()
    await graph.locator('[data-tag-details]').getByRole('button', { name: '关闭', exact: true }).click()
    for (const format of ['zip', 'tar']) {
      await open(name)
      await choose('archive')
      await dialog('archive').getByRole('combobox').selectOption(format)
      const downloadPromise = page.waitForEvent('download')
      await dialog('archive').getByRole('button', { name: '下载' }).click()
      const download = await downloadPromise
      assert.equal(download.suggestedFilename(), 'batch1-annotated.' + format)
      const artifact = join(output, download.suggestedFilename())
      await download.saveAs(artifact)
      const bytes = execFileSync('tar', ['-xOf', artifact, 'shared.txt'], { windowsHide: true })
      const expected = execFileSync('git', ['-C', frontend, 'show', commit + ':shared.txt'], { windowsHide: true })
      assert.deepEqual(bytes, expected)
      assert.equal(readFileSync(path, 'utf8'), 'dirty working copy\n')
    }
    const bare = remote(frontend, 'batch1-remotes', 'origin')
    git(frontend, 'push', 'origin', 'refs/tags/' + name)
    await reconnect()
    await open(name)
    assert.deepEqual(await actions(), ['details', 'delete', 'push', 'archive', 'copy'])
    await page.screenshot({ path: join(output, 'annotated-tag-menu.png') })
    await choose('delete')
    const panel = dialog('delete')
    assert.equal(await panel.getByRole('checkbox').isChecked(), false)
    const hook = join(bare, 'hooks', 'pre-receive')
    writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 })
    await panel.getByRole('checkbox').check()
    await panel.getByRole('button', { name: '删除', exact: true }).click()
    await panel.getByRole('alert').waitFor()
    assert.equal(tags(frontend, name), tags(bare, name))
    assert.ok(tags(frontend, name))
    rmSync(hook)
    await panel.getByRole('button', { name: '删除', exact: true }).click()
    await panel.waitFor({ state: 'hidden' })
    assert.equal(tags(frontend, name), '')
    assert.equal(tags(bare, name), '')
    git(frontend, 'push', 'origin', 'refs/tags/' + light)
    remote(frontend, 'batch1-remotes', 'mirror')
    await reconnect()
    await open(light)
    await choose('delete')
    assert.equal(await panel.getByRole('combobox').inputValue(), '')
    assert.deepEqual(await panel.locator('option').evaluateAll(options => options.map(item => item.value)), ['', 'mirror', 'origin'])
    await panel.getByRole('button', { name: '删除', exact: true }).click()
    await panel.waitFor({ state: 'hidden' })
    assert.equal(tags(frontend, light), '')
    assert.equal(tags(bare, light), commit)
  } finally {
    writeFileSync(path, original)
    for (const tag of [name, light]) if (tags(frontend, tag)) git(frontend, 'tag', '-d', tag)
    for (const name of ['origin', 'mirror']) if (git(frontend, 'remote').split(/\r?\n/u).includes(name)) git(frontend, 'remote', 'remove', name)
  }
}
