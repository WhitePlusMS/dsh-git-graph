import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Sample rendered frames, since the first read discovers the repository path. */
export async function checkRepositoryPaging({ page, graph, frontend, frontendPath, backend, git, select, output }) {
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
      if(initial===2)assert.equal(frames[0],2)
      await graph.getByRole('button',{name:'加载更多提交',exact:true}).click()
      await ready(initial+5)
      await graph.locator('[data-git-graph-branch-trigger]').click()
      await graph.locator('[data-git-graph-dropdown] [data-branch-ref="refs/heads/'+branch+'"]').click()
      await ready(initial)
      await graph.locator('button[title="筛选与排序"]').click()
      await graph.getByRole('button',{name:'重置筛选',exact:true}).click()
      await page.keyboard.press('Escape')
      await ready(initial)
      await graph.getByRole('button',{name:'刷新',exact:true}).click()
      await ready(initial)
    }
  } finally {
    await page.evaluate(()=>cancelAnimationFrame(window.pagingFrameId)).catch(()=>{})
    for(const [repo,current] of prepared){git(repo,'switch',current);git(repo,'branch','-D',branch)}
  }
}
