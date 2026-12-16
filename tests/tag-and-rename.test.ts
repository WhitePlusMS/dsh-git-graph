import { createServer } from 'node:http'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'
import * as gitOperations from '../src/git.ts'
import { GitGraphRemoteService } from '../src/remote-service.ts'
import { runRemoteOperation, addTag, archiveTag, checkoutCommit, deleteTag, GitAddTagError, GitOutputLimitError, GitPushTagError, GitRenameBranchError, loadTagConfig, pushTag, renameBranch } from '../src/git.ts'

const workspace = mkdtempSync(join(tmpdir(), 'dsh-graph-tag-rename-'))
const signal = new AbortController().signal

describe('Tag write coordination', () => {
  const create = { tagName: 'release', commitHash: 'c'.repeat(40), annotated: false }
  const replace = { ...create, force: true, expectedObjectHash: 'a'.repeat(40) }
  it.each([
    ['identical creation', create, create, true],
    ['equivalent replacement', replace, { ...replace, expectedObjectHash: 'A'.repeat(40) }, true],
    ['create then replace', create, replace, false],
    ['replace then create', replace, create, false],
    ['different confirmations', replace, { ...replace, expectedObjectHash: 'b'.repeat(40) }, false],
  ] as const)('%s', async (_label, first, second, canJoin) => {
    const host = new GitGraphRemoteService(new Context() as never)
    const agent = { session: { header: { cwd: workspace } } } as never
    const result = { ref: 'refs/tags/release', name: 'release', objectHash: create.commitHash,
      targetHash: create.commitHash, annotated: false }
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    const root = vi.spyOn(gitOperations, 'resolveCheckoutRoot').mockResolvedValue(workspace)
    const resolveRepo = vi.spyOn(gitOperations, 'resolveRepository').mockResolvedValue(workspace)
    const common = vi.spyOn(gitOperations, 'resolveGitCommonDirectory').mockResolvedValue(workspace)
    const write = vi.spyOn(gitOperations, 'addTag').mockImplementation(async () => { await gate; return result })
    try {
      const pending = Promise.allSettled([first, second].map(input =>
        host.addTag(agent, { repository: null, input }, signal)))
      // Both simulated resolutions finish before the held writer can return.
      await new Promise<void>(done => setImmediate(done))
      release()
      const [owner, follower] = await pending
      expect(write).toHaveBeenCalledTimes(1)
      expect(owner).toEqual({ status: 'fulfilled', value: result })
      if (canJoin) expect(follower).toEqual(owner)
      else expect(follower?.status === 'rejected' && remoteErrorOf(follower.reason)?.code).toBe('gitGraph/checkout-busy')
    } finally {
      release()
      write.mockRestore()
      resolveRepo.mockRestore()
      common.mockRestore()
      root.mockRestore()
    }
  })

  it('keeps a joined write alive after its first caller cancels and excludes a linked worktree', async () => {
    const host = new GitGraphRemoteService(new Context() as never)
    const agent = (cwd: string) => ({ session: { header: { cwd } } }) as never
    const root = vi.spyOn(gitOperations, 'resolveCheckoutRoot').mockImplementation(async (_ctx, cwd) => cwd)
    const resolveRepo = vi.spyOn(gitOperations, 'resolveRepository').mockImplementation(async (_ctx, cwd) => cwd)
    const common = vi.spyOn(gitOperations, 'resolveGitCommonDirectory').mockResolvedValue(workspace)
    let finish!: () => void
    const gate = new Promise<void>(resolve => { finish = resolve })
    const result = { ref: 'refs/tags/release', name: 'release', objectHash: create.commitHash,
      targetHash: create.commitHash, annotated: false }
    const write = vi.spyOn(gitOperations, 'addTag').mockImplementation(async (_ctx, _root, _input, operation) => {
      await gate
      operation.throwIfAborted()
      return result
    })
    const owner = new AbortController()
    const follower = new AbortController()
    const request = { repository: null, input: create }
    try {
      const first = rejected(host.addTag(agent(workspace), request, owner.signal))
      const second = host.addTag(agent(workspace), request, signal)
      const third = rejected(host.addTag(agent(workspace), request, follower.signal))
      await new Promise<void>(done => setImmediate(done))
      const busy = await rejected(host.addTag(agent(join(workspace, 'other-worktree')), request, signal))
      expect(remoteErrorOf(busy)?.code).toBe('gitGraph/checkout-busy')
      owner.abort()
      follower.abort()
      expect(await first).toMatchObject({ name: 'AbortError' })
      expect(await third).toMatchObject({ name: 'AbortError' })
      finish()
      await expect(second).resolves.toEqual(result)
      expect(write).toHaveBeenCalledTimes(1)
    } finally {
      finish()
      write.mockRestore()
      common.mockRestore()
      resolveRepo.mockRestore()
      root.mockRestore()
    }
  })
})

function gitRaw(cwd: string, args: string[]): string {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout
}

function git(cwd: string, args: string[]): string {
  return gitRaw(cwd, args).trimEnd()
}

