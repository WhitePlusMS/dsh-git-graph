import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import { afterEach, describe, expect, it } from 'vitest'
import { isRepositoryId, repositoryId } from '../src/domain.ts'
import { additionalDirectories } from '../src/session-directories.ts'
import { addRepository, checkoutLocalBranch, GitRepositoryAddError, GitSubmoduleUnavailableError, loadFile, loadGitGraph, loadRepositories, resolveRepository } from '../src/git.ts'

const signal = new AbortController().signal
const sandboxes: string[] = []

function git(cwd: string, args: string[]): string {
  const result = spawnSync('git', ['-c', 'protocol.file.allow=always', ...args], { cwd, encoding: 'utf8' })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout.trim()
}

function commit(cwd: string, message: string): string {
  git(cwd, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-q', '--allow-empty', '-m', message])
  return git(cwd, ['rev-parse', 'HEAD'])
}

function gitContext(): Context {
  const subprocess = {
    spawn(spec: SubprocessSpawnSpec) {
      const child = spawn(spec.argv[0]!, spec.argv.slice(1), {
        cwd: spec.cwd, env: { ...process.env, ...spec.env }, stdio: ['ignore', 'pipe', 'pipe'],
      })
      let out = ''
      let err = ''
      child.stdout.on('data', (chunk: Buffer) => { out += chunk.toString('utf8') })
      child.stderr.setEncoding('utf8').on('data', (chunk: string) => { err += chunk })
      const abort = () => child.kill()
      spec.signal?.addEventListener('abort', abort, { once: true })
      const done = new Promise((resolveDone, reject) => {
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

const ctx = gitContext()

function sandbox(): { readonly base: string; readonly workspace: string; readonly outside: string } {
  const base = mkdtempSync(join(tmpdir(), 'dsh-graph-repos-'))
  sandboxes.push(base)
  const workspace = join(base, 'workspace')
  const outside = join(base, 'outside')
  mkdirSync(workspace)
  mkdirSync(outside)
  return { base, workspace, outside }
}

function initRepo(path: string, label: string, content = `${label} main\n`): void {
  mkdirSync(path, { recursive: true })
  git(path, ['init', '-qb', 'main'])
  git(path, ['config', 'core.autocrlf', 'false'])
  writeFileSync(join(path, 'shared.txt'), content)
  git(path, ['add', 'shared.txt'])
  commit(path, `${label} main`)
}

function feature(repo: string, content: string): void {
  git(repo, ['switch', '-qc', 'feature'])
  writeFileSync(join(repo, 'shared.txt'), content)
  git(repo, ['add', 'shared.txt'])
  commit(repo, 'feature change')
  git(repo, ['switch', '-q', 'main'])
}

afterEach(() => {
  for (const base of sandboxes.splice(0)) rmSync(base, { recursive: true, force: true })
})

describe('workspace repository discovery and ownership', () => {
  it('uses only the current session environment and ignores older hosts', () => {
    const session = { id: 'mine', header: { cwd: '/main' } }
    const registry = {
      resolveBySession: (id: string) => id === 'mine' ? { defaultEnvironmentId: 'env' } : undefined,
      environments: { get: (id: string) => id === 'env'
        ? { resources: ['/main', '/other', '/other'].map(path => ({ kind: 'dir', path })) } : undefined },
    }
    const host = { get: (name: string) => name === 'workspaceRegistry' ? registry : undefined }
    expect(additionalDirectories({}, session)).toEqual([])
    expect(additionalDirectories({ get: () => ({}) }, session)).toEqual([])
    expect(additionalDirectories(host, session)).toEqual(['/other'])
    expect(additionalDirectories(host, { ...session, id: 'unknown' })).toEqual([])
  })

  it('separates same-named roots, handles reordering and refuses removed directories', async () => {
    const { workspace, outside } = sandbox()
    const a = join(outside, 'a', 'shared')
    const b = join(outside, 'b', 'shared')
    initRepo(workspace, 'primary')
    initRepo(a, 'first')
    initRepo(b, 'second')
    const query = { scanDepth: 0, added: [] }
    const list = await loadRepositories(ctx, workspace, query, signal, [a, b, a, workspace])
    expect(list.repositories).toHaveLength(3)
    const id = list.repositories.find(entry => entry.label === a)!.id!
    expect(isRepositoryId(id)).toBe(true)
    expect(isRepositoryId(id.replace(/:main$/, ':ws:../other'))).toBe(false)
    expect(await resolveRepository(ctx, workspace, id, signal, [b, a])).toBe(a)
    await expect(resolveRepository(ctx, workspace, id, signal, [b])).rejects.toThrow(GitSubmoduleUnavailableError)
    const nested = await loadRepositories(ctx, workspace, { ...query, scanDepth: 2 }, signal, [outside])
    const child = nested.repositories.find(entry => entry.label === b)!.id!
    expect(await resolveRepository(ctx, workspace, child, signal, [outside])).toBe(b)
    expect((await loadRepositories(ctx, workspace, query, signal)).repositories).toHaveLength(1)
  }, 60000)

  it('adds a nested repository, scans same-named siblings, and rejects junctions, subdirectories and duplicates', async () => {
    const { workspace, outside } = sandbox()
    const frontend = join(workspace, 'frontend', 'shared')
    const backend = join(workspace, 'backend', 'shared')
    initRepo(frontend, 'frontend')
    initRepo(backend, 'backend')
    initRepo(outside, 'outside')
    mkdirSync(join(frontend, 'src'))

    expect(await loadRepositories(ctx, workspace, { scanDepth: 0, added: [] }, signal)).toMatchObject({
      main: null, repositories: [],
    })

    const added = await addRepository(ctx, workspace, 'frontend/shared', signal)
    expect(added).toMatchObject({
      id: 'ws:frontend/shared', path: 'frontend/shared', kind: 'workspace', available: true, added: true,
    })

    const scan = await loadRepositories(ctx, workspace, { scanDepth: 2, added: ['frontend/shared'] }, signal)
    expect(Object.fromEntries(scan.repositories.map(repository => [repository.id, repository.added]))).toEqual({
      'ws:frontend/shared': true,
      'ws:backend/shared': false,
    })
    expect(scan.repositories.filter(repository => repository.id === added.id)).toHaveLength(1)

    const duplicate = await addRepository(ctx, workspace, 'frontend/shared', signal)
    expect(duplicate.id).toBe(added.id)
    await expect(addRepository(ctx, workspace, 'frontend/shared/./', signal)).rejects.toBeInstanceOf(GitRepositoryAddError)
    await expect(addRepository(ctx, workspace, 'frontend/shared/src', signal)).rejects.toMatchObject({ category: 'not-worktree-root' })
    await expect(addRepository(ctx, workspace, '../outside', signal)).rejects.toMatchObject({ category: 'invalid' })
    await expect(addRepository(ctx, workspace, outside, signal)).rejects.toMatchObject({ category: 'invalid' })

    symlinkSync(outside, join(workspace, 'escape'), 'junction')
    await expect(addRepository(ctx, workspace, 'escape', signal)).rejects.toMatchObject({ category: 'outside-workspace' })
    expect((await loadRepositories(ctx, workspace, { scanDepth: 2, added: [] }, signal)).repositories
      .some(repository => repository.path === 'escape')).toBe(false)
  })

  it('binds reads and checkout to the selected worktree across same-named branches', async () => {
    const { workspace } = sandbox()
    const frontend = join(workspace, 'frontend', 'shared')
    const backend = join(workspace, 'backend', 'shared')
    initRepo(frontend, 'frontend')
    initRepo(backend, 'backend')
    feature(frontend, 'frontend feature\n')
    feature(backend, 'backend feature\n')
    const frontRoot = await resolveRepository(ctx, workspace, 'ws:frontend/shared', signal)
    const backRoot = await resolveRepository(ctx, workspace, 'ws:backend/shared', signal)
    expect(frontRoot).not.toBe(backRoot)

    const frontHead = (await loadGitGraph(ctx, { path: frontRoot }, { signal })).head
    const backHead = (await loadGitGraph(ctx, { path: backRoot }, { signal })).head
    expect((await loadFile(ctx, frontRoot, { hash: frontHead!, path: 'shared.txt' }, signal)).text).toBe('frontend main\n')
    expect((await loadFile(ctx, backRoot, { hash: backHead!, path: 'shared.txt' }, signal)).text).toBe('backend main\n')

    const result = await checkoutLocalBranch(ctx, frontRoot, { ref: 'refs/heads/feature' }, signal)
    expect(result.branch).toBe('feature')
    expect(git(frontend, ['symbolic-ref', '--quiet', 'HEAD'])).toBe('refs/heads/feature')
    expect(git(backend, ['symbolic-ref', '--quiet', 'HEAD'])).toBe('refs/heads/main')
    expect(git(frontend, ['rev-parse', 'HEAD'])).toBe(git(frontend, ['rev-parse', 'feature']))
    expect(git(frontend, ['status', '--porcelain'])).toBe('')
    expect(git(backend, ['status', '--porcelain'])).toBe('')
    expect(readFileSync(join(frontend, 'shared.txt'), 'utf8')).toBe('frontend feature\n')
    expect(readFileSync(join(backend, 'shared.txt'), 'utf8')).toBe('backend main\n')

    rmSync(frontend, { recursive: true, force: true })
    await expect(resolveRepository(ctx, workspace, 'ws:frontend/shared', signal)).rejects.toBeInstanceOf(GitSubmoduleUnavailableError)
    await expect(resolveRepository(ctx, workspace, 'ws:backend/shared/src', signal)).rejects.toBeInstanceOf(GitSubmoduleUnavailableError)
  }, 20000)

  it('stops ordinary scanning inside the main worktree but still accepts an explicit nested repository', async () => {
    const { workspace } = sandbox()
    const nested = join(workspace, 'nested', 'shared')
    initRepo(workspace, 'root')
    initRepo(nested, 'nested')

    const scanned = await loadRepositories(ctx, workspace, { scanDepth: 2, added: [] }, signal)
    expect(scanned.main).toBe(realpathSync(workspace))
    expect(Object.fromEntries(scanned.repositories.map(repository => [repository.id ?? 'main', repository.available]))).toEqual({
      main: true,
    })

    const added = await addRepository(ctx, workspace, 'nested/shared', signal)
    expect(added).toMatchObject({
      id: 'ws:nested/shared', path: 'nested/shared', kind: 'workspace', available: true, added: true,
    })
    const listed = await loadRepositories(ctx, workspace, { scanDepth: 2, added: ['nested/shared'] }, signal)
    expect(Object.fromEntries(listed.repositories.map(repository => [repository.id ?? 'main', repository.available]))).toEqual({
      main: true,
      'ws:nested/shared': true,
    })
    expect(await resolveRepository(ctx, workspace, 'ws:nested/shared', signal)).toBe(realpathSync(nested))
  }, 20000)

  it('finds an initialized nested submodule, disables an uninitialized one, and leaves the parent clean', async () => {
    const { base, workspace } = sandbox()
    const leafSource = join(base, 'leaf-source')
    const middleSource = join(base, 'middle-source')
    const parent = join(workspace, 'parent')
    initRepo(leafSource, 'leaf')
    initRepo(middleSource, 'middle')
    git(middleSource, ['submodule', 'add', leafSource, 'modules/leaf'])
    git(middleSource, ['add', '-A'])
    commit(middleSource, 'middle declares leaf')
    initRepo(parent, 'parent')
    git(parent, ['submodule', 'add', middleSource, 'modules/middle'])
    git(parent, ['submodule', 'add', leafSource, 'modules/offline'])
    git(parent, ['add', '-A'])
    commit(parent, 'parent declares modules')
    git(parent, ['submodule', 'update', '--init', '--recursive'])
    git(parent, ['submodule', 'deinit', '-f', '--', 'modules/offline'])

    const listing = await loadRepositories(ctx, parent, { scanDepth: 0, added: [] }, signal)
    expect(Object.fromEntries(listing.repositories.map(repository => [repository.id ?? 'main', repository.available]))).toEqual({
      main: true,
      'sub:modules/middle': true,
      'sub:modules/offline': false,
      'ws:modules/middle/modules/leaf': true,
    })
    await expect(resolveRepository(ctx, parent, repositoryId('submodule', 'modules/offline'), signal)).rejects.toBeInstanceOf(GitSubmoduleUnavailableError)
    const leaf = await resolveRepository(ctx, parent, 'ws:modules/middle/modules/leaf', signal)
    expect((await loadGitGraph(ctx, { path: leaf }, { signal })).state).toBe('ready')
    expect(git(parent, ['status', '--porcelain'])).toBe('')
    expect(git(parent, ['submodule', 'status', '--recursive']).split(/\r?\n/u)
      .some(line => line.startsWith('-') && line.endsWith(' modules/offline'))).toBe(true)
  }, 30000)
})
