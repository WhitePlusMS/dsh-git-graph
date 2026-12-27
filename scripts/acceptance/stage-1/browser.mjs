import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { chromium } from 'playwright-core'
import { checkPullBranch } from '../pull-local-branch.mjs'
import { checkRepositoryPaging } from '../repository-paging.mjs'

const git = (root, ...args) => execFileSync('git', ['--no-optional-locks','-C',root,...args], { encoding:'utf8', stdio:['ignore','pipe','pipe'] }).trim()
const expect = async (check, message) => {
  let problem
  for (let i=0; i<32; i++) {
    try { if (await check()) return } catch (error) { problem=error }
    await new Promise(r=>setTimeout(r,150))
  }
  const error = new assert.AssertionError({message, actual:false, expected:true})
  if (problem) error.cause = problem
  throw error
}
const active = loc => loc.evaluate(el=>el===document.activeElement)
const ref = (root, name) => root.getByRole('button', { name:'复制引用 '+name, exact:true })
  .or(root.getByRole('button', { name:'检出分支 '+name, exact:true }))
const row = (graph,hash) => graph.locator('[data-commit-hash="'+hash+'"]')
const selected = graph => graph.locator('[data-commit-hash][aria-pressed="true"]')
const clip = page => page.evaluate(()=>navigator.clipboard.readText())

async function openGraph(browser,url,workspaceTitle = 'Git Graph fixture') {
  const context = await browser.newContext({viewport:{width:1460,height:900},permissions:['clipboard-read','clipboard-write'],locale:'zh-CN'})
  const page = await context.newPage()
  page.setDefaultTimeout(Number(process.env.DSH_GRAPH_UI_WAIT_MS ?? 10000))
  try {
    await page.goto(url,{waitUntil:'domcontentloaded'})
    const chooser = page.getByRole('button',{name:'选择工作区',exact:true})
    await chooser.waitFor({timeout:30000})
    const preview = page.getByRole('dialog',{name:'预览版说明'})
    if(await preview.isVisible()) await preview.getByRole('button',{name:'继续'}).click()
    const welcome = page.getByRole('dialog',{name:'开始使用'})
    await welcome.waitFor({timeout:1200}).catch(()=>{})
    const dismissWelcome = dialog => dialog.getByRole('button',{name:/^(关闭|稍后配置)$/}).click()
    if(await welcome.isVisible()) await dismissWelcome(welcome)
    await page.addLocatorHandler(preview, dialog => dialog.getByRole('button',{name:'继续'}).click())
    await page.addLocatorHandler(welcome, dismissWelcome)
    await chooser.click()
    await page.getByRole('menuitem',{name:workspaceTitle,exact:true}).click()
    const open = page.getByRole('button',{name:'打开右侧边栏'})
    const graph = page.locator('[data-git-graph]')
    const guide = page.getByRole('button',{name:/dsh-git-graph 查看提交/})
    for (let step = 0; step < 3; step++) {
      await open.or(graph).or(guide).filter({visible:true}).first().waitFor()
      if (await graph.isVisible()) break
      if (await open.isVisible()) await open.click()
      else await guide.click()
    }
    await graph.locator('[data-commit-hash]').first().waitFor({timeout:Number(process.env.DSH_GIT_GRAPH_INITIAL_WAIT_MS ?? 12000)})
    return {context,page,graph}
  } catch(e) { const visible=(await page.locator('body').innerText().catch(()=>'' )).slice(-800); await context.close(); throw Error(visible+' | '+String(e.message).slice(0,400)) }
}

