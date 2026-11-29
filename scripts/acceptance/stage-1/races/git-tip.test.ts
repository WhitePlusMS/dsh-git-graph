import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MAX_SEARCH_COMMITS } from '../src/domain.ts'
import { loadGitGraph } from '../src/git.ts'
import { GRAPH_OUTPUT_SCHEMA } from '../src/runtime.ts'
import { gitGraphSnapshotSchema } from '../src/typert.shared.ts'

/** Real Git fixtures keep platform/path and native wildcard semantics honest. */
const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-regressions-'))
const repo = join(workspace, 'repo')
const history = join(workspace, 'history')
const signal = new AbortController().signal

function git(cwd: string, args: string[], input?: string): string {
  const result = spawnSync('git', args, { cwd, input, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout.trim()
}

function gitContext(parentEnv: NodeJS.ProcessEnv = process.env, beforeSpawn?: (spec: SubprocessSpawnSpec) => void,
  afterSuccess?: (spec: SubprocessSpawnSpec) => void): Context {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      beforeSpawn?.(spec)
      const child = spawn(spec.argv[0]!, spec.argv.slice(1), { cwd: spec.cwd, env: { ...parentEnv, ...spec.env }, stdio: ['ignore', 'pipe', 'pipe'] })
      let out = ''
      let err = ''
      if (spec.stdio.stdout !== 'pipe') child.stdout.setEncoding('utf8').on('data', (chunk: string) => { out += chunk })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => { err += chunk })
      const abort = () => child.kill()
      spec.signal?.addEventListener('abort', abort, { once: true })
      const done = new Promise((resolveDone, reject) => {
        child.once('error', reject)
        child.once('close', (exitCode, processSignal) => {
          spec.signal?.removeEventListener('abort', abort)
          try {
            if (exitCode === 0) afterSuccess?.(spec)
          } catch (error) { reject(error); return }
          resolveDone({ exitCode, signal: processSignal })
        })
      })
      return { done, stdout: child.stdout, terminate: abort, collected: {
        stdout: { readFrom: () => ({ text: out, lossy: false }) },
        stderr: { readFrom: () => ({ text: err, lossy: false }) },
      } }
    },
  }
  return { subprocess } as unknown as Context
}

const ctx = gitContext()

