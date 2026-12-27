import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { openSync, closeSync } from 'node:fs'
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import profile from './profile.json' with { type: 'json' }
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { runBrowser } from './browser.mjs'
import { runRaces } from './check-races.mjs'
import { runUnitFailures } from './unit-failures.mjs'

const npmCli=join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js')
function dshEntrypoint() {
  if (process.env.DSH_CLI_JS) return resolve(process.env.DSH_CLI_JS)
  const result = spawnSync(process.execPath, [npmCli, 'root', '-g'], { encoding: 'utf8', windowsHide: true })
  if (result.status !== 0) throw Error('Cannot locate global DSH. Set DSH_CLI_JS to its lib/bin.js.')
  return join(result.stdout.trim(), '@deepseek-ai', 'dsh', 'lib', 'bin.js')
}
const [workspace,requestedOutput,providedArchive,mode='full']=process.argv.slice(2)
const fast=new Set(['typecheck','unit-tests','unit-failures','build','git-tip-race','stale-menu-race'])
const dualCases = ['pull-local-branch', 'repository-paging']
const browserCases=new Set(['baseline-gestures','keyboard-copy-and-focus','precise-focus-and-details','narrow-resize-and-dismiss','non-branches-and-submodule','slow-copy-and-live-tip', ...dualCases])
const scopeOnly=fast.has(mode)
const packageOnly=mode==='pack'||mode==='package-entries'
if(!scopeOnly&&!packageOnly&&!browserCases.has(mode)&&!['baseline','full'].includes(mode))throw Error('Unknown validation case')
if(!workspace||!requestedOutput) throw Error('Usage: node verify.mjs REPO NEW_RESULT_DIR - CASE')
const repo=resolve(workspace)
const output=resolve(requestedOutput)
const results=[]
const artifacts={}
const runtime={}
const env={...process.env,DSH_HOME:join(output,'home')}
const pkg='@whiteplusms/dsh-git-graph'
const npm=(id,...args)=>run(id,process.execPath,[npmCli,...args])
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')