export async function runBrowser({url,fixture,output,baseline=false,selectedCase}) {
  const child=join(fixture,'modules','child')
  const mainTip=git(fixture,'rev-parse','main')
  const localTip=git(fixture,'rev-parse','feature')
  const remoteTip=git(fixture,'rev-parse','refs/remotes/other/feature')
  const results=[]
  await mkdir(output,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',executablePath:process.env.CHROME_PATH,headless:true})
  const chromeVersion=browser.version()
  async function test(id, body, workspaceTitle) {
    if (selectedCase && selectedCase !== id) return
    let session
    try {
      session=await openGraph(browser,url,workspaceTitle)
      const {page,graph}=session
      const focus=page.getByRole('menuitem',{name:'聚焦并定位',exact:true})
      const copy=page.getByRole('menuitem',{name:'复制分支名',exact:true})
      const modelMenu=page.getByRole('menu').filter({has:focus})
      const openMenu=async (target, key) => {
        if(key){await target.focus();await page.keyboard.press(key)}
        else await target.click({button:'right'})
        await focus.waitFor()
        await copy.waitFor()
        const checkout = modelMenu.getByRole('menuitem',{name:'检出分支',exact:true})
        assert.equal(await modelMenu.getByRole('menuitem').count(),2+await checkout.count(),'both read-only actions and the optional checkout')
        assert(await active(focus),'first action initially focused')
      }
      const repo=async name => {
        await graph.getByRole('button',{name:/^切换仓库，当前/}).click()
        await graph.getByRole('button',{name,exact:true}).click()
        await graph.getByRole('button',{name:'切换仓库，当前 '+name.split('/').at(-1),exact:true}).waitFor()
      }
      const local=ref(row(graph,localTip),'feature')
      const origin=ref(row(graph,localTip),'origin/feature')
      const mirror=ref(row(graph,localTip),'mirror/feature')
      await body({page,graph,focus,copy,modelMenu,openMenu,repo,local,origin,mirror})
      results.push({id,passed:true})
    } catch(error) {
      const message=String(error.message).replace(/(\?token=)[^\s'")]+/gu,'$1[redacted]').slice(0,800)
      results.push({id,passed:false,message,repairable:Boolean(session) && error.code === 'ERR_ASSERTION'})
      await session?.page.screenshot({path:join(output,id+'.png')}).catch(()=>{})
    } finally { await session?.context.close() }
  }
  try {
    await test('baseline-gestures',async ({page,graph,local,repo})=>{
      await ref(row(graph,mainTip),'main').click()
      await expect(async()=>await clip(page)==='main','single click copies the current local branch name')
      await graph.getByRole('button',{name:/^分支[:：]/u}).click()
      const branches=graph.getByRole('dialog',{name:'分支',exact:true})
      await branches.getByRole('button',{name:/^feature\b/u}).click()
      await row(graph,localTip).waitFor()
      await expect(async()=>await selected(graph).getAttribute('data-commit-hash')===localTip,'existing branch focus')
      const diff=graph.locator('button[title="查看 Diff · shared.txt"]')
      await diff.click()
      await expect(async()=>{const text=await graph.innerText();return text.includes('main feature')&&text.includes('main base')},'main file Diff contains both revisions')
      await repo('modules/child')
      const childHead=row(graph,git(child,'rev-parse','main'))
      await childHead.waitFor()
      if(await childHead.getAttribute('aria-pressed')!=='true')await childHead.click()
      await diff.click()
      await expect(async()=>{const text=await graph.innerText();return text.includes('sub base')&&!text.includes('main feature')},'same path resolves to child repository Diff')
      await repo('control-main')
      await row(graph,mainTip).waitFor()
      if (process.env.DSH_GRAPH_MULTI_DIR === '1') {
        const sibling = join(dirname(fixture), 'control-sub-source')
        await graph.getByRole('button',{name:/^切换仓库，当前/}).click()
        await graph.getByRole('button',{name:sibling,exact:true}).click()
        await graph.getByRole('button',{name:'切换仓库，当前 '+sibling,exact:true}).waitFor()
        await row(graph,git(sibling,'rev-parse','main')).waitFor()
        await repo('control-main')
        await row(graph,mainTip).waitFor()
      }
    })
    if (!baseline) {
      for (const [id, check] of [['repository-paging', checkRepositoryPaging], ['pull-local-branch', checkPullBranch]]) {
        await test(id, async ({page, graph}) => {
          const root = join(dirname(fixture), 'dual-workspace')
          const frontendPath = 'frontend/shared'
          const choose = async path => {
            await graph.locator('[data-repository-trigger]').click()
            const picker = graph.getByRole('dialog', {name:'切换仓库', exact:true})
            const option = picker.getByRole('button', {name:path, exact:true})
            if (await option.count()) await option.click()
            else {
              await picker.getByLabel('仓库路径', {exact:true}).fill(path)
              await picker.getByRole('button', {name:'添加仓库', exact:true}).click()
            }
          }
          const select = async (graph, repo, path) => {
            await choose(path)
            await row(graph, git(repo, 'rev-parse', 'HEAD')).waitFor()
          }
          await check({page, graph, frontend:join(root, frontendPath), frontendPath, backend:join(root, 'backend/shared'), git, select, choose, output})
        }, 'Git Graph dual repository')
      }
      await test('keyboard-copy-and-focus',async ({page,graph,focus,copy,modelMenu,openMenu,local,origin,mirror})=>{
        await ref(row(graph,mainTip),'main').click()
        const hash=await selected(graph).getAttribute('data-commit-hash')
        await openMenu(origin)
        assert.equal(await clip(page),'main','opening menu leaves clipboard alone')
        await page.keyboard.press('ArrowDown')
        assert(await active(copy),'ArrowDown reaches copy')
        assert.equal(await selected(graph).getAttribute('data-commit-hash'),hash,'ArrowDown inside the branch menu preserves the selected graph commit')
        await page.keyboard.press('Home')
        assert(await active(focus),'Home reaches focus')
        await page.keyboard.press('End')
        assert(await active(copy),'End reaches copy')
        await page.keyboard.press('Enter')
        await modelMenu.waitFor({state:'hidden'}).catch(error=>{throw Error('Enter on Copy closes the menu | '+error.message)})
        await expect(async()=>await clip(page)==='origin/feature','copy targets origin')
        assert(await active(origin),'copy returns focus')
        await openMenu(mirror)
        await copy.click()
        await expect(async()=>await clip(page)==='mirror/feature','each merged element copies its own full name')
        await openMenu(local,'Shift+F10')
        await page.keyboard.press('Escape')
        await modelMenu.waitFor({state:'hidden'}).catch(error=>{throw Error('Escape closes the reference menu | '+error.message)})
        assert(await active(local),'Esc returns focus')
        await openMenu(local,'ContextMenu')
        await page.keyboard.press('Tab')
        await modelMenu.waitFor({state:'hidden'}).catch(error=>{throw Error('Tab closes the reference menu | '+error.message)})
        if (!await active(mirror) && !await active(origin)) {
          const landing = await page.evaluate(() => {
            const element = document.activeElement
            return element?.tagName + ' ' + (element?.getAttribute('aria-label') || element?.getAttribute('title') || element?.textContent || '').trim().slice(0,120)
          })
          assert.fail('one Tab reaches the next reference; actual focus: '+landing)
        }
        const next=await active(mirror)?mirror:origin
        await openMenu(next)
        await page.keyboard.press('Shift+Tab')
        assert(await active(local),'one Shift+Tab reaches the previous reference')
      })
      await test('precise-focus-and-details',async ({page,graph,focus,copy,modelMenu,openMenu,local})=>{
        await row(graph,localTip).click()
        const details=graph.locator('[data-inline-details]')
        const internal=ref(details,'origin/feature').first()
        await openMenu(internal)
        await copy.click()
        await expect(async()=>await clip(page)==='origin/feature','commit details menu copies exact remote')
        await graph.getByRole('button',{name:/^分支[:：]/u}).click()
        const branches=graph.getByRole('dialog',{name:'分支',exact:true})
        const remoteBranch = branches.getByRole('button',{name:/^other\/feature\b/u})
        await openMenu(remoteBranch)
        await page.keyboard.press('Escape')
        await modelMenu.waitFor({state:'hidden'})
        await expect(async()=>await branches.isVisible()&&await active(remoteBranch),'first Esc closes only the branch menu and returns focus to its toolbar row')
        await page.keyboard.press('Escape')
        await branches.waitFor({state:'hidden'})

        const findToggle = graph.getByRole('button',{name:'查找',exact:true})
        await findToggle.click()
        const search = graph.getByRole('searchbox',{name:'查找提交',exact:true})
        await search.fill('Remote feature only')
        await expect(async()=>await row(graph,remoteTip).getAttribute('data-find-current')==='true'&&await row(graph,localTip).count()===1,'Find highlights the match without filtering the graph')
        await graph.getByRole('button',{name:/^分支[:：]/u}).click()
        await openMenu(remoteBranch)
        await focus.click()
        await modelMenu.waitFor({state:'hidden'})
        await graph.getByText('只显示 other/feature',{exact:true}).waitFor()
        const dest=row(graph,remoteTip)
        await expect(async()=>await dest.getAttribute('aria-pressed')==='true'&&await active(dest),'exact remote history selects and focuses its own tip')
        await expect(async()=>await row(graph,localTip).count()===0,'unrelated same-name history is excluded')
        assert.equal(await search.inputValue(),'Remote feature only','locating retains the active search when it already shows this tip')
        await search.fill('')
        await findToggle.click()
        await graph.getByRole('button',{name:'显示全部分支',exact:true}).click()
        await openMenu(local)
        await focus.click()
        await graph.getByText('只显示 feature',{exact:true}).waitFor()
        const localRow=row(graph,localTip)
        await expect(async()=>await localRow.getAttribute('aria-pressed')==='true'&&await active(localRow),'local focus selects and focuses its tip')
        {
          const baseRow = row(graph, git(fixture, 'rev-parse', 'feature^'))
          await graph.getByRole('button', { name: '查找', exact: true }).click()
          const find = graph.getByRole('searchbox', { name: '查找提交', exact: true })
          await find.fill('Main base')
          await expect(async () => await baseRow.getAttribute('data-find-current') === 'true', 'Find highlights the one matching commit')
          await openMenu(local)
          await focus.click()
          await expect(async () => await localRow.getAttribute('aria-pressed') === 'true' && await active(localRow), 'precise focus keeps the tip selected while Find stays open')
          assert.equal(await find.inputValue(), 'Main base')
          await graph.getByRole('button', { name: '下一个 ▸', exact: true }).click()
          await expect(async () => await baseRow.getAttribute('data-find-current') === 'true' && await localRow.getAttribute('aria-pressed') === 'true', 'Find Next preserves the selected commit')
          await graph.getByRole('button', { name: '查找', exact: true }).click()
        }

        await graph.getByRole('button',{name:'显示全部分支',exact:true}).click()
        await row(graph,remoteTip).waitFor()
        // The full graph has several “Main” matches. The remote branch has only the common base.
        // Narrowing the result must not let the clamped Find index take focus from its tip.
        await graph.getByRole('button',{name:'查找',exact:true}).click()
        const findBar = graph.getByRole('searchbox',{name:'查找提交',exact:true})
        await findBar.fill('Main')
        const match = graph.locator('[data-find-current="true"]')
        await expect(async()=> (await match.innerText()).toLowerCase().includes('main'),'Find highlights a matching row')
        const firstMatch = await match.getAttribute('data-commit-hash')
        const nextMatch = graph.getByRole('button',{name:'下一个 ▸',exact:true})
        await nextMatch.click()
        await expect(async()=>await match.getAttribute('data-commit-hash')!==firstMatch,'Find moves to another match')
        await graph.getByRole('button',{name:/^分支[:：]/u}).click()
        await openMenu(remoteBranch)
        await focus.click()
        await graph.getByText('只显示 other/feature',{exact:true}).waitFor()
        await expect(async()=>await dest.getAttribute('aria-pressed')==='true' && await active(dest),'shrinking Find results keeps the located tip selected and focused')
        assert.equal(await findBar.inputValue(),'Main')
        await nextMatch.click()
        await expect(async()=>await row(graph,git(fixture,'rev-parse','feature^')).getAttribute('data-find-current')==='true'&&await dest.getAttribute('aria-pressed')==='true','Find Next highlights the remaining match without changing selection')
        await graph.getByRole('button',{name:'查找',exact:true}).click()
        await graph.getByRole('button',{name:'显示全部分支',exact:true}).click()
        await row(graph,remoteTip).waitFor()
        const toggleFilters = graph.locator('button[title="筛选提交"]')
        await toggleFilters.click()
        const glob = graph.getByRole('textbox',{name:'分支过滤',exact:true})
        await glob.fill('feat*')
        await page.keyboard.press('Escape')
        await glob.waitFor({state:'hidden'})
        await expect(async()=>await row(graph,remoteTip).count()===0&&await local.isVisible(),'glob is active and admits the local branch before locating')
        await openMenu(local)
        await focus.click()
        await expect(async()=>await localRow.getAttribute('aria-pressed')==='true'&&await active(localRow),'locating focuses the tip with an applicable glob')
        await toggleFilters.click()
        assert.equal(await glob.inputValue(),'feat*','locating retains the glob that already admits this branch')
        await page.keyboard.press('Escape')
        await glob.waitFor({state:'hidden'})

        // Git itself is the authority for wildcard and path-separator behavior.
        for (const pattern of ['other/*','other[^!]feature','other[/]feature','other/***/feature']) {
          await graph.getByRole('button',{name:'显示全部分支',exact:true}).click()
          await toggleFilters.click()
          const entered = pattern+',main'
          await glob.fill(entered)
          await page.keyboard.press('Escape')
          await glob.waitFor({state:'hidden'})
          await graph.getByRole('button',{name:/^分支[:：]/u}).click()
          await openMenu(remoteBranch)
          await focus.click()
          await graph.getByText('只显示 other/feature',{exact:true}).waitFor()
          await expect(async()=>await dest.getAttribute('aria-pressed')==='true'&&await active(dest),'exact target remains selected for glob '+pattern)
          const matching = git(fixture,'for-each-ref','--format=%(refname)','refs/remotes/'+pattern).split('\n').includes('refs/remotes/other/feature')
          await toggleFilters.click()
          const actual = (await glob.inputValue()).split(',').map(value=>value.trim()).filter(Boolean)
          assert.deepEqual(actual,matching?[pattern,'main']:[],'glob retention agrees with Git for '+pattern)
          await page.keyboard.press('Escape')
          await glob.waitFor({state:'hidden'})
        }
      })
      await test('narrow-resize-and-dismiss',async ({page,graph,focus,modelMenu,openMenu,local})=>{
        const sidebar=page.locator('[data-side="rightbar"]')
        const pane=await sidebar.boundingBox()
        assert(pane,'right sidebar must be visible')
        await page.mouse.move(pane.x+4,320)
        await page.mouse.down()
        try { await page.mouse.move(1100,320,{steps:4}) } finally { await page.mouse.up() }
        await expect(async()=>{const box=await graph.boundingBox();return box&&box.width<=370},'dragged sidebar to 370px or less')
        await page.setViewportSize({width:820,height:680})
        await openMenu(local)
        const within=async()=>{
          const box=await modelMenu.boundingBox()
          const viewport=page.viewportSize()
          return Boolean(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1)
        }
        await expect(within,'menu must fit viewport')
        await page.setViewportSize({width:760,height:620})
        await expect(async()=>!(await focus.isVisible())||await within(),'resize keeps menu in view or closes it')
        await page.keyboard.press('Escape')
        await modelMenu.waitFor({state:'hidden'})
        await page.setViewportSize({width:1460,height:900})
        await openMenu(local)
        const outside=graph.getByRole('button',{name:'查找',exact:true})
        await outside.click()
        await modelMenu.waitFor({state:'hidden'})
        await expect(()=>graph.evaluate(g=>g.contains(document.activeElement)),'outside click leaves focus in the graph')
      })
      await test('non-branches-and-submodule',async ({page,graph,focus,copy,modelMenu,openMenu,repo,origin})=>{
        for(const name of ['control-tag']){
          const tag=ref(graph,name).first()
          await tag.waitFor()
          await page.evaluate(()=>window.addEventListener('contextmenu',event=>{queueMicrotask(()=>{window.testContextDefault=event.defaultPrevented})},{capture:true,once:true}))
          await tag.click({button:'right'})
          await expect(()=>page.evaluate(()=>window.testContextDefault===false),'non-branch retains browser menu for '+name)
          assert.equal(await focus.isVisible(),false)
        }
        const alias = ref(graph,'origin/HEAD').first()
        await page.evaluate(() => window.addEventListener('contextmenu', e => { window.aliasContextEvent = e }, { capture: true, once: true }))
        await openMenu(alias)
        assert.equal(await page.evaluate(() => window.aliasContextEvent.defaultPrevented), true)
        await copy.click()
        await expect(async () => await clip(page) === 'origin/HEAD', 'copies the clicked symbolic label')
        for (const name of ['other/HEAD','other/topic/HEAD']) {
          const directRef = ref(row(graph,remoteTip),name)
          await openMenu(directRef)
          await copy.click()
          await expect(async()=>await clip(page)===name,'real remote branch can be copied: '+name)
        }
        await openMenu(origin)
        await repo('modules/child')
        await modelMenu.waitFor({state:'hidden'})
        const remote=ref(row(graph,git(child,'rev-parse','refs/remotes/origin/feature')),'origin/feature')
        await openMenu(remote)
        await focus.click()
        await graph.getByText('只显示 origin/feature',{exact:true}).waitFor()
        await expect(async()=>await selected(graph).getAttribute('data-commit-hash')===git(child,'rev-parse','refs/remotes/origin/feature'),'child remote independent of main')
        await repo('control-main')
        await row(graph,mainTip).waitFor()
      })
      await test('slow-copy-and-live-tip',async ({page,graph,focus,copy,modelMenu,openMenu,local,origin})=>{
        await graph.getByRole('button',{name:'查找',exact:true}).click()
        const search = graph.getByRole('searchbox',{name:'查找提交',exact:true})
        const panel = graph.locator('.dsh-git-graph-panel')
        const scrollBefore = await panel.evaluate(element=>element.scrollLeft)
        await search.fill('Main feature')
        await expect(async()=>await row(graph,localTip).locator('.dsh-git-graph-find-highlight').count()===1&&await row(graph,remoteTip).count()===1,'Find highlights local history and leaves other rows in the graph')
        assert.equal(await panel.evaluate(element=>element.scrollLeft),scrollBefore,'Find keeps the horizontal graph position')
        await page.evaluate(()=>Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:()=>new Promise(resolve=>{window.releaseTestCopy=resolve})}))
        await openMenu(origin)
        await copy.click()
        await page.waitForFunction(()=>typeof window.releaseTestCopy==='function')
        await modelMenu.waitFor({state:'hidden'})
        await openMenu(local)
        await page.evaluate(()=>{window.releaseTestCopy();delete navigator.clipboard.writeText})
        await focus.waitFor()
        assert(await active(focus),'slow older copy does not replace newer menu focus')
        const advanced=git(fixture,'commit-tree',localTip+'^{tree}','-p',localTip,'-m','External advance for acceptance')
        git(fixture,'update-ref','refs/heads/feature',advanced,localTip)
        try {
          await focus.click()
          const moving=row(graph,advanced)
          await expect(async()=>await moving.getAttribute('aria-pressed',{timeout:200})==='true'&&await active(moving),'focus uses latest returned tip')
          assert.equal(await search.inputValue(),'Main feature','locating a moved branch leaves the Find query intact')
          await row(graph,localTip).waitFor()
        } finally { git(fixture,'update-ref','refs/heads/feature',localTip,advanced) }
      })
    }
  } finally { await browser.close() }
  await writeFile(join(output,'browser.json'),JSON.stringify(results,null,2)+'\n')
  return {results,chromeVersion}
}
