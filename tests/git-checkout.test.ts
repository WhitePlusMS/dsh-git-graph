import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'
import { afterAll, describe, expect, it } from 'vitest'
import { checkoutLocalBranch, GitCheckoutError, GitGraphError, loadGitGraph } from '../src/git.ts'
import { GitGraphRemoteService } from '../src/remote-service.ts'

const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-checkout-'))
const signal = new AbortController().signal

function git(cwd: string, args: string[], input?: string): string {
  const result = spawnSync('git', args, { cwd, input, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout.trim()
}

function initRepo(name: string): string {
  const repo = join(workspace, name)
  mkdirSync(repo)
  git(repo, ['init', '-q', '-b', 'main'])
  git(repo, ['config', 'user.name', 'Checkout Test'])
  git(repo, ['config', 'user.email', 'checkout@example.com'])
  return repo
}

function commitFile(repo: string, path: string, content: string, message: string): string {
  writeFileSync(join(repo, path), content)
  git(repo, ['add', '--', path])
  git(repo, ['commit', '-q', '-m', message])
  return git(repo, ['rev-parse', 'HEAD'])
}

function currentBranch(repo: string): string {
  return git(repo, ['symbolic-ref', '--short', 'HEAD'])
}

interface Spawned {
  readonly ctx: Context
  readonly calls: string[][]
}

function realSubprocess(calls: string[][] = [], parentEnv: NodeJS.ProcessEnv = process.env): Spawned {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      calls.push([...spec.argv])
      const env = { ...parentEnv, ...spec.env }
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

function serviceWith(subprocess: unknown): GitGraphRemoteService {
  const ctx = new Context()
  ;(ctx as unknown as { subprocess: unknown }).subprocess = subprocess
  return new GitGraphRemoteService(ctx as never)
}

const agent = (cwd: string) => ({ session: { header: { cwd } } }) as never

afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('real local branch checkout', () => {
  it('switches with a compatible tracked change preserved and never reruns switch for the current branch', async () => {
    const repo = initRepo('normal')
    commitFile(repo, 'local.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'compatible'])
    const targetHead = commitFile(repo, 'compatible.txt', 'branch\n', 'compatible work')
    git(repo, ['switch', '-q', 'main'])
    writeFileSync(join(repo, 'local.txt'), 'local edit\n')

    const gitProcess = realSubprocess()
    const result = await checkoutLocalBranch(gitProcess.ctx, repo, { ref: 'refs/heads/compatible' }, signal)
    expect(result).toEqual({ ref: 'refs/heads/compatible', branch: 'compatible', head: targetHead, alreadyCurrent: false })
    expect(currentBranch(repo)).toBe('compatible')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(targetHead)
    expect(readFileSync(join(repo, 'local.txt'), 'utf8')).toBe('local edit\n')
    expect(git(repo, ['status', '--porcelain'])).toBe('M local.txt')
    const switchCalls = gitProcess.calls.filter(argv => argv.includes('switch'))
    expect(switchCalls).toHaveLength(1)
    expect(switchCalls[0]).toEqual(expect.arrayContaining([`--git-dir=${resolve(repo, '.git')}`, `--work-tree=${repo}`]))
    expect(switchCalls[0]?.slice(-6)).toEqual(['switch', '--no-guess', '--no-recurse-submodules', '--no-overwrite-ignore', '--', 'compatible'])

    gitProcess.calls.length = 0
    const again = await checkoutLocalBranch(gitProcess.ctx, repo, { ref: 'refs/heads/compatible' }, signal)
    expect(again).toMatchObject({ alreadyCurrent: true, head: targetHead })
    expect(gitProcess.calls.some(argv => argv.includes('switch'))).toBe(false)
  })

  it('scrubs ambient Git repository variables for graph reads and checkout', async () => {
    const repo = initRepo('ambient')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'feature'])
    commitFile(repo, 'feature.txt', 'feature\n', 'feature')
    git(repo, ['switch', '-q', 'main'])

    const other = initRepo('ambient-other')
    git(other, ['switch', '-q', '-c', 'redirected'])
    commitFile(other, 'other.txt', 'other\n', 'redirected')

    const parentEnv: NodeJS.ProcessEnv = {
      ...process.env,
      GIT_DIR: resolve(other, '.git'),
      GIT_WORK_TREE: other,
      GIT_INDEX_FILE: resolve(other, '.git', 'index'),
      GIT_COMMON_DIR: resolve(other, '.git'),
    }
    const gitProcess = realSubprocess([], parentEnv)
    const graph = await loadGitGraph(gitProcess.ctx, { path: repo, maxCommits: 10 }, { signal })
    expect(graph.path.toLowerCase()).toBe(realpathSync(repo).toLowerCase())
    expect(graph.branch).toBe('main')

    const result = await checkoutLocalBranch(gitProcess.ctx, repo, { ref: 'refs/heads/feature' }, signal)
    expect(result.branch).toBe('feature')
    expect(currentBranch(repo)).toBe('feature')
    expect(currentBranch(other)).toBe('redirected')
  })

  it('surfaces a tracked conflict while preserving the current branch and file', async () => {
    const repo = initRepo('conflict')
    commitFile(repo, 'tracked.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'conflict'])
    commitFile(repo, 'tracked.txt', 'branch\n', 'branch version')
    git(repo, ['switch', '-q', 'main'])
    writeFileSync(join(repo, 'tracked.txt'), 'local version\n')

    const error = await checkoutLocalBranch(realSubprocess().ctx, repo, { ref: 'refs/heads/conflict' }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(GitCheckoutError)
    expect((error as GitCheckoutError).category).toBe('conflict')
    expect((error as Error).message).toMatch(/overwritten|commit your changes/iu)
    expect(currentBranch(repo)).toBe('main')
    expect(readFileSync(join(repo, 'tracked.txt'), 'utf8')).toBe('local version\n')
  })

  it('surfaces an untracked overwrite refusal without touching the file', async () => {
    const repo = initRepo('untracked')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'incoming'])
    commitFile(repo, 'new.txt', 'branch content\n', 'add tracked file')
    git(repo, ['switch', '-q', 'main'])
    writeFileSync(join(repo, 'new.txt'), 'untracked local\n')

    const error = await checkoutLocalBranch(realSubprocess().ctx, repo, { ref: 'refs/heads/incoming' }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(GitCheckoutError)
    expect((error as GitCheckoutError).category).toBe('conflict')
    expect((error as Error).message).toMatch(/untracked working tree files|overwritten/iu)
    expect(currentBranch(repo)).toBe('main')
    expect(readFileSync(join(repo, 'new.txt'), 'utf8')).toBe('untracked local\n')
  })

  it('refuses to overwrite a local file protected by info/exclude', async () => {
    const repo = initRepo('ignored')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'ignored-incoming'])
    commitFile(repo, 'ignored.txt', 'branch content\n', 'track ignored file')
    git(repo, ['switch', '-q', 'main'])
    writeFileSync(join(repo, '.git', 'info', 'exclude'), 'ignored.txt\n')
    writeFileSync(join(repo, 'ignored.txt'), 'ignored local\n')

    const error = await checkoutLocalBranch(realSubprocess().ctx, repo, { ref: 'refs/heads/ignored-incoming' }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(GitCheckoutError)
    expect((error as GitCheckoutError).category).toBe('conflict')
    expect((error as Error).message).toMatch(/untracked working tree files|overwritten|ignored/iu)
    expect(currentBranch(repo)).toBe('main')
    expect(readFileSync(join(repo, 'ignored.txt'), 'utf8')).toBe('ignored local\n')
  })

  it('rejects a branch occupied by another worktree before switch', async () => {
    const repo = initRepo('occupied')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['branch', 'occupied'])
    const worktree = join(workspace, 'occupied-worktree')
    git(repo, ['worktree', 'add', '-q', worktree, 'occupied'])
    const gitProcess = realSubprocess()

    const error = await checkoutLocalBranch(gitProcess.ctx, repo, { ref: 'refs/heads/occupied' }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(GitCheckoutError)
    expect((error as GitCheckoutError).category).toBe('worktree-occupied')
    expect(currentBranch(repo)).toBe('main')
    expect(gitProcess.calls.some(argv => argv.includes('switch'))).toBe(false)
    git(repo, ['worktree', 'remove', '--force', worktree])
  })

  it('distinguishes a vanished local target from a remote ref', async () => {
    const repo = initRepo('targets')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['branch', 'doomed'])
    git(repo, ['branch', '-D', 'doomed'])

    for (const ref of ['refs/heads/doomed', 'refs/remotes/origin/main']) {
      const error = await checkoutLocalBranch(realSubprocess().ctx, repo, { ref }, signal).then(
        () => { throw new Error('expected checkout to fail') },
        (cause: unknown) => cause,
      )
      expect(error).toBeInstanceOf(GitCheckoutError)
      expect((error as GitCheckoutError).category).toBe('invalid-target')
    }
  })

  it('rejects option-like and symbolic local refs before running switch', async () => {
    const repo = initRepo('special-targets')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['branch', 'feature'])
    git(repo, ['update-ref', 'refs/heads/-', 'HEAD'])
    git(repo, ['symbolic-ref', 'refs/heads/local-alias', 'refs/heads/feature'])
    const headBefore = git(repo, ['rev-parse', 'HEAD'])
    const gitProcess = realSubprocess()

    for (const ref of ['refs/heads/-', 'refs/heads/local-alias']) {
      const start = gitProcess.calls.length
      const error = await checkoutLocalBranch(gitProcess.ctx, repo, { ref }, signal).then(
        () => { throw new Error('expected checkout to fail') },
        (cause: unknown) => cause,
      )
      expect(error).toBeInstanceOf(GitCheckoutError)
      expect((error as GitCheckoutError).category).toBe('invalid-target')
      expect(gitProcess.calls.slice(start).some(argv => argv.includes('switch'))).toBe(false)
    }
    expect(currentBranch(repo)).toBe('main')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(headBefore)
  })

  it('fails closed when a checkout root loses its Git directory instead of walking to the superproject', async () => {
    const repo = initRepo('deinitialized-root')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['branch', 'feature'])
    const ghost = join(repo, 'deinitialized-submodule')
    mkdirSync(ghost)
    const gitProcess = realSubprocess()

    const error = await checkoutLocalBranch(gitProcess.ctx, ghost, { ref: 'refs/heads/feature' }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(error).toBeInstanceOf(GitGraphError)
    expect(currentBranch(repo)).toBe('main')
    expect(gitProcess.calls[0]).toEqual(expect.arrayContaining([
      `--git-dir=${resolve(ghost, '.git')}`,
      `--work-tree=${ghost}`,
    ]))
  })

  it('checks out valid names with uppercase Head, a right bracket and uppercase LOCK', async () => {
    const repo = initRepo('valid-names')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    const names = ['Head', 'name]', 'feature.LOCK']
    for (const name of names) git(repo, ['branch', name])
    for (const name of names) {
      const result = await checkoutLocalBranch(realSubprocess().ctx, repo, { ref: `refs/heads/${name}` }, signal)
      expect(result.branch).toBe(name)
      // Git may disambiguate Head as heads/Head when asked for a short name.
      expect(git(repo, ['symbolic-ref', 'HEAD'])).toBe(`refs/heads/${name}`)
    }
  })
})

