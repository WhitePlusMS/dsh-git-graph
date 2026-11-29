import { readFile, readdir, stat } from 'node:fs/promises'
import { join, dirname, resolve, relative, isAbsolute } from 'node:path'

const escape=sc=>sc.replace(/[.*+?^$\{\}()|[\]\\]/gu,'\\$&')
async function latestFailures(repo, output){
  const results=dirname(output)
  const events=[]
  for(const entry of await readdir(results,{withFileTypes:true})){
    if(!entry.isDirectory()||entry.name===output.split(/[\\/]/u).at(-1))continue
    const folder=join(results,entry.name)
    const log=join(folder,'unit-tests.log')
    const targeted=join(folder,'unit-failures.json')
    for(const path of [log,targeted]){
      try{events.push({path,time:(await stat(path)).mtimeMs})}
      catch(error){if(error.code!=='ENOENT')throw error}
    }
  }
  events.sort((a,b)=>b.time-a.time)
  const path=events[0]?.path
  if(!path)throw Error('No previous unit test result')
  if(path.endsWith('.json')){
    const result=JSON.parse(await readFile(path,'utf8'))
    return result.testResults.flatMap(file=>file.assertionResults.filter(x=>x.status==='failed').map(x=>[file.name,x.fullName]))
  }
  const text=(await readFile(path,'utf8')).replace(/\x1b\[[0-9;]*m/gu,'')
  return [...text.matchAll(/^\s*FAIL\s+(tests[\\/]\S+)\s+>\s+(.+)$/gmu)]
    .map(x=>[resolve(repo,x[1]),x[2].replaceAll(' > ',' ').trim()])
}
export async function runUnitFailures({repo,output,run}){
  const pairs=await latestFailures(repo,output)
  if(!pairs.length)throw Error('No confidently identified failing unit test. Review the previous failure.')
  const paths=[...new Set(pairs.map(([file])=>relative(repo,file)))]
  if(paths.some(x=>isAbsolute(x)||!/^tests[\\/]/u.test(x)))throw Error('Invalid reported unit test path')
  const titles=[...new Set(pairs.map(([,name])=>name))]
  const pattern='^(?:'+titles.map(escape).join('|')+')$'
  const resultPath=join(output,'unit-failures.json')
  run('unit-failures',process.execPath,[join(repo,'node_modules','vitest','vitest.mjs'),'run',...paths,
    '-t',pattern,'--maxWorkers=1','--testTimeout=15000','--reporter=default','--reporter=json','--outputFile.json='+resultPath])
  const report=JSON.parse(await readFile(resultPath,'utf8'))
  const passed=new Set(report.testResults.flatMap(file=>file.assertionResults.filter(x=>x.status==='passed')
    .map(x=>JSON.stringify([resolve(file.name),x.fullName]))))
  if(pairs.some(([file,title])=>!passed.has(JSON.stringify([resolve(file),title]))))throw Error('A previously failed test did not actually run and pass')
}