function initRepo(name: string): string {
  const repo = join(workspace, name)
  mkdirSync(repo)
  git(repo, ['init', '-q', '-b', 'main'])
  git(repo, ['config', 'user.name', 'Tag Rename Test'])
  git(repo, ['config', 'user.email', 'tag-rename@example.com'])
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

async function rejected<T>(promise: Promise<T>): Promise<unknown> {
  return promise.then(() => { throw new Error('expected rejection') }, (cause: unknown) => cause)
}

describe('remote configuration and fetch defaults', () => {
  it('refuses a fetch destination checked out after the preflight check', async () => {
    const repo = initRepo('fetch-occupancy'), remote = initRepo('fetch-occupancy-upstream')
    const base = commitFile(remote, 'file', 'old', 'old')
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['fetch', 'origin'])
    git(repo, ['checkout', '-B', 'main', 'origin/main'])
    git(repo, ['switch', '-c', 'other'])
    const linked = join(workspace, 'fetch-occupancy-linked')
    git(repo, ['worktree', 'add', '--detach', linked, base])
    commitFile(remote, 'file', 'new', 'new')
    const { ctx } = realSubprocess(spec => {
      if (spec.argv.includes('push') && spec.argv.some(arg => arg.startsWith('--receive-pack='))) {
        git(linked, ['switch', 'main'])
      }
    })
    await expect(runRemoteOperation(ctx, repo,
      { action: 'fetchBranch', name: 'origin', branch: 'main', expectedLocalHash: base, force: false }, signal))
      .rejects.toThrow(/checked out/u)
    expect(git(linked, ['rev-parse', 'HEAD'])).toBe(base)
    expect(git(linked, ['show', ':file'])).toBe('old')
    expect(git(repo, ['for-each-ref', 'refs/dsh-git-graph/fetch'])).toBe('')
  })

  it('uses the confirmed commit even if a source branch moves at merge launch', async () => {
    const repo = initRepo('merge-pin')
    const base = commitFile(repo, 'file', 'base', 'base')
    const confirmed = commitFile(repo, 'file', 'confirmed', 'confirmed')
    const later = commitFile(repo, 'file', 'later', 'later')
    git(repo, ['reset', '--hard', base])
    git(repo, ['branch', 'topic', confirmed])
    const { ctx } = realSubprocess(spec => {
      if (spec.argv.includes('merge')) git(repo, ['update-ref', 'refs/heads/topic', later, confirmed])
    })
    await expect(runRemoteOperation(ctx, repo, { action: 'merge', source: 'refs/heads/topic', sourceHash: confirmed,
      currentBranch: 'main', expectedHead: base, createNewCommit: false, squash: false, noCommit: false }, signal))
      .resolves.toMatchObject({ mergeResult: 'merged' })
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(confirmed)
    expect(git(repo, ['rev-parse', 'topic'])).toBe(later)
  })

  it('refuses a renumbered Stash and can drop an exact older entry or a packed last entry', async () => {
    const repo = initRepo('stash-confirmed')
    commitFile(repo, 'file', 'base', 'base')
    const stash = (value: string) => {
      writeFileSync(join(repo, 'file'), value)
      git(repo, ['stash', 'push', '-m', value])
      return git(repo, ['rev-parse', 'refs/stash'])
    }
    const selectorAt = (index: number) => git(repo, ['reflog', 'show', '--format=%gD', 'refs/stash']).split(/\r?\n/u)[index]!
    const first = stash('first')
    let second: string | undefined
    const { ctx } = realSubprocess(spec => {
      if (spec.argv.includes('--git-common-dir') && second === undefined) second = stash('second')
    })
    await expect(runRemoteOperation(ctx, repo, { action: 'dropStash', selector: selectorAt(0), hash: first }, signal))
      .rejects.toThrow(/Stash 栈已变化/u)
    expect(git(repo, ['stash', 'list', '--format=%H']).split(/\r?\n/u)).toEqual([second, first])
    await runRemoteOperation(ctx, repo, { action: 'dropStash', selector: selectorAt(1), hash: first }, signal)
    expect(git(repo, ['stash', 'list', '--format=%H'])).toBe(second)
    git(repo, ['pack-refs', '--all'])
    await runRemoteOperation(ctx, repo, { action: 'dropStash', selector: selectorAt(0), hash: second! }, signal)
    expect(git(repo, ['stash', 'list'])).toBe('')
    expect(git(repo, ['for-each-ref', 'refs/stash'])).toBe('')
  })

  it('pushes only the confirmed branch object and leaves unrelated tags local', async () => {
    const repo = initRepo('branch-pin')
    const confirmed = commitFile(repo, 'file', 'confirmed', 'confirmed')
    const later = commitFile(repo, 'file', 'later', 'later')
    git(repo, ['branch', 'topic', confirmed])
    git(repo, ['tag', '-a', 'also-reachable', '-m', 'not selected', confirmed])
    git(repo, ['config', 'push.followTags', 'true'])
    const remote = join(workspace, 'branch-pin.git')
    git(workspace, ['init', '--bare', remote])
    git(repo, ['remote', 'add', 'origin', remote])
    const { ctx } = realSubprocess(spec => {
      if (spec.argv.includes('push')) git(repo, ['update-ref', 'refs/heads/topic', later, confirmed])
    })
    await runRemoteOperation(ctx, repo, { action: 'pushBranch', branch: 'topic', expectedLocalHash: confirmed, remotes: ['origin'], setUpstream: false }, signal)
    expect(git(remote, ['rev-parse', 'refs/heads/topic'])).toBe(confirmed)
    expect(git(remote, ['tag'])).toBe('')
    await runRemoteOperation(realSubprocess().ctx, repo,
      { action: 'pushBranch', branch: 'topic', expectedLocalHash: later, remotes: ['origin'], setUpstream: true }, signal)
    expect(git(repo, ['rev-parse', '--symbolic-full-name', 'topic@{upstream}'])).toBe('refs/remotes/origin/topic')
  })

  it('preserves an independently moved destination during a forced fetch and cleans the temporary ref', async () => {
    const repo = initRepo('fetch-lease'), remote = initRepo('fetch-lease-upstream')
    const base = commitFile(remote, 'one', 'one', 'base')
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['fetch', 'origin'])
    git(repo, ['checkout', '-b', 'topic', 'origin/main'])
    git(repo, ['branch', 'main', base])
    const concurrent = commitFile(repo, 'two', 'two', 'concurrent')
    commitFile(remote, 'upstream', 'upstream', 'advanced')
    const { ctx } = realSubprocess(spec => {
      if (spec.argv.includes('fetch')) git(repo, ['update-ref', 'refs/heads/main', concurrent, base])
    })
    await expect(runRemoteOperation(ctx, repo, { action: 'fetchBranch', name: 'origin', branch: 'main', expectedLocalHash: base, force: true }, signal)).rejects.toThrow()
    expect(git(repo, ['rev-parse', 'main'])).toBe(concurrent)
    expect(git(repo, ['for-each-ref', 'refs/dsh-git-graph/fetch'])).toBe('')
    expect(git(repo, ['branch', '--show-current'])).toBe('topic')
    git(repo, ['config', 'git-graph.dialog.fetchIntoLocalBranch.forceFetch', 'true'])
    git(repo, ['config', 'git-graph.contextMenuActionsVisibility.remoteBranch.fetch', 'false'])
    expect(await runRemoteOperation(ctx, repo, { action: 'list' }, signal)).toMatchObject({ forceFetch: true, showFetchIntoLocalBranch: false })
  })

  it('rechecks the pull destination after fetching and refuses an in-progress operation before fetching', async () => {
    const repo = initRepo('pull-work'), remote = initRepo('pull-source')
    const base = commitFile(remote, 'file', 'base', 'base')
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['fetch', 'origin'])
    git(repo, ['checkout', '-B', 'main', 'origin/main'])
    const next = commitFile(remote, 'file', 'next', 'advance')
    const request = { action: 'pullBranch', createNewCommit: false, squash: false, name: 'origin', branch: 'main', currentBranch: 'main', expectedHead: base } as const
    const { ctx, calls } = realSubprocess(spec => {
      if (spec.argv.includes('fetch')) git(repo, ['switch', '-c', 'other'])
    })
    const marker = join(repo, '.git', 'MERGE_HEAD')
    writeFileSync(marker, base + '\n')
    await expect(runRemoteOperation(ctx, repo, request, signal)).rejects.toThrow(/进行的操作/u)
    expect(calls.some(argv => argv.includes('fetch'))).toBe(false)
    rmSync(marker)
    await expect(runRemoteOperation(ctx, repo, request, signal)).rejects.toThrow(/已获取远端提交.*重新确认/su)
    expect(git(repo, ['rev-parse', 'origin/main'])).toBe(next)
    expect(git(repo, ['branch', '--show-current'])).toBe('other')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(base)
    expect(git(repo, ['for-each-ref', 'refs/dsh-git-graph/pull'])).toBe('')
    git(repo, ['switch', '--detach', base])
    const { ctx: detached } = realSubprocess()
    const result = await runRemoteOperation(detached, repo, { ...request, currentBranch: null }, signal)
    expect(result.pullResult).toEqual({ before: base, after: next })
    expect(git(repo, ['branch', '--show-current'])).toBe('')
    expect(git(repo, ['rev-parse', 'refs/heads/main'])).toBe(base)
  }, 15000)

  it('recovers staged-only picks without committing or losing a pre-existing staged edit', async () => {
    const repo = initRepo('staged-pick-recovery')
    commitFile(repo, 'file', 'base', 'base')
    git(repo, ['switch', '-c', 'source'])
    const source = commitFile(repo, 'file', 'other', 'source')
    git(repo, ['switch', 'main'])
    const head = commitFile(repo, 'file', 'local', 'target')
    const { ctx } = realSubprocess()
    const run = (action: Parameters<typeof runRemoteOperation>[2]) => runRemoteOperation(ctx, repo, action, signal)
    const pick = { action: 'cherryPick', currentBranch: 'main', expectedHead: head, commitHash: source,
      noCommit: true, recordOrigin: false, parentIndex: 0 } as const
    for (const step of ['abort', 'skip', 'continue'] as const) {
      await expect(run(pick)).rejects.toThrow()
      expect((await run({ action: 'list' })).activeReplay).toMatchObject({ commitHash: source, conflicts: true })
      if (step === 'continue') {
        writeFileSync(join(repo, 'file'), 'resolved')
        git(repo, ['add', 'file'])
      }
      const result = await run({ action: 'recoverReplay', kind: 'cherryPick', currentBranch: 'main',
        expectedHead: head, commitHash: source, step })
      expect(result.activeReplay).toBeUndefined()
      expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
      expect(git(repo, ['show', ':file'])).toBe(step === 'continue' ? 'resolved' : 'local')
    }
    git(repo, ['restore', '--source=HEAD', '--staged', '--worktree', '--', 'file'])
    writeFileSync(join(repo, 'independent'), 'keep staged')
    git(repo, ['add', 'independent'])
    await expect(run(pick)).rejects.toThrow(/已有暂存改动/u)
    expect(git(repo, ['show', ':independent'])).toBe('keep staged')
    expect((await run({ action: 'list' })).activeReplay).toBeUndefined()
  }, 30000)

  it('replays selected mainlines, stages optional changes, and binds recovery to the original operation', async () => {
    const repo = initRepo('replay')
    const base = commitFile(repo, 'common', 'base', 'base')
    git(repo, ['switch', '-c', 'left'])
    const left = commitFile(repo, 'left', 'left', 'left change')
    git(repo, ['switch', '-c', 'right', base])
    const right = commitFile(repo, 'right', 'right', 'right change')
    git(repo, ['switch', 'left'])
    git(repo, ['merge', '--no-ff', 'right', '-m', 'merge'])
    const merge = git(repo, ['rev-parse', 'HEAD'])
    git(repo, ['switch', 'main'])
    const { ctx } = realSubprocess()
    const run = (action: Parameters<typeof runRemoteOperation>[2]) => runRemoteOperation(ctx, repo, action, signal)
    const pick = { action: 'cherryPick', currentBranch: 'main', expectedHead: base, commitHash: merge, parentIndex: 2, recordOrigin: true, noCommit: false } as const
    for (const index of [0, 3]) await expect(run({ ...pick, parentIndex: index })).rejects.toThrow(/主线/u)
    await expect(run({ ...pick, expectedHead: right })).rejects.toThrow(/重新确认/u)
    await expect(run({ ...pick, currentBranch: 'left' })).rejects.toThrow(/重新确认/u)
    const key = join(workspace, 'ephemeral-replay-key')
    expect(spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key], { windowsHide: true }).status).toBe(0)
    git(repo, ['config', 'gpg.format', 'ssh'])
    git(repo, ['config', 'user.signingkey', key])
    git(repo, ['config', 'git-graph.repository.sign.commits', 'true'])
    await run(pick)
    expect(git(repo, ['cat-file', '-p', 'HEAD'])).toContain('BEGIN SSH SIGNATURE')
    expect(git(repo, ['show', 'HEAD:left'])).toBe('left')
    expect(git(repo, ['ls-tree', '--name-only', 'HEAD', 'right'])).toBe('')
    expect(git(repo, ['show', '-s', '--format=%B'])).toContain('(cherry picked from commit ' + merge + ')')
    const picked = git(repo, ['rev-parse', 'HEAD'])
    await expect(run({ ...pick, expectedHead: picked })).rejects.toThrow()
    const recover = { action: 'recoverReplay', kind: 'cherryPick', currentBranch: 'main', expectedHead: picked, commitHash: merge, step: 'skip' } as const
    await expect(run({ ...recover, commitHash: right })).rejects.toThrow(/状态已改变/u)
    await run(recover)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(picked)
    await run({ ...pick, expectedHead: picked, parentIndex: 1, noCommit: true })
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(picked)
    expect(git(repo, ['show', ':right'])).toBe('right')
    git(repo, ['reset', '--hard', merge])
    await run({ action: 'revert', currentBranch: 'main', expectedHead: merge, commitHash: merge, parentIndex: 2 })
    expect(git(repo, ['rev-parse', 'HEAD^{tree}'])).toBe(git(repo, ['rev-parse', right + '^{tree}']))
    expect(git(repo, ['cat-file', '-p', 'HEAD'])).toContain('BEGIN SSH SIGNATURE')
    git(repo, ['reset', '--hard', base])
    git(repo, ['switch', '-c', 'conflicting'])
    const edit = commitFile(repo, 'common', 'remote edit', 'conflicting change')
    git(repo, ['switch', 'main'])
    const local = commitFile(repo, 'common', 'local edit', 'local')
    const conflicting = { ...pick, expectedHead: local, commitHash: edit, parentIndex: 0 }
    await expect(run(conflicting)).rejects.toThrow()
    const pending = { ...recover, expectedHead: local, commitHash: edit }
    expect((await run({ action: 'list' })).activeReplay).toMatchObject({ kind: 'cherryPick', conflicts: true, commitHash: edit })
    await expect(run({ ...pending, step: 'continue' })).rejects.toThrow(/冲突/u)
    await run({ ...pending, step: 'abort' })
    expect(git(repo, ['show', ':common'])).toBe('local edit')
    await expect(run(conflicting)).rejects.toThrow()
    writeFileSync(join(repo, 'common'), 'resolved')
    git(repo, ['add', 'common'])
    await run({ ...pending, step: 'continue' })
    expect(git(repo, ['show', 'HEAD:common'])).toBe('resolved')
    await expect(run({ action: 'revert', currentBranch: 'main', expectedHead: git(repo, ['rev-parse', 'HEAD']), commitHash: edit, parentIndex: 0 })).rejects.toThrow()
    const revert = (await run({ action: 'list' })).activeReplay!
    expect(revert.kind).toBe('revert')
    await run({ ...pending, kind: 'revert', step: 'abort', expectedHead: revert.expectedHead })
    git(repo, ['config', 'git-graph.dialog.cherryPick.recordOrigin', 'true'])
    git(repo, ['config', 'git-graph.dialog.cherryPick.noCommit', 'true'])
    git(repo, ['config', 'git-graph.contextMenuActionsVisibility.commit.revert', 'false'])
    expect((await run({ action: 'list' })).replay).toEqual({ cherryPick: true, revert: false, recordOrigin: true, noCommit: true })
    expect(git(repo, ['rev-parse', 'left^1'])).toBe(left)
  }, 45000)

  it('binds merge and recovery to the selected source and destination and honours repository defaults', async () => {
    const repo = initRepo('merge-guards')
    const base = commitFile(repo, 'file', 'start', 'base')
    git(repo, ['switch', '-c', 'topic'])
    const tip = commitFile(repo, 'file', 'incoming', 'topic')
    git(repo, ['switch', 'main'])
    const { ctx } = realSubprocess()
    const merge = { action: 'merge', currentBranch: 'main', expectedHead: base, source: 'refs/heads/topic', sourceHash: tip,
      createNewCommit: true, squash: false, noCommit: true } as const
    git(repo, ['config', 'git-graph.dialog.merge.noCommit', 'true'])
    git(repo, ['config', 'git-graph.contextMenuActionsVisibility.commit.merge', 'false'])
    expect((await runRemoteOperation(ctx, repo, { action: 'list' }, signal)).merge).toMatchObject({ noCommit: true, commit: false })
    await expect(runRemoteOperation(ctx, repo, { ...merge, sourceHash: base }, signal)).rejects.toThrow(/来源分支/u)
    await expect(runRemoteOperation(ctx, repo, { ...merge, expectedHead: tip }, signal)).rejects.toThrow(/当前分支/u)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(base)
    expect((await runRemoteOperation(ctx, repo, merge, signal)).activeMerge).toEqual({ currentBranch: 'main', expectedHead: base, mergeHead: tip, conflicts: false })
    const finish = { action: 'abortMerge', currentBranch: 'main', expectedHead: base, mergeHead: tip } as const
    for (const wrong of [{ mergeHead: base }, { currentBranch: 'topic' }, { expectedHead: tip }]) {
      await expect(runRemoteOperation(ctx, repo, { ...finish, ...wrong }, signal)).rejects.toThrow(/合并状态已改变/u)
    }
    await runRemoteOperation(ctx, repo, finish, signal)
    expect(git(repo, ['show', ':file'])).toBe('start')
    git(repo, ['config', 'git-graph.dialog.merge.squashMessageFormat', 'Git SQUASH_MSG'])
    await runRemoteOperation(ctx, repo, { ...merge, squash: true, noCommit: false }, signal)
    expect(git(repo, ['show', '-s', '--format=%P'])).toBe(base)
    expect(git(repo, ['show', '-s', '--format=%B'])).toContain(tip)
  }, 15000)

  it('uses pull configuration and produces signed merge and squash commits with the configured message', async () => {
    const remote = initRepo('pull-mode-source'), repo = initRepo('pull-modes')
    const base = commitFile(remote, 'file', 'base', 'base')
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['fetch', 'origin'])
    git(repo, ['checkout', '-B', 'main', 'origin/main'])
    const next = commitFile(remote, 'file', 'next', 'upstream subject')
    const { ctx } = realSubprocess()
    const request = { action: 'pullBranch', name: 'origin', branch: 'main', currentBranch: 'main',
      expectedHead: base, createNewCommit: true, squash: false } as const
    const key = join(workspace, 'ephemeral-signing-key')
    expect(spawnSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', key], { windowsHide: true }).status).toBe(0)
    git(repo, ['config', 'gpg.format', 'ssh'])
    git(repo, ['config', 'user.signingkey', key])
    git(repo, ['config', 'git-graph.repository.sign.commits', 'true'])
    git(repo, ['config', 'git-graph.dialog.pullBranch.noFastForward', 'true'])
    git(repo, ['config', 'git-graph.dialog.pullBranch.squashCommits', 'true'])
    git(repo, ['config', 'pull.rebase', 'false'])
    git(repo, ['config', 'pull.ff', 'true'])
    expect(await runRemoteOperation(ctx, repo, { action: 'list' }, signal)).toMatchObject({ pullNoFastForward: true, pullSquash: true })
    await runRemoteOperation(ctx, repo, request, signal)
    expect(git(repo, ['show', '-s', '--format=%P'])).toBe(base + ' ' + next)
    expect(git(repo, ['cat-file', '-p', 'HEAD'])).toContain('BEGIN SSH SIGNATURE')

    git(repo, ['reset', '--hard', base])
    git(repo, ['config', 'git-graph.dialog.pullBranch.squashMessageFormat', 'Git SQUASH_MSG'])
    await runRemoteOperation(ctx, repo, { ...request, squash: true }, signal)
    expect(git(repo, ['show', '-s', '--format=%P'])).toBe(base)
    expect(git(repo, ['show', '-s', '--format=%B'])).toContain('upstream subject')
    expect(git(repo, ['cat-file', '-p', 'HEAD'])).toContain('BEGIN SSH SIGNATURE')
    const squashed = git(repo, ['rev-parse', 'HEAD'])
    expect((await runRemoteOperation(ctx, repo, { ...request, expectedHead: squashed, squash: true }, signal)).pullResult)
      .toEqual({ before: squashed, after: squashed })

    git(repo, ['reset', '--hard', base])
    const local = commitFile(repo, 'separate', 'local', 'rebased work')
    git(repo, ['config', 'branch.main.rebase', 'true'])
    await runRemoteOperation(ctx, repo, { ...request, expectedHead: local, createNewCommit: false }, signal)
    expect(git(repo, ['show', '-s', '--format=%P'])).toBe(next)
    expect(git(repo, ['show', '-s', '--format=%s'])).toBe('rebased work')

    git(repo, ['config', 'branch.main.rebase', 'false'])
    git(repo, ['reset', '--hard', base])
    const conflict = commitFile(repo, 'file', 'different', 'local edit')
    await expect(runRemoteOperation(ctx, repo, { ...request, expectedHead: conflict }, signal)).rejects.toThrow(/未解决的文件冲突/u)
    expect(git(repo, ['rev-parse', 'MERGE_HEAD'])).toBe(next)
    expect(git(repo, ['ls-files', '--unmerged'])).toContain('file')
    git(repo, ['merge', '--abort'])
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(conflict)
  }, 30000)

  it('pins branch pushes, honours target priority, and stops on cancellation or timeout', async () => {
    const repo = initRepo('branch-push'), last = initRepo('branch-push-last')
    const hash = commitFile(repo, 'tracked', 'start', 'base')
    git(repo, ['branch', 'topic', hash])
    const controller = new AbortController()
    let cancel = true
    const server = createServer((_request, res) => {
      if (cancel) { controller.abort(); res.end() }
      else res.setTimeout(2500, () => res.destroy())
    })
    await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready))
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing push fixture')
      git(repo, ['remote', 'add', 'origin', 'http://127.0.0.1:' + address.port + '/origin'])
      git(repo, ['remote', 'add', 'other', last])
      git(repo, ['config', 'git-graph.contextMenuActionsVisibility.branch.push', 'false'])
      git(repo, ['config', 'remote.pushDefault', 'other'])
      git(repo, ['config', 'branch.topic.remote', 'origin'])
      git(repo, ['config', 'branch.topic.pushRemote', 'missing'])
      const { ctx, calls } = realSubprocess()
      const settings = await runRemoteOperation(ctx, repo, { action: 'list' }, signal)
      expect(settings.showPushBranch).toBe(false)
      expect(settings.pushDefaults).toEqual([{ branch: null, remote: 'other' }, { branch: 'topic', remote: 'origin' }])
      const request = { action: 'pushBranch', branch: 'topic', remotes: ['origin', 'other'], expectedLocalHash: hash, setUpstream: true } as const
      await expect(runRemoteOperation(ctx, repo, { ...request, expectedLocalHash: '0'.repeat(40) }, signal)).rejects.toThrow(/改变/u)
      expect(calls.some(args => args.includes('push'))).toBe(false)
      await expect(runRemoteOperation(ctx, repo, request, controller.signal)).rejects.toThrow()
      cancel = false
      await expect(runRemoteOperation(ctx, repo, request, AbortSignal.timeout(1600))).rejects.toThrow()
      expect(calls.filter(args => args.includes('push')).length).toBe(2)
      expect(git(last, ['for-each-ref', 'refs/heads/topic'])).toBe('')
    } finally {
      server.closeAllConnections()
      await new Promise<void>(done => server.close(() => done()))
    }
  }, 15000)

  it('returns authentication refusal and releases a cancelled fetch without changing local refs', async () => {
    const repo = initRepo('remote-http')
    const head = commitFile(repo, 'file.txt', 'contents', 'base')
    git(repo, ['config', 'credential.helper', ''])
    const controller = new AbortController()
    let cancelAtRequest = false
    const server = createServer((_request, response) => {
      if (cancelAtRequest) controller.abort()
      response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="local-fixture"' }).end()
    })
    await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready))
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing HTTP fixture')
      git(repo, ['remote', 'add', 'private', 'http://127.0.0.1:' + address.port + '/private.git'])
      const { ctx } = realSubprocess()
      const fetch = (operation: AbortSignal) => runRemoteOperation(ctx, repo, { action: 'fetch', name: 'private', prune: false, pruneTags: false }, operation)
      await expect(fetch(signal)).rejects.toThrow(/credential|Username|authentication|terminal prompts disabled|401/iu)
      cancelAtRequest = true
      await expect(fetch(controller.signal)).rejects.toThrow()
      expect(controller.signal.aborted).toBe(true)
      expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
      expect(git(repo, ['status', '--porcelain'])).toBe('')
      expect(git(repo, ['for-each-ref', 'refs/remotes'])).toBe('')
    } finally {
      server.closeAllConnections()
      await new Promise<void>(done => server.close(() => done()))
    }
  })

  it('keeps the four defaults independent and rejects a stale edit or an unconfigured fetch destination', async () => {
    const repo = initRepo('remote-settings')
    const { ctx } = realSubprocess()
    git(repo, ['config', 'git-graph.repository.fetchAndPrune', 'true'])
    git(repo, ['config', 'git-graph.dialog.fetchRemote.pruneTags', 'true'])
    const empty = await runRemoteOperation(ctx, repo, { action: 'list' }, signal)
    expect(empty).toEqual({ remotes: [], fetchAndPrune: true, fetchAndPruneTags: false, pushDefaults: [], stash: { spaceSubstitution: null, dropStash: true, popStash: true, branchFromStash: true, applyStash: true, copyName: true, copyHash: true, applyIndex: false, popIndex: false, save: true, includeUntracked: true }, replay: { cherryPick: true, revert: true, recordOrigin: false, noCommit: false }, merge: { noFastForward: false, squash: false, noCommit: false, local: true, remote: true, commit: true }, pullNoFastForward: false, pullSquash: false, showPullBranch: true, showPushBranch: true, forceFetch: false, showFetchIntoLocalBranch: true, prune: false, pruneTags: true })
    const remote = { name: 'origin', url: 'example.git', pushUrl: null }
    await runRemoteOperation(ctx, repo, { action: 'add', remote, fetch: false }, signal)
    git(repo, ['remote', 'set-url', 'origin', 'changed.git'])
    await expect(runRemoteOperation(ctx, repo, { action: 'edit', previous: remote, remote: { ...remote, name: 'renamed' } }, signal)).rejects.toThrow()
    expect(git(repo, ['remote'])).toBe('origin')
    await expect(runRemoteOperation(ctx, repo, { action: 'fetch', name: 'somewhere.git', prune: false, pruneTags: false }, signal)).rejects.toThrow()
  })
})

