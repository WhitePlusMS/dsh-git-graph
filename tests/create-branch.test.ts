import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterAll, describe, expect, it } from 'vitest'
import { createBranch, GitCreateBranchError } from '../src/git.ts'

const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-create-branch-'))
const signal = new AbortController().signal

function git(cwd: string, args: string[]): string {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout.trim()
}

function initRepo(name: string): string {
  const repo = join(workspace, name)
  mkdirSync(repo)
  git(repo, ['init', '-q', '-b', 'main'])
  git(repo, ['config', 'user.name', 'Create Branch Test'])
  git(repo, ['config', 'user.email', 'create-branch@example.com'])
  git(repo, ['config', 'core.autocrlf', 'false'])
  return repo
}

function commitFile(repo: string, path: string, content: string, message: string): string {
  writeFileSync(join(repo, path), content)
  git(repo, ['add', '--', path])
  git(repo, ['commit', '-q', '-m', message])
  return git(repo, ['rev-parse', 'HEAD'])
}

interface Spawned {
  readonly ctx: Context
  readonly calls: string[][]
}

function realSubprocess(beforeSpawn?: (spec: SubprocessSpawnSpec) => void, calls: string[][] = []): Spawned {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      calls.push([...spec.argv])
      beforeSpawn?.(spec)
      const env = { ...process.env, ...spec.env }
      for (const [name, value] of Object.entries(spec.env ?? {})) {
        if (value === undefined) delete env[name]
      }
      const child = spawn(spec.argv[0]!, spec.argv.slice(1), { cwd: spec.cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
      let out = ''
      let err = ''
      if (spec.stdio.stdout !== 'pipe') child.stdout.setEncoding('utf8').on('data', (chunk: string) => { out += chunk })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => { err += chunk })
      const abort = () => child.kill()
      spec.signal?.addEventListener('abort', abort, { once: true })
      const done = new Promise<{ exitCode: number | null; signal: NodeJS.Signals | null }>((resolveDone, reject) => {
        child.once('error', reject)
        child.once('close', (exitCode, processSignal) => {
          spec.signal?.removeEventListener('abort', abort)
          resolveDone({ exitCode, signal: processSignal })
        })
      })
      return {
        done,
        stdout: child.stdout,
        terminate: abort,
        collected: {
          stdout: { readFrom: () => ({ text: out, lossy: false }) },
          stderr: { readFrom: () => ({ text: err, lossy: false }) },
        },
      }
    },
  }
  return { ctx: { subprocess } as unknown as Context, calls }
}

afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('create local branch at a commit', () => {
  it('creates only the ref and leaves HEAD, index and files untouched', async () => {
    const repo = initRepo('only')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['branch', 'from-base', base])
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    writeFileSync(join(repo, 'untracked.txt'), 'local\n')
    const index = readFileSync(join(repo, '.git', 'index'))
    const headRef = readFileSync(join(repo, '.git', 'HEAD'), 'utf8')
    const gitProcess = realSubprocess()

    const result = await createBranch(gitProcess.ctx, repo, {
      commitHash: base, branchName: 'release/from-base', checkout: false,
    }, signal)

    expect(result).toEqual({
      ref: 'refs/heads/release/from-base', branch: 'release/from-base', commitHash: base,
      head, checkout: false, checkedOut: false,
    })
    expect(git(repo, ['rev-parse', 'refs/heads/release/from-base'])).toBe(base)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
    expect(readFileSync(join(repo, '.git', 'HEAD'), 'utf8')).toBe(headRef)
    expect(readFileSync(join(repo, '.git', 'index')).equals(index)).toBe(true)
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('main\n')
    expect(readFileSync(join(repo, 'untracked.txt'), 'utf8')).toBe('local\n')
    expect(git(repo, ['status', '--porcelain'])).toBe('?? untracked.txt')

    const branchCall = gitProcess.calls.find(argv => argv.includes('branch') && argv.includes('--no-track'))
    expect(branchCall).toBeDefined()
    expect(branchCall).toEqual(expect.arrayContaining([
      `--git-dir=${resolve(repo, '.git')}`, `--work-tree=${repo}`,
    ]))
    expect(branchCall?.slice(-5)).toEqual(['branch', '--no-track', '--', 'release/from-base', base])
    expect(gitProcess.calls.some(argv => argv.includes('switch'))).toBe(false)
  })

  it('creates and checks out with one non-force switch and no upstream', async () => {
    const repo = initRepo('checkout')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['branch', 'older'])
    commitFile(repo, 'file.txt', 'main\n', 'main')
    const gitProcess = realSubprocess()

    const result = await createBranch(gitProcess.ctx, repo, {
      commitHash: base, branchName: 'checked-out', checkout: true,
    }, signal)

    expect(result).toEqual({
      ref: 'refs/heads/checked-out', branch: 'checked-out', commitHash: base,
      head: base, checkout: true, checkedOut: true,
    })
    expect(git(repo, ['branch', '--show-current'])).toBe('checked-out')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(base)
    expect(git(repo, ['for-each-ref', '--format=%(upstream)', 'refs/heads/checked-out'])).toBe('')
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('base\n')
    const switchCall = gitProcess.calls.find(argv => argv.includes('switch'))
    expect(switchCall?.slice(-8)).toEqual([
      'switch', '--no-guess', '--no-recurse-submodules', '--no-overwrite-ignore', '--no-track',
      '-c', 'checked-out', base,
    ])
  })

  it('rejects invalid, missing and non-commit objects without creating a branch', async () => {
    const repo = initRepo('objects')
    const head = commitFile(repo, 'file.txt', 'base\n', 'base')
    const tree = git(repo, ['rev-parse', 'HEAD^{tree}'])
    const gitProcess = realSubprocess()

    for (const request of [
      { commitHash: 'abc', branchName: 'invalid-hash', checkout: false },
      { commitHash: 'f'.repeat(40), branchName: 'missing-hash', checkout: false },
      { commitHash: tree, branchName: 'tree-hash', checkout: false },
      { commitHash: head, branchName: '-bad', checkout: false },
    ]) {
      const start = gitProcess.calls.length
      const error = await createBranch(gitProcess.ctx, repo, request, signal)
        .then(() => { throw new Error('expected createBranch to fail') }, (cause: unknown) => cause)
      expect(error).toBeInstanceOf(GitCreateBranchError)
      expect((error as GitCreateBranchError).category).toBe(request.branchName === 'missing-hash'
        ? 'missing-commit' : 'invalid-target')
      if (request.commitHash !== 'f'.repeat(40)) {
        expect(gitProcess.calls.slice(start).some(argv => argv.includes('branch') && argv.includes('--no-track'))).toBe(false)
      }
    }
    expect(git(repo, ['branch', '--list', 'invalid-hash'])).toBe('')
    expect(git(repo, ['branch', '--list', 'missing-hash'])).toBe('')
    expect(git(repo, ['branch', '--list', 'tree-hash'])).toBe('')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
  })

  it('never replaces a same-named branch created before the confirmation', async () => {
    const repo = initRepo('existing')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    git(repo, ['branch', 'existing', base])
    const gitProcess = realSubprocess()

    const error = await createBranch(gitProcess.ctx, repo, {
      commitHash: head, branchName: 'existing', checkout: true,
    }, signal).then(() => { throw new Error('expected collision') }, (cause: unknown) => cause)
    expect(error).toBeInstanceOf(GitCreateBranchError)
    expect((error as GitCreateBranchError).category).toBe('branch-exists')
    expect((error as Error).message).toContain('请换一个名称')
    expect(git(repo, ['rev-parse', 'refs/heads/existing'])).toBe(base)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
    expect(gitProcess.calls.some(argv => argv.includes('switch'))).toBe(false)
  })

  it('keeps a racing ref tip intact when Git rejects the create', async () => {
    const repo = initRepo('race')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    git(repo, ['branch', 'racing-base', base])
    const gitProcess = realSubprocess(spec => {
      if (spec.argv.includes('branch') && spec.argv.includes('--no-track') && spec.argv.includes('--')) {
        git(repo, ['branch', 'racing', 'racing-base'])
      }
    })

    const error = await createBranch(gitProcess.ctx, repo, {
      commitHash: head, branchName: 'racing', checkout: false,
    }, signal).then(() => { throw new Error('expected collision') }, (cause: unknown) => cause)
    expect(error).toBeInstanceOf(GitCreateBranchError)
    expect((error as GitCreateBranchError).category).toBe('branch-exists')
    expect(git(repo, ['rev-parse', 'refs/heads/racing'])).toBe(base)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
  })

  it('preserves a dirty conflict and leaves no branch behind', async () => {
    const repo = initRepo('conflict')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['branch', 'older'])
    commitFile(repo, 'file.txt', 'main\n', 'main')
    writeFileSync(join(repo, 'file.txt'), 'dirty local\n')

    const error = await createBranch(realSubprocess().ctx, repo, {
      commitHash: base, branchName: 'would-conflict', checkout: true,
    }, signal).then(() => { throw new Error('expected conflict') }, (cause: unknown) => cause)
    expect(error).toBeInstanceOf(GitCreateBranchError)
    expect((error as GitCreateBranchError).category).toBe('conflict')
    expect(git(repo, ['branch', '--list', 'would-conflict'])).toBe('')
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('dirty local\n')
    expect(git(repo, ['status', '--porcelain'])).toBe('M file.txt')
  })
})
