import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { GitGraphBranch } from '../src/domain.ts'
import { loadGitGraph, parseBranches, pinBranchTips } from '../src/git.ts'
import { gitGraphSnapshotSchema } from '../src/typert.shared.ts'

const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-branch-actions-'))
const repo = join(workspace, 'repo')
const race = join(workspace, 'race')
const globRace = join(workspace, 'glob-race')
const signal = new AbortController().signal
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_CONFIG_/iu.test(name)))

function git(cwd: string, args: string[]): string {
  const result = spawnSync('git', args, { cwd, env: cleanEnv, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout.trim()
}

function commit(cwd: string, message: string): string {
  git(cwd, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', message])
  return git(cwd, ['rev-parse', 'HEAD'])
}

function gitContext(after: (argv: readonly string[]) => void = () => {}): Context {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      const child = spawn(spec.argv[0]!, spec.argv.slice(1), {
        cwd: spec.cwd,
        env: { ...cleanEnv, ...spec.env },
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      let out = ''
      let err = ''
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => { out += chunk })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => { err += chunk })
      const abort = () => child.kill()
      spec.signal?.addEventListener('abort', abort, { once: true })
      const done = new Promise<{ exitCode: number | null; signal: NodeJS.Signals | null }>((resolveDone, reject) => {
        child.once('error', reject)
        child.once('close', (exitCode, processSignal) => {
          spec.signal?.removeEventListener('abort', abort)
          try { after(spec.argv) } finally { resolveDone({ exitCode, signal: processSignal }) }
        })
      })
      return { done, terminate: abort, collected: {
        stdout: { readFrom: () => ({ text: out, lossy: false }) },
        stderr: { readFrom: () => ({ text: err, lossy: false }) },
      } }
    },
  }
  return { subprocess } as unknown as Context
}

let featureOld = ''
let featureTip = ''
let topicListed = ''
let topicMove = ''
let raceBase = ''
let globRoot = ''
let globAncestor = ''
let globEndpoint = ''

beforeAll(() => {
  mkdirSync(repo)
  git(repo, ['init', '-q', '-b', 'main'])
  commit(repo, 'base')
  git(repo, ['branch', 'feature'])
  git(repo, ['switch', '-q', 'feature'])
  featureOld = commit(repo, 'feature old searchable')
  featureTip = commit(repo, 'feature latest tip')

  mkdirSync(race)
  git(race, ['init', '-q', '-b', 'main'])
  raceBase = commit(race, 'race base')
  git(race, ['branch', 'topic'])
  git(race, ['switch', '-q', 'topic'])
  topicListed = commit(race, 'topic listed tip')
  git(race, ['switch', '-q', '-c', 'next'])
  topicMove = commit(race, 'topic moves after listing')
  git(race, ['switch', '-q', 'main'])
  git(race, ['branch', '-f', 'topic', topicListed])

  mkdirSync(globRace)
  git(globRace, ['init', '-q', '-b', 'main'])
  globRoot = commit(globRace, 'root')
  git(globRace, ['branch', 'topic'])
  git(globRace, ['switch', '-q', 'topic'])
  globAncestor = commit(globRace, 'ancestor-only needle')
  globEndpoint = commit(globRace, 'branch endpoint')
  git(globRace, ['switch', '-q', 'main'])
  git(globRace, ['branch', '-f', 'topic', globEndpoint])
}, 15000)

afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('exact branch reads', () => {
  it('keeps the ordinary exact-branch search and output contract', async () => {
    const ordinary = await loadGitGraph(ctx(), { path: repo, branches: ['refs/heads/feature'], search: 'old searchable', maxCommits: 20 }, { signal })
    expect('focus' in ordinary).toBe(false)
    expect(ordinary.commits.map(entry => entry.hash)).toEqual([featureOld])
    expect(() => gitGraphSnapshotSchema.parse(ordinary)).not.toThrow()
  })

  it('clears only a search or glob that cannot show the effective tip for an explicit locate', async () => {
    const blocked = await loadGitGraph(ctx(), { path: repo, branches: ['refs/heads/feature'], locate: true, search: 'old searchable', glob: ['other-*'], maxCommits: 20 }, { signal })
    expect(blocked.focus).toEqual({ ref: 'refs/heads/feature', tip: featureTip, search: '', glob: [] })
    expect(blocked.commits[0]?.hash).toBe(featureTip)
    expect(blocked.commits[0]?.refs).toContainEqual({ kind: 'head', name: 'feature' })

    const kept = await loadGitGraph(ctx(), { path: repo, branches: ['refs/heads/feature'], locate: true, search: 'latest tip', glob: ['feat*'], maxCommits: 20 }, { signal })
    expect(kept.focus).toEqual({ ref: 'refs/heads/feature', tip: featureTip, search: 'latest tip', glob: ['feat*'] })
    expect(kept.commits.map(entry => entry.hash)).toEqual([featureTip])
    expect(() => gitGraphSnapshotSchema.parse(kept)).not.toThrow()
  })

  it('keeps the glob-only result shape free of locate diagnostics', async () => {
    const glob = await loadGitGraph(ctx(), { path: repo, glob: ['feat*'], maxCommits: 20 }, { signal })
    expect('focus' in glob).toBe(false)
    expect(Object.keys(glob.branches[0] ?? {}).sort()).toEqual(['hash', 'isCurrent', 'kind', 'name'])
    expect(glob.commits.map(entry => entry.hash)).toContain(featureTip)
  })

  it('uses the first tip snapshot when a glob ref moves before the membership listing', async () => {
    let moved = false
    const racing = gitContext(argv => {
      if (moved || !argv.includes('for-each-ref')) return
      moved = true
      git(globRace, ['branch', '-f', 'topic', globAncestor])
    })
    const first = await loadGitGraph(racing, { path: globRace, glob: ['top*'], maxCommits: 20 }, { signal })
    expect(moved).toBe(true)
    expect('focus' in first).toBe(false)
    expect(first.branches.find(branch => branch.name === 'topic')?.hash).toBe(globEndpoint)
    expect(first.commits.map(entry => entry.hash)).toEqual([globEndpoint, globAncestor, globRoot])
    expect(first.commits.find(entry => entry.hash === globEndpoint)?.refs)
      .toContainEqual({ kind: 'head', name: 'topic' })
    expect(first.commits.find(entry => entry.hash === globAncestor)?.refs
      .some(ref => ref.kind === 'head' && ref.name === 'topic')).toBe(false)

    const next = await loadGitGraph(ctx(), { path: globRace, glob: ['top*'], maxCommits: 20 }, { signal })
    expect(next.branches.find(branch => branch.name === 'topic')?.hash).toBe(globAncestor)
    expect(next.commits.map(entry => entry.hash)).toEqual([globAncestor, globRoot])
    expect(next.commits.find(entry => entry.hash === globAncestor)?.refs)
      .toContainEqual({ kind: 'head', name: 'topic' })
  })

  it('pins branch labels and history to the tip listed before a forward ref move', async () => {
    let moved = false
    const racing = gitContext(argv => {
      if (moved || !argv.includes('for-each-ref')) return
      moved = true
      git(race, ['update-ref', 'refs/heads/topic', topicMove])
    })
    const first = await loadGitGraph(racing, { path: race, branches: ['refs/heads/topic'], maxCommits: 20 }, { signal })
    expect(moved).toBe(true)
    expect('focus' in first).toBe(false)
    expect(first.branches.find(branch => branch.name === 'topic')?.hash).toBe(topicListed)
    expect(first.commits.map(entry => entry.hash)).toEqual([topicListed, raceBase])
    expect(first.commits.find(entry => entry.hash === topicListed)?.refs)
      .toContainEqual({ kind: 'head', name: 'topic' })
    expect(first.commits.some(entry => entry.hash === topicMove)).toBe(false)

    const next = await loadGitGraph(ctx(), { path: race, branches: ['refs/heads/topic'], maxCommits: 20 }, { signal })
    expect(next.branches.find(branch => branch.name === 'topic')?.hash).toBe(topicMove)
    expect(next.commits[0]?.hash).toBe(topicMove)
  })
})

describe('branch parsing and pinning', () => {
  it('excludes symbolic refs but keeps a direct remote HEAD ref', () => {
    const branches = parseBranches([
      'refs/remotes/origin/HEAD\u0000a\u0000origin/HEAD\u0000refs/remotes/origin/main',
      'refs/remotes/other/HEAD\u0000b\u0000other/HEAD\u0000',
      'refs/remotes/other/topic/HEAD\u0000c\u0000other/topic/HEAD\u0000',
    ].join('\n'), 'main')
    expect(branches.map(branch => branch.name)).toEqual(['other/HEAD', 'other/topic/HEAD'])
  })

  it('keeps tags and symbolic aliases while moving real branch labels to listed tips', () => {
    const branch: GitGraphBranch = { name: 'topic', hash: 'b'.repeat(40), kind: 'local', isCurrent: false }
    const remote: GitGraphBranch = { name: 'origin/topic', hash: branch.hash, kind: 'remote', isCurrent: false,
      aliases: ['origin/HEAD'] }
    const commits = pinBranchTips([{
      hash: branch.hash, parents: [], author: '', email: '', date: '', committerDate: '', subject: '',
      refs: [
        { kind: 'head', name: 'topic' },
        { kind: 'remote', name: 'origin/HEAD' },
        { kind: 'tag', name: 'v1' },
      ],
      isHead: false,
    }], [branch, remote], null)
    expect(commits[0]?.refs).toEqual([
      { kind: 'tag', name: 'v1' },
      { kind: 'head', name: 'topic' },
      { kind: 'remote', name: 'origin/topic' },
      { kind: 'remote', name: 'origin/HEAD' },
    ])
  })
})

function ctx(): Context {
  return gitContext()
}
