import { cp, mkdir, readFile, readdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const tests = {
  'git-tip-race': 'git-tip.test.ts',
  'stale-menu-race': 'stale-menu.test.tsx',
}
export async function runRaces({ repo, output, run, selected }) {
  const shadow = join(output, 'race-probe')
  await mkdir(join(shadow, 'tests'), { recursive: true })
  await cp(join(repo, 'src'), join(shadow, 'src'), { recursive: true })
  for (const file of await readdir(repo)) {
    if (/^tsconfig.*\.json$/u.test(file)) await cp(join(repo,file),join(shadow,file))
  }
  await symlink(join(repo, 'node_modules'), join(shadow, 'node_modules'), 'junction')
  // Mount the exact candidate component in jsdom without adding a production export.
  const source = join(shadow, 'src', 'client', 'GitGraphView.tsx')
  const content = await readFile(source, 'utf8')
  if (!/^export function GitGraphContent\(/mu.test(content)) {
    const exposed = content.replace(/^function GitGraphContent\(/mu, 'export function GitGraphContent(')
    if (exposed === content) throw Error('Stale-menu probe could not locate GitGraphContent')
    await writeFile(source, exposed, 'utf8')
  }
  const client=join(shadow,'src','client')
  const native=(await Promise.all((await readdir(client)).filter(x=>x.endsWith('.tsx')).map(x=>readFile(join(client,x),'utf8')))).some(x=>x.includes('.showPopover('))
  const faults = []
  for (const [id, file] of Object.entries(tests)) {
    if (selected && id !== selected) continue
    const from = join(import.meta.dirname, 'races', file)
    const target = join(shadow, 'tests', file)
    if (id === 'stale-menu-race' && !native) {
      // Custom menu handles its own geometry and needs no popover adapter.
      const raw = await readFile(from, 'utf8')
      const adjusted = raw.replace(/  \/\/ jsdom has no layout[\s\S]*?(?=  host = document)/u, '')
      await writeFile(target, adjusted, 'utf8')
    } else {
      await cp(from, target)
    }
    try {
      run(id, process.execPath, [join(repo, 'node_modules', 'vitest', 'vitest.mjs'), 'run',
        'tests/'+file, '--maxWorkers=1', '--testTimeout=15000'], { cwd: shadow })
    } catch (error) { faults.push(error.message) }
  }
  if (faults.length) throw Error(faults.join(' | '))
}