afterAll(() => rmSync(workspace, { recursive: true, force: true }))

describe('create Tag at an exact commit', () => {
  it('creates a lightweight tag only, preserving HEAD, index and files', async () => {
    const repo = initRepo('tag-lightweight')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    // A prefix-sharing tag must not be mistaken for the ref created below.
    git(repo, ['tag', '轻量/发布-1-suffix', head])
    writeFileSync(join(repo, 'untracked.txt'), 'local\n')
    const index = readFileSync(join(repo, '.git', 'index'))
    const gitProcess = realSubprocess()

    const result = await addTag(gitProcess.ctx, repo, {
      commitHash: base, tagName: '轻量/发布-1', annotated: false,
    }, signal)

    expect(result).toEqual({
      ref: 'refs/tags/轻量/发布-1', name: '轻量/发布-1', objectHash: base, targetHash: base, annotated: false,
    })
    expect(git(repo, ['rev-parse', 'refs/tags/轻量/发布-1'])).toBe(base)
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
    expect(git(repo, ['status', '--porcelain'])).toBe('?? untracked.txt')
    expect(readFileSync(join(repo, '.git', 'index')).equals(index)).toBe(true)
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('main\n')
    const tagCall = gitProcess.calls.find(argv => argv.includes('update-ref') && argv.includes('refs/tags/轻量/发布-1'))
    expect(tagCall).toBeDefined()
    expect(tagCall).toEqual(expect.arrayContaining([
      `--git-dir=${resolve(repo, '.git')}`, `--work-tree=${repo}`,
      '-c', 'tag.gpgSign=false', '-c', 'tag.forceSignAnnotated=false',
    ]))
    expect(tagCall).toContain('--no-deref')
    expect(tagCall?.slice(-3)).toEqual(['refs/tags/轻量/发布-1', base, '0'.repeat(base.length)])
    expect(gitProcess.calls.some(argv => argv.includes('-f') || argv.includes('--force'))).toBe(false)
  })

  it('preserves a multiline UTF-8 annotated message verbatim and never auto-signs', async () => {
    const repo = initRepo('tag-annotated')
    const commit = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['config', 'tag.gpgSign', 'true'])
    git(repo, ['config', 'tag.forceSignAnnotated', 'true'])
    const message = '第一行\n\n第三行  \n# 不是注释\n'
    const gitProcess = realSubprocess()

    const result = await addTag(gitProcess.ctx, repo, {
      commitHash: commit, tagName: '发布/v1.0', annotated: true, message,
    }, signal)

    expect(result.annotated).toBe(true)
    expect(result.targetHash).toBe(commit)
    expect(result.objectHash).not.toBe(commit)
    expect(git(repo, ['cat-file', '-t', result.objectHash])).toBe('tag')
    expect(git(repo, ['rev-parse', 'refs/tags/发布/v1.0^{commit}'])).toBe(commit)
    const raw = gitRaw(repo, ['cat-file', 'tag', 'refs/tags/发布/v1.0'])
    expect(raw.slice(raw.indexOf('\n\n') + 2)).toBe(message)
    expect(raw).not.toContain('BEGIN PGP SIGNATURE')
    expect(raw).not.toContain('BEGIN SSH SIGNATURE')
    const tagCall = gitProcess.calls.find(argv => argv.includes('--cleanup=verbatim'))
    expect(tagCall).toEqual(expect.arrayContaining(['-F']))
    expect(tagCall?.slice(-5)).toEqual(['-F', expect.any(String), '--', '发布/v1.0', commit])
  })

  it('never overwrites a colliding tag and rejects invalid or non-commit targets', async () => {
    const repo = initRepo('tag-conflict')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    git(repo, ['tag', 'existing', base])
    const originalObject = git(repo, ['rev-parse', 'refs/tags/existing'])
    const tree = git(repo, ['rev-parse', 'HEAD^{tree}'])
    const gitProcess = realSubprocess()

    const collision = await rejected(addTag(gitProcess.ctx, repo, {
      commitHash: head, tagName: 'existing', annotated: true, message: 'replace',
    }, signal))
    expect(collision).toBeInstanceOf(GitAddTagError)
    expect((collision as GitAddTagError).category).toBe('tag-exists')
    expect(git(repo, ['rev-parse', 'refs/tags/existing'])).toBe(originalObject)
    expect(git(repo, ['rev-parse', 'refs/tags/existing^{commit}'])).toBe(base)

    for (const request of [
      { commitHash: head, tagName: '-force', annotated: false },
      { commitHash: head, tagName: 'bad name', annotated: false },
      { commitHash: tree, tagName: 'tree-target', annotated: false },
      { commitHash: 'f'.repeat(40), tagName: 'missing-target', annotated: false },
    ]) {
      const error = await rejected(addTag(gitProcess.ctx, repo, request, signal))
      expect(error).toBeInstanceOf(GitAddTagError)
      expect((error as GitAddTagError).category).toBe(request.tagName === 'missing-target' ? 'missing-commit' : 'invalid-target')
    }
    expect(git(repo, ['for-each-ref', '--format=%(refname)', 'refs/tags/-force'])).toBe('')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
  })
  it('replaces only the exact confirmed tag object and rejects stale or non-tag targets', async () => {
    const repo = initRepo('tag-overwrite')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'head\n', 'head')
    git(repo, ['tag', 'existing', base])
    const oldObject = git(repo, ['rev-parse', 'refs/tags/existing'])
    const tree = git(repo, ['rev-parse', `${head}^{tree}`])
    git(repo, ['tag', 'tree-object', tree])
    const treeObject = git(repo, ['rev-parse', 'refs/tags/tree-object'])
    const gitProcess = realSubprocess()

    const stale = await rejected(addTag(gitProcess.ctx, repo, {
      commitHash: head, tagName: 'existing', annotated: false, force: true, expectedObjectHash: 'f'.repeat(40),
    }, signal))
    expect(stale).toBeInstanceOf(GitAddTagError)
    expect((stale as GitAddTagError).category).toBe('tag-moved')
    expect(git(repo, ['rev-parse', 'refs/tags/existing'])).toBe(oldObject)

    const nonTag = await rejected(addTag(gitProcess.ctx, repo, {
      commitHash: head, tagName: 'tree-object', annotated: false, force: true, expectedObjectHash: treeObject,
    }, signal))
    expect(nonTag).toBeInstanceOf(GitAddTagError)
    expect((nonTag as GitAddTagError).category).toBe('tag-moved')
    expect(git(repo, ['rev-parse', 'refs/tags/tree-object'])).toBe(treeObject)

    const replaced = await addTag(gitProcess.ctx, repo, {
      commitHash: head, tagName: 'existing', annotated: false, force: true, expectedObjectHash: oldObject,
    }, signal)
    expect(replaced).toMatchObject({ name: 'existing', objectHash: head, targetHash: head, annotated: false })
    expect(git(repo, ['rev-parse', 'refs/tags/existing'])).toBe(head)
    const replacingCall = gitProcess.calls.find(argv => argv.includes('update-ref'))
    expect(replacingCall?.slice(-3)).toEqual(['refs/tags/existing', head, oldObject])
  })

  it('preserves a tag created by another writer after the initial check', async () => {
    const repo = initRepo('tag-create-race')
    const first = commitFile(repo, 'file', 'first', 'first')
    const next = commitFile(repo, 'file', 'next', 'next')
    const ref = 'refs/tags/release'
    const raced = realSubprocess(spec => {
      if (spec.argv.includes('update-ref') && spec.argv.includes(ref)) git(repo, ['tag', 'release', first])
    })
    await expect(addTag(raced.ctx, repo, { commitHash: next, tagName: 'release', annotated: false }, signal))
      .rejects.toMatchObject({ category: 'tag-exists' })
    expect(git(repo, ['rev-parse', ref])).toBe(first)
  })

  it('keeps a concurrent Tag update and generates an annotated object with its real name', async () => {
    const repo = initRepo('tag-cas')
    const old = commitFile(repo, 'file', 'old', 'old')
    const next = commitFile(repo, 'file', 'new', 'new')
    const concurrent = commitFile(repo, 'file', 'concurrent', 'concurrent')
    const ref = 'refs/tags/release'
    git(repo, ['tag', 'release', old])
    const raced = realSubprocess(spec => {
      if (spec.argv.includes('update-ref') && spec.argv.includes(ref)) git(repo, ['update-ref', ref, concurrent, old])
    })
    const overwrite = { commitHash: next, tagName: 'release', annotated: true, message: 'Release message', force: true } as const
    await expect(addTag(raced.ctx, repo, { ...overwrite, expectedObjectHash: old }, signal))
      .rejects.toMatchObject({ category: 'tag-moved' })
    expect(git(repo, ['rev-parse', ref])).toBe(concurrent)
    const result = await addTag(realSubprocess().ctx, repo, { ...overwrite, expectedObjectHash: concurrent }, signal)
    expect(result).toMatchObject({ annotated: true, targetHash: next })
    expect(git(repo, ['cat-file', 'tag', result.objectHash])).toContain('\ntag release\n')
    expect(git(repo, ['cat-file', 'tag', result.objectHash])).toContain('Release message')
  })

  it('streams a normal Tag archive and rejects a larger archive at the byte limit', async () => {
    const repo = initRepo('archive-budget')
    const small = commitFile(repo, 'file', 'small', 'small')
    git(repo, ['tag', 'small'])
    writeFileSync(join(repo, 'large'), Buffer.alloc(8 * 1024 * 1024 + 1))
    git(repo, ['add', 'large'])
    git(repo, ['commit', '-qm', 'large'])
    const large = git(repo, ['rev-parse', 'HEAD'])
    git(repo, ['tag', 'large'])
    const { ctx } = realSubprocess()
    const archive = await archiveTag(ctx, repo, { ref: 'refs/tags/small', objectHash: small, format: 'tar' }, signal)
    expect(Buffer.from(archive.base64, 'base64').subarray(257, 262).toString()).toBe('ustar')
    await expect(archiveTag(ctx, repo, { ref: 'refs/tags/large', objectHash: large, format: 'tar' }, signal))
      .rejects.toBeInstanceOf(GitOutputLimitError)
  })

  it('reads only the three repository Tag settings and push default', async () => {
    const repo = initRepo('tag-config')
    commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['config', 'gitgraph.dialogAddTagPushToRemote', 'true'])
    git(repo, ['config', 'gitgraph.dialogAddTagType', 'Lightweight'])
    git(repo, ['config', 'gitgraph.signTags', 'true'])
    git(repo, ['config', 'remote.pushDefault', 'backup'])
    const gitProcess = realSubprocess()

    expect(await loadTagConfig(gitProcess.ctx, repo, signal)).toEqual({
      dialogAddTagPushToRemote: true,
      dialogAddTagType: 'lightweight',
      signTags: true,
      pushDefault: 'backup',
    })
    git(repo, ['config', '--unset', 'gitgraph.dialogAddTagPushToRemote'])
    git(repo, ['config', '--unset', 'gitgraph.dialogAddTagType'])
    git(repo, ['config', '--unset', 'gitgraph.signTags'])
    git(repo, ['config', '--unset', 'remote.pushDefault'])
    expect(await loadTagConfig(gitProcess.ctx, repo, signal)).toEqual({
      dialogAddTagPushToRemote: false,
      dialogAddTagType: 'annotated',
      signTags: false,
      pushDefault: null,
    })
  })

  it('keeps the local tag on remote refusal and deletes locally only after acknowledgement', async () => {
    const repo = initRepo('tag-delete')
    const objectHash = commitFile(repo, 'file.txt', 'tagged', 'base')
    const remote = join(workspace, 'tag-delete.git')
    git(workspace, ['init', '--bare', remote])
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['tag', 'release'])
    git(repo, ['push', 'origin', 'release'])
    const hook = join(remote, 'hooks', 'pre-receive')
    writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 })
    const target = { ref: 'refs/tags/release', objectHash }
    const { ctx } = realSubprocess()
    await expect(deleteTag(ctx, repo, { ...target, remote: 'origin' }, signal)).rejects.toThrow()
    expect(git(repo, ['rev-parse', target.ref])).toBe(objectHash)
    expect(git(remote, ['rev-parse', target.ref])).toBe(objectHash)
    await deleteTag(ctx, repo, { ...target, remote: null }, signal)
    expect(git(repo, ['tag'])).toBe('')
    expect(git(remote, ['rev-parse', target.ref])).toBe(objectHash)
    rmSync(hook)
    git(repo, ['tag', 'release'])
    const moved = commitFile(repo, 'file.txt', 'moved', 'moved')
    git(repo, ['push', 'origin', moved + ':refs/heads/objects'])
    git(remote, ['update-ref', target.ref, moved])
    await expect(deleteTag(ctx, repo, { ...target, remote: 'origin' }, signal)).rejects.toThrow()
    expect(git(repo, ['rev-parse', target.ref])).toBe(objectHash)
    expect(git(remote, ['rev-parse', target.ref])).toBe(moved)
    git(remote, ['update-ref', target.ref, objectHash])
    await deleteTag(ctx, repo, { ...target, remote: 'origin' }, signal)
    expect(git(repo, ['tag'])).toBe('')
    expect(git(remote, ['tag'])).toBe('')
  })

  it('detaches at the exact commit and protects the index, files and branch tips on refusal', async () => {
    const repo = initRepo('detach')
    const old = commitFile(repo, 'file.txt', 'first', 'first')
    const head = commitFile(repo, 'file.txt', 'second', 'second')
    const { ctx } = realSubprocess()
    const checkout = (hash: string) => checkoutCommit(ctx, repo, { hash }, signal)
    for (const invalid of ['HEAD~1', 'a'.repeat(40), git(repo, ['rev-parse', 'HEAD:file.txt'])]) {
      await expect(checkout(invalid)).rejects.toThrow()
    }
    writeFileSync(join(repo, 'file.txt'), 'staged')
    git(repo, ['add', 'file.txt'])
    writeFileSync(join(repo, 'file.txt'), 'unstaged')
    await expect(checkout(old)).rejects.toThrow()
    expect(git(repo, ['show', ':file.txt'])).toBe('staged')
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('unstaged')
    expect(git(repo, ['symbolic-ref', 'HEAD'])).toBe('refs/heads/main')
    git(repo, ['restore', '--source=HEAD', '--worktree', '--staged', 'file.txt'])
    writeFileSync(join(repo, 'keep.txt'), 'keep')
    git(repo, ['add', 'keep.txt'])
    expect(await checkout(old)).toEqual({ hash: old })
    expect(git(repo, ['branch', '--show-current'])).toBe('')
    expect(git(repo, ['rev-parse', 'main'])).toBe(head)
    expect(git(repo, ['show', ':keep.txt'])).toBe('keep')
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('first')
  })

  it('honours followTags and stops at the first rejected remote without force', async () => {
    const repo = initRepo('tag-push')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    const head = commitFile(repo, 'file.txt', 'head\n', 'head')
    const remote = join(workspace, 'tag-push-remote.git')
    mkdirSync(remote)
    git(remote, ['init', '--bare', '-q'])
    git(repo, ['remote', 'add', 'origin', remote])
    git(repo, ['tag', 'release', head])
    git(repo, ['branch', 'release', base])
    git(repo, ['tag', '-a', 'unselected', '-m', 'Reachable annotated tag', base])
    git(repo, ['config', 'push.followTags', 'true'])
    const objectHash = git(repo, ['rev-parse', 'refs/tags/release'])
    const gitProcess = realSubprocess()

    const pushed = await pushTag(gitProcess.ctx, repo, {
      ref: 'refs/tags/release', objectHash, remotes: ['origin'],
    }, signal)
    expect(pushed.remotes).toEqual([{ remote: 'origin', ok: true, reason: null }])
    expect(git(remote, ['rev-parse', 'refs/tags/release'])).toBe(objectHash)
    expect(git(remote, ['for-each-ref', '--format=%(refname)'])).toBe('refs/tags/release\nrefs/tags/unselected')
    const pushCall = gitProcess.calls.find(argv => argv.includes('push'))
    expect(pushCall?.slice(-3)).toEqual(['--', 'origin', objectHash + ':refs/tags/release'])
    expect(pushCall?.some(argv => argv === '-f' || argv === '--force')).toBe(false)

    // Git rejects a configured mirror when an explicit tag refspec is given.
    git(repo, ['config', 'remote.origin.mirror', 'true'])
    const mirror = await pushTag(gitProcess.ctx, repo, {
      ref: 'refs/tags/release', objectHash, remotes: ['origin'],
    }, signal)
    expect(mirror.remotes[0]).toMatchObject({ remote: 'origin', ok: false })
    expect(git(remote, ['for-each-ref', '--format=%(refname)'])).toBe('refs/tags/release\nrefs/tags/unselected')
    git(repo, ['config', '--unset', 'remote.origin.mirror'])

    // The remote keeps a different object; a normal tag update must be
    // rejected and the remote ref must remain untouched.
    git(remote, ['update-ref', 'refs/tags/release', base])
    const later = join(workspace, 'later.git')
    mkdirSync(later)
    git(later, ['init', '--bare', '-q'])
    git(repo, ['remote', 'add', 'later', later])
    const rejectedPush = await pushTag(gitProcess.ctx, repo, {
      ref: 'refs/tags/release', objectHash, remotes: ['origin', 'later'],
    }, signal)
    expect(rejectedPush.remotes[0]).toMatchObject({ remote: 'origin', ok: false })
    expect(rejectedPush.remotes[0]?.reason).toMatch(/push|reject|fast-forward|更新|拒绝/iu)
    expect(git(remote, ['rev-parse', 'refs/tags/release'])).toBe(base)

    expect(rejectedPush.remotes).toHaveLength(1)
    expect(git(later, ['for-each-ref'])).toBe('')

    const invalid = await rejected(pushTag(gitProcess.ctx, repo, {
      ref: 'refs/tags/release', objectHash, remotes: ['--upload-pack=evil'],
    }, signal))
    expect(invalid).toBeInstanceOf(GitPushTagError)
    expect((invalid as GitPushTagError).category).toBe('invalid-remote')
  })
})