describe('session-scoped checkout packaging', () => {
  it('uses the selected direct submodule without checking out the same-named branch in the superproject', async () => {
    const subSource = initRepo('sub-source')
    commitFile(subSource, 'sub.txt', 'base\n', 'sub base')
    git(subSource, ['switch', '-q', '-c', 'feature'])
    const subFeature = commitFile(subSource, 'sub.txt', 'feature\n', 'sub feature')
    git(subSource, ['switch', '-q', 'main'])

    const repo = initRepo('super')
    commitFile(repo, 'main.txt', 'base\n', 'super base')
    git(repo, ['-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', subSource, 'sub'])
    git(repo, ['commit', '-q', '-m', 'add submodule'])
    git(repo, ['branch', 'feature'])
    const submodule = join(repo, 'sub')
    // The submodule clone only has refs/remotes/origin/feature from its source.
    // Create the local branch that the checkout action is allowed to target.
    git(submodule, ['branch', 'feature', 'refs/remotes/origin/feature'])
    expect(git(submodule, ['rev-parse', 'refs/heads/feature'])).toBe(subFeature)

    const service = serviceWith(realSubprocess().ctx.subprocess)
    const result = await service.checkout(agent(repo), { repository: 'sub:sub', input: { ref: 'refs/heads/feature' } }, signal)
    expect(result).toEqual({ ref: 'refs/heads/feature', branch: 'feature', head: subFeature, alreadyCurrent: false })
    expect(currentBranch(submodule)).toBe('feature')
    expect(currentBranch(repo)).toBe('main')

    await service.checkout(agent(repo), { repository: null, input: { ref: 'refs/heads/feature' } }, signal)
    expect(currentBranch(repo)).toBe('feature')
    expect(currentBranch(submodule)).toBe('feature')
    expect(git(submodule, ['rev-parse', 'HEAD'])).toBe(subFeature)
  })

  it('maps conflict and missing workspace failures without a process.cwd fallback', async () => {
    const repo = initRepo('service-errors')
    commitFile(repo, 'tracked.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'conflict'])
    commitFile(repo, 'tracked.txt', 'branch\n', 'branch')
    git(repo, ['switch', '-q', 'main'])
    writeFileSync(join(repo, 'tracked.txt'), 'local\n')

    const service = serviceWith(realSubprocess().ctx.subprocess)
    const conflict = await service.checkout(agent(repo), { repository: null, input: { ref: 'refs/heads/conflict' } }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(remoteErrorOf(conflict)?.code).toBe('gitGraph/checkout-conflict')
    expect(currentBranch(repo)).toBe('main')

    const missing = await service.checkout({ session: { header: {} } } as never, { repository: null, input: { ref: 'refs/heads/conflict' } }, signal).then(
      () => { throw new Error('expected checkout to fail') },
      (cause: unknown) => cause,
    )
    expect(remoteErrorOf(missing)?.code).toBe('gitGraph/workspace-unavailable')
  })

  it('shares an identical in-flight request while rejecting a different branch in the same worktree', async () => {
    const repo = initRepo('guard')
    commitFile(repo, 'base.txt', 'base\n', 'base')
    git(repo, ['switch', '-q', '-c', 'feature'])
    commitFile(repo, 'feature.txt', 'feature\n', 'feature')
    git(repo, ['switch', '-q', 'main'])
    git(repo, ['switch', '-q', '-c', 'other'])
    commitFile(repo, 'other.txt', 'other\n', 'other')
    git(repo, ['switch', '-q', 'main'])

    const calls: string[][] = []
    let releaseGate!: () => void
    const gate = new Promise<void>(resolve => { releaseGate = resolve })
    let switchStarted!: () => void
    const started = new Promise<void>(resolve => { switchStarted = resolve })
    const base = realSubprocess(calls)
    const subprocess = {
      spawn(spec: SubprocessSpawnSpec) {
        const handle = (base.ctx.subprocess as { spawn(spec: SubprocessSpawnSpec): {
          done: Promise<{ exitCode: number | null; signal: NodeJS.Signals | null }>
          stdout: NodeJS.ReadableStream
          terminate: () => void
          collected: unknown
        } }).spawn(spec)
        if (!spec.argv.includes('switch')) return handle
        const done = handle.done.then(async outcome => { switchStarted(); await gate; return outcome })
        return { ...handle, done }
      },
    }
    const service = serviceWith(subprocess)

    const first = service.checkout(agent(repo), { repository: null, input: { ref: 'refs/heads/feature' } }, signal)
    await started
    const duplicate = service.checkout(agent(repo), { repository: null, input: { ref: 'refs/heads/feature' } }, signal)
    const busy = await service.checkout(agent(repo), { repository: null, input: { ref: 'refs/heads/other' } }, signal).then(
      () => { throw new Error('expected a busy rejection') },
      (cause: unknown) => cause,
    )
    expect(remoteErrorOf(busy)?.code).toBe('gitGraph/checkout-busy')
    expect(calls.filter(argv => argv.includes('switch'))).toHaveLength(1)
    releaseGate()
    await expect(Promise.all([first, duplicate])).resolves.toHaveLength(2)
    expect(currentBranch(repo)).toBe('feature')
  })
})