function commit(cwd: string, message: string): string {
  git(cwd, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', message])
  return git(cwd, ['rev-parse', 'HEAD'])
}

let base = ''
let typed = ''
beforeAll(() => {
  mkdirSync(repo)
  git(repo, ['init', '-q', '-b', 'main'])
  mkdirSync(join(repo, 'sub'))
  writeFileSync(join(repo, 'target.txt'), 'content\n')
  writeFileSync(join(repo, 'sub', 'mode.txt'), 'ordinary file\n')
  git(repo, ['add', '.'])
  base = commit(repo, 'base')
  for (const branch of ['feature,comma', 'rama', 'ramb']) git(repo, ['branch', branch])
  // Index-only symlink creation works even on Windows without symlink privilege.
  const blob = git(repo, ['hash-object', '-w', '--stdin'], '../target.txt\n')
  git(repo, ['update-index', '--cacheinfo', `120000,${blob},sub/mode.txt`])
  typed = commit(repo, 'change file type')
  // Treat the actual regular file as such on Windows too; core.symlinks=false
  // deliberately makes Git emulate symlinks and would report only content M.
  git(repo, ['config', 'core.symlinks', 'true'])
  git(repo, ['tag', 'ramb'])
  for (const tag of ['v1', 'v10']) {
    git(repo, ['-c', 'user.name=Tagger', '-c', 'user.email=tag@example.com', 'tag', '-a', tag, '-m', `message ${tag}\nsecond line\u001e separator`])
  }
  git(repo, ['tag', 'light'])

  mkdirSync(history)
  git(history, ['init', '-q', '-b', 'main'])
  // Fast-import avoids 2,001 child processes and supplies deterministic history.
  let input = ''
  for (let i = 0; i <= MAX_SEARCH_COMMITS; i += 1) {
    const message = i === 0 ? 'needle-beyond-search-budget' : `history ${i}`
    input += `commit refs/heads/main\ncommitter Test <test@example.com> ${1700000000 + i} +0000\ndata ${Buffer.byteLength(message)}\n${message}\n\n`
  }
  git(history, ['fast-import', '--quiet'], input)
}, 15000)

afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('Git acquisition regressions', () => {
  it('returns branch history from the same tip as the branch inventory', async () => {
    const ref = 'refs/heads/moving-tip'
    git(repo, ['update-ref', ref, base])
    try {
      const moving = gitContext(process.env, spec => {
        if (spec.argv.includes('log')) git(repo, ['update-ref', ref, typed])
      })
      const snapshot = await loadGitGraph(moving, { path: repo, branches: [ref] }, { signal })
      expect(snapshot.branches.find(branch => branch.name === 'moving-tip')?.hash).toBe(base)
      expect(snapshot.commits.map(entry => entry.hash)).toEqual([base])
      expect(snapshot.commits[0]?.refs.map(ref => ref.name)).toContain('moving-tip')

      const refreshed = await loadGitGraph(ctx, { path: repo, branches: [ref] }, { signal })
      expect(refreshed.branches.find(branch => branch.name === 'moving-tip')?.hash).toBe(typed)
      expect(refreshed.commits.map(entry => entry.hash)).toEqual([typed, base])
    } finally {
      git(repo, ['update-ref', '-d', ref])
    }
  })

  it('anchors each branch label once even when Git moves that branch backwards', async () => {
    const ref = 'refs/heads/moving-back'
    git(repo, ['update-ref', ref, typed])
    try {
      const moving = gitContext(process.env, spec => {
        if (spec.argv.includes('log')) git(repo, ['update-ref', ref, base])
      })
      const snapshot = await loadGitGraph(moving, { path: repo, branches: [ref] }, { signal })
      const labeled = snapshot.commits.filter(entry => entry.refs.some(label => label.name === 'moving-back')).map(entry => entry.hash)
      expect(snapshot.branches.find(branch => branch.name === 'moving-back')?.hash).toBe(typed)
      expect(snapshot.commits.map(entry => entry.hash)).toEqual([typed, base])
      expect(labeled).toEqual([typed])
    } finally {
      git(repo, ['update-ref', '-d', ref])
    }
  })

  it('keeps ordinary exact branch searches filtered when no commit matches', async () => {
    const snapshot = await loadGitGraph(ctx, {
      path: repo, branches: ['refs/heads/main'], search: 'no-matching-commit-fixture',
    }, { signal })
    expect(snapshot.commits).toEqual([])
    const ancestor = await loadGitGraph(ctx, { path: repo, branches: ['refs/heads/main'], search: 'base' }, { signal })
    expect(ancestor.commits.map(entry => entry.hash)).toEqual([base])
    expect('focus' in ancestor).toBe(false)
    expect(() => gitGraphSnapshotSchema.parse(ancestor)).not.toThrow()
  })

  it('keeps the first tip if a glob ref moves between the inventory and membership reads', async () => {
    const ref = 'refs/heads/glob-membership'
    git(repo, ['update-ref', ref, typed])
    let moved = false
    const racing = gitContext(process.env, undefined, spec => {
      if (!moved && spec.argv.includes('for-each-ref')) {
        git(repo, ['update-ref', ref, base])
        moved = true
      }
    })
    try {
      const query = { path: repo, glob: ['glob-members*'] }
      const first = await loadGitGraph(racing, query, { signal })
      expect(moved).toBe(true)
      expect(first.branches.find(branch => branch.name === 'glob-membership')?.hash).toBe(typed)
      expect(first.commits.map(entry => entry.hash)).toEqual([typed, base])
      expect(first.commits.filter(entry => entry.refs.some(label => label.name === 'glob-membership')).map(entry => entry.hash)).toEqual([typed])
      const next = await loadGitGraph(ctx, query, { signal })
      expect(next.commits.map(entry => entry.hash)).toEqual([base])
    } finally { git(repo, ['update-ref', '-d', ref]) }
  })

  it('does not move a snapshotted glob branch label to a later ref destination', async () => {
    const ref = 'refs/heads/glob-moving'
    git(repo, ['update-ref', ref, typed])
    try {
      const moving = gitContext(process.env, spec => {
        if (spec.argv.includes('log')) git(repo, ['update-ref', ref, base])
      })
      const snapshot = await loadGitGraph(moving, { path: repo, glob: ['glob-moving'] }, { signal })
      const labeled = snapshot.commits.filter(entry => entry.refs.some(label => label.name === 'glob-moving')).map(entry => entry.hash)
      expect(snapshot.commits.map(entry => entry.hash)).toEqual([typed, base])
      expect(labeled).toEqual([typed])
    } finally {
      git(repo, ['update-ref', '-d', ref])
    }
  })

  it('keeps glob-only reads inside the published model output contract', async () => {
    const snapshot = await loadGitGraph(ctx, { path: repo, glob: ['ram'] }, { signal })
    expect(snapshot.commits.map(entry => entry.hash)).toEqual([base])
    expect(Object.keys(snapshot).filter(field => !Object.hasOwn(GRAPH_OUTPUT_SCHEMA.properties, field))).toEqual([])
    expect(snapshot.branches.some(branch => Object.hasOwn(branch, 'globMatched'))).toBe(false)
  })

  it('retains the live branch labels of the original full-history mode', async () => {
    const created = join(workspace, 'full-history-ref-move')
    mkdirSync(created)
    git(created, ['init', '-q', '-b', 'main'])
    const parent = commit(created, 'base')
    git(created, ['switch', '-q', '-c', 'live-ref'])
    const tip = commit(created, 'later commit')
    git(created, ['switch', '-q', 'main'])
    const moving = gitContext(process.env, spec => {
      if (spec.argv.includes('log')) git(created, ['update-ref', 'refs/heads/live-ref', parent])
    })
    const snapshot = await loadGitGraph(moving, { path: created, all: true }, { signal })
    expect(snapshot.commits.some(entry=>entry.hash===tip)).toBe(false)
    const labeled = snapshot.commits.filter(entry=>entry.refs.some(ref=>ref.name==='live-ref'))
    expect(labeled.map(entry=>entry.hash)).toEqual([parent])
  })

  it('keeps full history with many refs and a linked detached HEAD', async () => {
    const hashes = git(history, ['rev-list', '--max-count=1100', 'main']).split(/\r?\n/u)
    expect(hashes).toHaveLength(1100)
    const updates = hashes.map((hash, index) => 'create refs/heads/fixture-many/'+index+' '+hash).join('\n')+'\n'
    git(history, ['update-ref', '--stdin'], updates)
    const linked = join(workspace, 'linked-detached')
    git(history, ['worktree', 'add', '-q', '--detach', linked, 'main'])
    const detached = commit(linked, 'visible detached linked worktree head')
    expect(git(history, ['rev-list', '--max-count=6', '--all']).split(/\r?\n/u)).toContain(detached)
    const graph = await loadGitGraph(ctx, { path: history, all: true, maxCommits: 6 }, { signal })
    expect(graph.commits.map(entry => entry.hash)).toContain(detached)
  })
})