describe('rename a local branch', () => {
  it('renames the current branch, keeps HEAD/index/files and preserves upstream and branch config', async () => {
    const repo = initRepo('rename-current')
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    writeFileSync(join(repo, 'untracked.txt'), 'local\n')
    git(repo, ['update-ref', 'refs/remotes/origin/main', head])
    git(repo, ['config', 'branch.main.remote', 'origin'])
    git(repo, ['config', 'branch.main.merge', 'refs/heads/main'])
    git(repo, ['config', 'remote.origin.url', 'https://example.com/repo.git'])
    git(repo, ['config', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*'])
    const index = readFileSync(join(repo, '.git', 'index'))
    const gitProcess = realSubprocess()

    const result = await renameBranch(gitProcess.ctx, repo, {
      ref: 'refs/heads/main', expectedHash: head, newBranchName: 'renamed',
    }, signal)

    expect(result).toMatchObject({
      oldRef: 'refs/heads/main', ref: 'refs/heads/renamed', branch: 'renamed',
      commitHash: head, head, wasCurrent: true, upstream: 'origin/main',
    })
    expect(git(repo, ['branch', '--show-current'])).toBe('renamed')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
    expect(git(repo, ['for-each-ref', '--format=%(upstream:short)', 'refs/heads/renamed'])).toBe('origin/main')
    expect(git(repo, ['config', '--get', 'branch.renamed.remote'])).toBe('origin')
    expect(git(repo, ['config', '--get', 'branch.renamed.merge'])).toBe('refs/heads/main')
    expect(git(repo, ['branch', '--list', 'main'])).toBe('')
    expect(git(repo, ['status', '--porcelain'])).toBe('?? untracked.txt')
    expect(readFileSync(join(repo, '.git', 'index')).equals(index)).toBe(true)
    expect(readFileSync(join(repo, 'file.txt'), 'utf8')).toBe('main\n')
    const renameCall = gitProcess.calls.find(argv => argv.includes('branch') && argv.includes('-m'))
    expect(renameCall?.slice(-5)).toEqual(['branch', '-m', '--', 'main', 'renamed'])
  })

  it('renames a non-current branch without changing HEAD and refuses collisions and moved tips', async () => {
    const repo = initRepo('rename-other')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['branch', 'topic', base])
    const head = commitFile(repo, 'file.txt', 'main\n', 'main')
    git(repo, ['branch', 'occupied-name', base])
    const gitProcess = realSubprocess()

    const collision = await rejected(renameBranch(gitProcess.ctx, repo, {
      ref: 'refs/heads/topic', expectedHash: base, newBranchName: 'occupied-name',
    }, signal))
    expect(collision).toBeInstanceOf(GitRenameBranchError)
    expect((collision as GitRenameBranchError).category).toBe('branch-exists')
    expect(git(repo, ['rev-parse', 'refs/heads/topic'])).toBe(base)
    expect(git(repo, ['rev-parse', 'refs/heads/occupied-name'])).toBe(base)

    const moved = await rejected(renameBranch(gitProcess.ctx, repo, {
      ref: 'refs/heads/topic', expectedHash: 'f'.repeat(40), newBranchName: 'topic-renamed',
    }, signal))
    expect((moved as GitRenameBranchError).category).toBe('branch-moved')
    expect(git(repo, ['rev-parse', 'refs/heads/topic'])).toBe(base)
    expect(git(repo, ['branch', '--list', 'topic-renamed'])).toBe('')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)

    const result = await renameBranch(gitProcess.ctx, repo, {
      ref: 'refs/heads/topic', expectedHash: base, newBranchName: 'topic-renamed',
    }, signal)
    expect(result).toMatchObject({
      oldRef: 'refs/heads/topic', ref: 'refs/heads/topic-renamed', branch: 'topic-renamed',
      commitHash: base, head, wasCurrent: false, upstream: null,
    })
    expect(git(repo, ['rev-parse', 'refs/heads/topic-renamed'])).toBe(base)
    expect(git(repo, ['branch', '--show-current'])).toBe('main')
    expect(git(repo, ['rev-parse', 'HEAD'])).toBe(head)
  })

  it('refuses a source branch checked out in another worktree before writing', async () => {
    const repo = initRepo('rename-worktree')
    const base = commitFile(repo, 'file.txt', 'base\n', 'base')
    git(repo, ['branch', 'shared', base])
    commitFile(repo, 'file.txt', 'main\n', 'main')
    const worktree = join(workspace, 'rename-worktree-occupant')
    git(repo, ['worktree', 'add', '-q', worktree, 'shared'])
    const gitProcess = realSubprocess()

    const error = await rejected(renameBranch(gitProcess.ctx, repo, {
      ref: 'refs/heads/shared', expectedHash: base, newBranchName: 'shared-renamed',
    }, signal))
    expect(error).toBeInstanceOf(GitRenameBranchError)
    expect((error as GitRenameBranchError).category).toBe('worktree-occupied')
    expect(git(repo, ['rev-parse', 'refs/heads/shared'])).toBe(base)
    expect(git(repo, ['branch', '--list', 'shared-renamed'])).toBe('')
    expect(git(worktree, ['branch', '--show-current'])).toBe('shared')
    expect(git(worktree, ['rev-parse', 'HEAD'])).toBe(base)
    expect(gitProcess.calls.some(argv => argv.includes('-m'))).toBe(false)

    git(repo, ['worktree', 'remove', '--force', worktree])
  })
})