await mkdir(output)
let server, packageSha256, installedClientSha256, sourceState
let port
function run(id,command,args,extra={}) {
  const p=spawnSync(command,args,{cwd:repo,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024,timeout:180_000,...extra})
  const out=p.stdout??''
  const err=p.stderr??''
  writeFileSyncResult(id,out,err)
  const repairable = !p.error && p.status > 0 && (/error TS\d+:/u.test(out+err) || /AssertionError|Tests\s+\d+ failed/u.test(out+err))
  results.push({id,passed:p.status===0,exitCode:p.status,log:id+'.log',...(repairable ? {repairable:true} : {})})
  if(p.status!==0) throw Error(id+' failed, see '+id+'.log'+(p.error?' ('+p.error.message+')':''))
  return out
}
const outputLogs=[]
function writeFileSyncResult(id,stdout,stderr) {
  outputLogs.push(writeFile(join(output,id+'.log'),stdout+stderr))
}
const git=(...args)=>spawnSync('git',['--no-optional-locks',...args],{cwd:repo,encoding:null,windowsHide:true,maxBuffer:16*1024*1024})
async function trackedState() {
  const diff=git('diff','--binary','HEAD')
  const head=git('rev-parse','HEAD')
  const source=git('diff','--binary','HEAD','--','.',':(exclude)lib/**')
  const untracked=git('ls-files','--others','--exclude-standard','-z')
  if([head,diff,source,untracked].some(x=>x.status!==0)) throw Error('git state unavailable')
  // Generated lib may change during npm run build. Include working source and newly added source files.
  const input=createHash('sha256').update(source.stdout)
  for(const path of untracked.stdout.toString().split('\0').filter(x=>x&&!x.startsWith('lib/')).sort()){
    input.update(JSON.stringify([path,digest(await readFile(join(repo,path)))]))
  }
  return {head:head.stdout.toString().trim(),trackedDiff:digest(diff.stdout),sourceDiff:input.digest('hex')}
}
let failure
try {
  sourceState=await trackedState()
  if (process.env.DSH_ACCEPTANCE_BASE) {
    assert.equal(git('merge-base','--is-ancestor',process.env.DSH_ACCEPTANCE_BASE,'HEAD').status,0,'candidate must descend from the dispatch baseline')
  }
  if (mode==='full'||mode==='typecheck') npm('typecheck','run','typecheck')
  if (mode==='full'||mode==='unit-tests') npm('unit-tests','test','--','--maxWorkers=1','--testTimeout=15000')
  if (mode==='full'||mode==='git-tip-race'||mode==='stale-menu-race') {
    await runRaces({repo,output,run,selected:mode==='full'?undefined:mode})
  }
  if (mode==='unit-failures') await runUnitFailures({repo,output,run})
  if (mode==='build') npm('build','run','build')
  if (!scopeOnly) {
  assert(!providedArchive || providedArchive==='-','acceptance builds the candidate archive from source')
  npm('build','run','build')
  const files=JSON.parse(npm('pack','pack','--json','--ignore-scripts','--pack-destination',output))
  const archive=join(output,files[0].filename)
  packageSha256=digest(await readFile(archive))
  const fixtureRoot=join(output,'fixture')
  const fixture=join(fixtureRoot,'control-main')
  const dshCli=dshEntrypoint()
  runtime.dsh=JSON.parse(await readFile(join(dirname(dshCli),'..','package.json'),'utf8')).version
  const snapshot=()=>run('git-after',process.execPath,[join(import.meta.dirname,'fixture.mjs'),'snapshot',fixtureRoot])
  const needsDual = mode === 'full' || dualCases.includes(mode)
  const before=run('git-before',process.execPath,[join(import.meta.dirname,'fixture.mjs'),'init',fixtureRoot, ...(needsDual ? ['dual'] : [])])
  await mkdir(join(env.DSH_HOME,'storages'),{recursive:true})
  const workspaceId=randomUUID()
  const time=new Date().toISOString()
  const storage={unit:{name:'workspace',version:2},global:{initialized:true,workspaceIds:[workspaceId],archivedSessionIds:[],pinnedSessionIds:[],defaultWorkspaceId:workspaceId},tables:{workspaces:{[workspaceId]:{path:fixture,title:'Git Graph fixture',sessionIds:[],createdAt:time,updatedAt:time}}}}
  if (needsDual) {
    const dualId = randomUUID()
    storage.global.workspaceIds.push(dualId)
    storage.tables.workspaces[dualId] = { ...storage.tables.workspaces[workspaceId], path: join(fixtureRoot, 'dual-workspace'), title: 'Git Graph dual repository' }
  }
  if (process.env.DSH_GRAPH_MULTI_DIR === '1') {
    assert.equal(mode, 'baseline')
    const environmentId = randomUUID()
    const workspace = storage.tables.workspaces[workspaceId]
    delete workspace.path
    workspace.defaultEnvironmentId = environmentId
    storage.unit.version = 3
    storage.tables.environments = { [environmentId]: {
      resources: [fixture, join(fixtureRoot, 'control-sub-source')].map(path => ({ kind: 'dir', path })),
      createdAt: time, updatedAt: time,
    } }
  }
  await writeFile(join(env.DSH_HOME,'storages','workspace.json'),JSON.stringify(storage),'utf8')
  run('install',process.execPath,[dshCli,'plugin','--profile','web','add',archive,'--ignore-scripts'],{env})
  const profile=join(env.DSH_HOME,'profiles','web')
  await writeFile(join(profile,'cordis.patch.yml'),'- id: ui-settings-general\n  name: "@deepseek-ai/dsh-client-ui-settings-general"\n  config:\n    welcomeNoticeVersion: 2026-09-28.1\n','utf8')
  const install=join(profile,'node_modules',pkg)
  const unpacked=join(output,'unpacked')
  await mkdir(unpacked)
  run('unpack','tar',['-xzf',archive,'-C',unpacked])
  const unpackedPackage=join(unpacked,'package')
  await symlink(join(repo,'node_modules'),join(unpackedPackage,'node_modules'),'junction')
  run('package-entries',process.execPath,[join(repo,'scripts','verify-package.mjs'),unpackedPackage])
  installedClientSha256=digest(await readFile(join(install,'lib','client.js')))
  assert.equal(installedClientSha256,digest(await readFile(join(unpackedPackage,'lib','client.js'))),'installed client must match archive')
  artifacts.archive={path:basename(archive),sha256:packageSha256}
  artifacts.installedClient={path:relative(output,join(install,'lib','client.js')),sha256:installedClientSha256}
  artifacts.unpackedClient={path:relative(output,join(unpackedPackage,'lib','client.js')),sha256:installedClientSha256}
  if (!packageOnly) {
  const log=join(output,'web.stdout.log')
  const stdout=openSync(log,'w')
  const stderr=openSync(join(output,'web.stderr.log'),'w')
  try {
    server=spawn(process.execPath,[dshCli,'web','--host','127.0.0.1','--port','0','--no-open'],{cwd:fixture,env,windowsHide:true,stdio:['ignore',stdout,stderr]})
  } finally { closeSync(stdout);closeSync(stderr) }
  let url
  for(let i=0;i<120;i++){
    if(server.exitCode!==null)throw Error('DSH Web exited, see web logs')
    url=(await readFile(log,'utf8')).match(/http:\/\/127\.0\.0\.1:(\d+)\/\?token=[A-Za-z0-9_-]+/u)?.[0]
    if(url)break
    await delay(250)
  }
  if(!url)throw Error('DSH Web URL unavailable')
  port=new URL(url).port
  const browser=await runBrowser({url,fixture,output,baseline:mode==='baseline',selectedCase:browserCases.has(mode)?mode:undefined})
  runtime.chrome=browser.chromeVersion
  results.push(...browser.results)
  const after=snapshot()
  const unchanged=before===after
  results.push({id:'git-unchanged',passed:unchanged,comparedPaths:['control-main','control-main/modules/child'],snapshotSha256:digest(before),afterSha256:digest(after)})
  const host=await readFile(log,'utf8')
  results.push({id:'host-registered',passed:/git-graph.*(?:Host service|registered)/iu.test(host)})
  }
  }
  const check=await trackedState()
  results.push({id:'source-stable',passed:check.head===sourceState.head&&check.sourceDiff===sourceState.sourceDiff})
} catch(error) {
  failure=String(error.message).replace(/(\?token=)[^\s'")]+/gu,'$1[redacted]')
} finally {
  if(server?.pid&&server.exitCode===null&&server.signalCode===null){
    const stopped=once(server,'close').then(()=>true)
    server.kill()
    let terminated=await Promise.race([stopped,delay(5000,false,{ref:false})])
    if (!terminated && server.exitCode===null && server.signalCode===null) {
      if (process.platform==='win32') spawnSync('taskkill.exe',['/PID',String(server.pid),'/T','/F'],{windowsHide:true})
      else server.kill('SIGKILL')
      terminated=await Promise.race([stopped,delay(5000,false,{ref:false})])
    }
    results.push({id:'web-stopped',passed:terminated})
  }
  if(port) {
    const closed=await fetch('http://127.0.0.1:'+port,{signal:AbortSignal.timeout(800)}).then(()=>false,()=>true)
    results.push({id:'port-closed',passed:closed})
  }
  await Promise.all(outputLogs)
  const ids = new Set(results.map(row => row.id))
  const complete = mode !== 'full' || (results.length === profile.required.length && profile.required.every(id => ids.has(id)))
  const summary={passed:complete&&!failure&&results.every(x=>x.passed),repo,mode,sourceInput:sourceState,sourceOutput:await trackedState(),packageSha256,installedClientSha256,artifacts,runtime,results,failure}
  await writeFile(join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n')
  console.log(JSON.stringify({passed:summary.passed,packageSha256,checks:results.length,failed:results.filter(x=>!x.passed),failure,evidence:join(output,'summary.json')}))
  if(!summary.passed)process.exitCode=1
}
