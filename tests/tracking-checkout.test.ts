import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterAll, describe, expect, it } from 'vitest'
import { checkoutRemoteTrackingBranch, GitTrackingCheckoutError } from '../src/git.ts'

const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-tracking-'))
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
  git(repo, ['config', 'user.name', 'Tracking Test'])
  git(repo, ['config', 'user.email', 'tracking@example.com'])
  git(repo, ['config', 'core.autocrlf', 'false'])
  git(repo, ['remote', 'add', 'origin', '../offline.git'])
  return repo
}

function commit(repo: string, message: string): string {
  git(repo, ['add', '.'])
  git(repo, ['commit', '-q', '-m', message])
  return git(repo, ['rev-parse', 'HEAD'])
}

function remoteFeature(repo: string): { base: string; feature: string; remote: string } {
  writeFileSync(join(repo, 'content.txt'), 'base\n')
  const base = commit(repo, 'base')
  git(repo, ['branch', 'feature'])
  git(repo, ['switch', '-q', '-c', 'remote-tip'])
  writeFileSync(join(repo, 'content.txt'), 'remote feature\n')
  const feature = commit(repo, 'feature')
  git(repo, ['update-ref', 'refs/remotes/origin/feature', feature])
  git(repo, ['switch', '-q', 'main'])
  git(repo, ['branch', '-q', '-D', 'remote-tip'])
  return { base, feature, remote: feature }
}

function ctx(beforeSpawn?: (spec: SubprocessSpawnSpec) => void): Context {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      beforeSpawn?.(spec)
      const child = spawn(spec.argv[0]!, spec.argv.slice(1), { cwd: spec.cwd, env: { ...process.env, ...spec.env }, stdio: ['ignore', 'pipe', 'pipe'] })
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
  return { subprocess } as unknown as Context
}

const real = ctx()
afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('remote-tracking checkout', () => {
  it('creates a new local branch with the confirmed upstream and preserves same-named work', async () => {
    const repo = initRepo('create')
    const { base, feature } = remoteFeature(repo)
    const originalFeature = git(repo, ['rev-parse', 'refs/heads/feature'])
    expect(originalFeature).toBe(base)

    const result = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'tracking-feature', expectedHash: feature, mode: 'create',
    }, signal)
    expect(result).toMatchObject({ branch: 'tracking-feature', head: feature, upstream: 'origin/feature', created: true, alreadyCurrent: false })
    expect(git(repo, ['branch', '--show-current'])).toBe('tracking-feature')
    expect(git(repo, ['rev-parse', '--abbrev-ref', '@{upstream}'])).toBe('origin/feature')
    expect(readFileSync(join(repo, 'content.txt'), 'utf8')).toBe('remote feature\n')
    expect(git(repo, ['rev-parse', 'refs/heads/feature'])).toBe(originalFeature)
  })

  it('explicitly selects an existing branch without changing its tip or upstream', async () => {
    const repo = initRepo('existing')
    const { base } = remoteFeature(repo)
    git(repo, ['update-ref', 'refs/remotes/origin/main', base])
    git(repo, ['config', 'branch.feature.remote', 'origin'])
    git(repo, ['config', 'branch.feature.merge', 'refs/heads/main'])
    const before = git(repo, ['rev-parse', 'refs/heads/feature'])
    const result = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'feature',
      expectedHash: git(repo, ['rev-parse', 'refs/remotes/origin/feature']), mode: 'existing',
    }, signal)
    expect(result).toMatchObject({ branch: 'feature', head: before, upstream: 'origin/main', created: false })
    expect(git(repo, ['rev-parse', 'refs/heads/feature'])).toBe(before)
    expect(git(repo, ['rev-parse', '--abbrev-ref', '@{upstream}'])).toBe('origin/main')
  })

  it('refuses a create over an unrelated same-named branch and never replaces its upstream', async () => {
    const repo = initRepo('collision')
    const { feature } = remoteFeature(repo)
    git(repo, ['config', 'branch.feature.remote', 'origin'])
    git(repo, ['config', 'branch.feature.merge', 'refs/heads/main'])
    const before = git(repo, ['rev-parse', 'refs/heads/feature'])
    const error = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'feature', expectedHash: feature, mode: 'create',
    }, signal).then(() => { throw new Error('expected a collision') }, (cause: unknown) => cause)
    expect(error).toBeInstanceOf(GitTrackingCheckoutError)
    expect((error as GitTrackingCheckoutError).category).toBe('local-exists')
    expect(git(repo, ['rev-parse', 'refs/heads/feature'])).toBe(before)
    expect(git(repo, ['config', '--get', 'branch.feature.remote'])).toBe('origin')
    expect(git(repo, ['config', '--get', 'branch.feature.merge'])).toBe('refs/heads/main')
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
  })

  it('rejects a moved or deleted remote ref before any local branch is created', async () => {
    const repo = initRepo('moved')
    const { base, feature } = remoteFeature(repo)
    const moved = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'moved', expectedHash: base, mode: 'create',
    }, signal).then(() => { throw new Error('expected moved ref rejection') }, (cause: unknown) => cause)
    expect(moved).toBeInstanceOf(GitTrackingCheckoutError)
    expect((moved as GitTrackingCheckoutError).category).toBe('remote-moved')
    expect(git(repo, ['branch', '--list', 'moved'])).toBe('')

    git(repo, ['update-ref', '-d', 'refs/remotes/origin/feature'])
    const gone = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'gone', expectedHash: feature, mode: 'create',
    }, signal).then(() => { throw new Error('expected deleted ref rejection') }, (cause: unknown) => cause)
    expect(gone).toBeInstanceOf(GitTrackingCheckoutError)
    expect((gone as GitTrackingCheckoutError).category).toBe('remote-moved')
    expect(git(repo, ['branch', '--list', 'gone'])).toBe('')
  })

  it('recovers an interrupted create without creating a second branch', async () => {
    const repo = initRepo('recover')
    const { feature } = remoteFeature(repo)
    git(repo, ['branch', '--track', 'tracking-feature', 'refs/remotes/origin/feature'])
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
    const result = await checkoutRemoteTrackingBranch(real, repo, {
      ref: 'refs/remotes/origin/feature', localBranch: 'tracking-feature', expectedHash: feature, mode: 'create',
    }, signal)
    expect(result).toMatchObject({ branch: 'tracking-feature', head: feature, upstream: 'origin/feature', created: false })
    expect(git(repo, ['branch', '--list', 'tracking-feature']).split(/\r?\n/u)).toHaveLength(1)
  })

  it('never switches to an unseen commit when the tracking ref moves immediately before switch', async () => {
    const repo = initRepo('late-move')
    const { base, feature } = remoteFeature(repo)
    const ref = 'refs/remotes/origin/feature'
    const racing = ctx(spec => {
      if (spec.argv.includes('switch')) git(repo, ['update-ref', ref, base])
    })
    await expect(checkoutRemoteTrackingBranch(racing, repo, {
      ref, localBranch: 'pinned', expectedHash: feature, mode: 'create',
    }, signal)).rejects.toMatchObject({ category: 'remote-moved', message: expect.stringContaining('部分成功') })
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(feature)
    expect(git(repo, ['branch', '--show-current'])).toBe('pinned')
    expect(readFileSync(join(repo, 'content.txt'), 'utf8')).toBe('remote feature\n')
    expect(git(repo, ['for-each-ref', '--format=%(upstream)', 'refs/heads/pinned'])).toBe('')
  })
})
