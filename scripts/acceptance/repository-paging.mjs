import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Sample rendered frames, since the first read discovers the repository path. */
export async function checkRepositoryPaging({ page, graph, frontend, frontendPath, backend, git, select, choose, output }) {
  const targets = [[backend, 'backend/shared', 2], [frontend, frontendPath, 200]]
  const rows = graph.locator('[data-commit-hash][aria-pressed]')
  const branch = 'paging-fixture'
  const observations = []
  const prepared = []
  const ready = async count => {
    await graph.locator('[data-loading="false"]').waitFor()
    await page.waitForFunction(expected => document.querySelectorAll('[data-commit-hash][aria-pressed]').length === expected, count)
  }
  try {
    for (const [repo, path, initial] of targets) {
      const current = git(repo, 'branch', '--show-current')
      const base = git(repo, 'rev-parse', 'HEAD')
      const history = Array.from({ length: 240 }, (_, i) => {
        const message = path + '-' + i
        return ['commit refs/heads/' + branch, 'mark :' + (i+1), 'committer Paging <paging@example.invalid> ' + (1900000000+i) + ' +0000', 'data ' + message.length, message, 'from ' + (i ? ':' + i : base), ''].join('\n')
      }).join('\n')
      execFileSync('git',['-C',repo,'fast-import','--quiet'],{input:history+'\ndone\n',windowsHide:true})
      prepared.push([repo,current])
      git(repo,'switch',branch)
      await select(graph,repo,path)
      await graph.locator('[data-settings-trigger]').click()
      await graph.locator('[data-settings-tab="history"]').click()
      for (const [selector,value] of [['[data-history-increment]',5],['[data-history-initial]',initial]]) {
        const field=graph.locator(selector)
        await field.fill(String(value))
        await field.press('Tab')
      }
      await graph.getByRole('button',{name:'关闭设置',exact:true}).click()
      await ready(initial)
    }
    for (const [repo,path,initial] of [...targets,targets[0]]) {
      const tip = git(repo,'rev-parse','HEAD')
      await page.evaluate(hash => {
        window.pagingFrames = []
        const sample = () => {
          if(document.querySelector('[data-commit-hash="'+hash+'"][data-head=true]')) {
            const count=document.querySelectorAll('[data-commit-hash][aria-pressed]').length
            if(window.pagingFrames.at(-1)!==count)window.pagingFrames.push(count)
          }
          window.pagingFrameId=requestAnimationFrame(sample)
        }
        sample()
      },tip)
      await select(graph,repo,path)
      await ready(initial)
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const frames=await page.evaluate(()=>{cancelAnimationFrame(window.pagingFrameId);return window.pagingFrames})
      observations.push({path,initial,first:frames[0],stable:await rows.count(),frames})
      writeFileSync(join(output,'repository-paging.json'),JSON.stringify(observations,null,2))
      assert.equal(frames.at(-1),initial)
      assert.equal(frames[0], initial, path + ' must paint the saved page first')
      await graph.getByRole('button',{name:'加载更多提交',exact:true}).click()
      await ready(initial+5)
      await graph.locator('[data-git-graph-branch-trigger]').click()
      await graph.locator('[data-git-graph-dropdown] [data-branch-ref="refs/heads/'+branch+'"]').click()
      await ready(initial)
      await graph.locator('button[title="筛选提交"]').click()
      await graph.getByRole('button',{name:'重置筛选',exact:true}).click()
      await page.keyboard.press('Escape')
      await ready(initial)
      const [request] = await Promise.all([
        page.waitForRequest('**/api/gitGraph/read'),
        graph.getByRole('button', { name: '刷新', exact: true }).click(),
      ])
      // Inspect the plugin's scoped argument inside the DSH transport envelope.
      const scopes = []
      JSON.parse(request.postData(), (_key, value) => {
        if (value?.input && Object.hasOwn(value, 'repository')) scopes.push(value)
        return value
      })
      assert.equal(scopes.length, 1)
      const [scoped] = scopes
      assert.equal(scoped?.repository, 'ws:' + path)
      assert.equal(scoped.input.maxCommits, initial)
      const response = await request.response()
      assert.ok(response?.ok(), 'toolbar refresh must receive a successful graph response')
      assert.equal(await response.finished(), null)
      await ready(initial)
      const visibleHead = await graph.locator('[data-head=true][data-commit-hash]').getAttribute('data-commit-hash')
      assert.equal(visibleHead, tip)
      observations.at(-1).refresh = { repository: scoped.repository, maxCommits: scoped.input.maxCommits, head: visibleHead, rows: await rows.count() }
      writeFileSync(join(output,'repository-paging.json'),JSON.stringify(observations,null,2))
    }
    const endpoint = '**/api/gitGraph/read'
    const fullPage = request => /"maxCommits"\s*:\s*200\b/u.test(request.postData() ?? '')
    const failSecondRead = route => fullPage(route.request()) ? route.abort('failed') : route.continue()
    await page.route(endpoint, failSecondRead)
    try {
      await choose(frontendPath)
      await graph.getByRole('alert').getByRole('button', {name:'重试', exact:true}).waitFor()
      assert.equal(await rows.count(), 0, 'a failed full-page read must not reveal the discovery page')
    } finally { await page.unroute(endpoint, failSecondRead) }
    await graph.getByRole('alert').getByRole('button', {name:'重试', exact:true}).click()
    await ready(200)
    await select(graph, backend, 'backend/shared')
    await ready(2)

    // Hold the large page while the user returns to the small repository.
    const held = Promise.withResolvers()
    const holdSecondRead = route => fullPage(route.request()) ? held.resolve(route) : route.continue()
    await page.route(endpoint, holdSecondRead)
    try {
      const requested = page.waitForRequest(request => request.url().endsWith('/api/gitGraph/read') && fullPage(request))
      await choose(frontendPath)
      await requested
      const route = await held.promise
      const reply = await route.fetch()
      await select(graph, backend, 'backend/shared')
      await ready(2)
      await route.fulfill({response:reply})
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.equal(await rows.count(), 2)
      assert.equal(await graph.locator('[data-head=true][data-commit-hash]').getAttribute('data-commit-hash'), git(backend,'rev-parse','HEAD'))
    } finally { await page.unroute(endpoint, holdSecondRead) }
  } finally {
    await page.evaluate(()=>cancelAnimationFrame(window.pagingFrameId)).catch(()=>{})
    for(const [repo,current] of prepared){git(repo,'switch',current);git(repo,'branch','-D',branch)}
  }
  // The fixture branches are gone. Opening a repository with fewer than 200
  // commits must display its actual history without waiting for more rows.
  await select(graph, frontend, frontendPath)
  await ready(Number(git(frontend,'rev-list','--all','--count')))
  assert.equal(await graph.getByRole('button',{name:'加载更多提交',exact:true}).count(), 0)
}
