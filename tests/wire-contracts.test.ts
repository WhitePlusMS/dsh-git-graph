import { describe, expect, it } from 'vitest'
import type { InvocationDescriptor } from '@deepseek-ai/dsh-typert-protocol'
import { gitGraphHostDescriptors } from '../src/typert.host.ts'
import { gitGraphDescriptors } from '../src/typert.shared.ts'
import { MAX_BRANCH_FILTER } from '../src/domain.ts'

const hash = 'a'.repeat(40)
const other = 'b'.repeat(40)
const change = { type: 'T', oldPath: 'file', newPath: 'file', additions: 1, deletions: 1 }
const diff = { hash, path: 'file', oldPath: 'file', status: 'T', binary: false, additions: 1, deletions: 1, hunks: [] }
const snapshot = { path: '/repo', state: 'ready', branch: 'main', head: hash, remotes: [], branches: [{ name: 'main', kind: 'local', hash, isCurrent: true }], workingTree: { changed: true, summary: 'changed' }, commits: [], hasMore: false, searchTruncated: true }
const cases: ReadonlyArray<{ method: string; request: unknown; result: unknown }> = [
  {
    method: 'repositories',
    request: { scanDepth: 2, added: ['frontend/shared'] },
    result: {
      workspace: '/repo',
      main: '/repo',
      repositories: [
        { id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false },
        { id: 'sub:packages/子模块 lib', path: 'packages/子模块 lib', label: 'packages/子模块 lib', kind: 'submodule', available: true, added: false },
        { id: 'sub:tools/simulator', path: 'tools/simulator', label: 'tools/simulator', kind: 'submodule', available: false, added: false },
        { id: 'ws:frontend/shared', path: 'frontend/shared', label: 'frontend/shared', kind: 'workspace', available: true, added: true },
      ],
    },
  },
  {
    method: 'addRepository',
    request: { path: 'frontend/shared' },
    result: { repository: { id: 'ws:frontend/shared', path: 'frontend/shared', label: 'frontend/shared', kind: 'workspace', available: true, added: true } },
  },
  { method: 'read', request: { branches: ['refs/heads/main'], glob: ['ram[!a]'], locate: true }, result: snapshot },
  { method: 'avatars', request: { hashes: [hash], source: 'auto' }, result: { avatars: [{ email: 'a@example.com', provider: 'host', image: 'data:image/png;base64,AAAA', unavailable: false }] } },
  { method: 'readCommit', request: { hash }, result: { hash, parents: [], author: 'A', authorEmail: 'a@example.com', committer: 'A', committerEmail: 'a@example.com', timestamps: { authorDate: '', committerDate: '' }, signature: null, body: '', fileChanges: [change] } },
  { method: 'readFile', request: { hash, path: 'file' }, result: { hash, path: 'file', kind: 'text', text: '中文\n', size: 7, truncated: false } },
  { method: 'readFileDiff', request: { hash, path: 'file', baseHash: other }, result: diff },
  { method: 'watchRepository', request: {}, result: 1 },
  { method: 'readWorkingTree', request: {}, result: { changes: [change] } },
  { method: 'readWorkingTreeFile', request: { path: 'file' }, result: diff },
  { method: 'compare', request: { baseHash: other, targetHash: hash }, result: { baseHash: other, targetHash: hash, changes: [change] } },
  { method: 'metadata', request: {}, result: { tags: [], stashes: [], config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null } } },
  { method: 'workspace', request: {action:'status'}, result:{action:'status',undos:[],changes:[],head:'',branch:'',token:hash,message:''} },
  { method: 'remoteOperation', request: { action: 'fetch', name: null, prune: true, pruneTags: false },
    result: { remotes: [{ name: 'origin', url: 'example.git', pushUrl: null }], fetchAndPrune: false, fetchAndPruneTags: false, pushDefaults: [], stash: { spaceSubstitution: null, dropStash: true, popStash: true, branchFromStash: true, applyStash: true, copyName: true, copyHash: true, applyIndex: false, popIndex: false, save: true, includeUntracked: true }, replay: { cherryPick: true, revert: true, recordOrigin: false, noCommit: false }, merge: { noFastForward: false, squash: false, noCommit: false, local: true, remote: true, commit: true }, pullNoFastForward: false, pullSquash: false, showPullBranch: true, showPushBranch: true, forceFetch: false, showFetchIntoLocalBranch: true, prune: false, pruneTags: false } },
  { method: 'checkoutCommit', request: { hash }, result: { hash } },
  { method: 'checkout', request: { ref: 'refs/heads/feature' }, result: { ref: 'refs/heads/feature', branch: 'feature', head: hash, alreadyCurrent: false } },
  { method: 'trackingCheckout', request: { ref: 'refs/remotes/origin/feature', localBranch: 'tracking-feature', expectedHash: other, mode: 'create' }, result: { ref: 'refs/remotes/origin/feature', remoteHash: other, branch: 'tracking-feature', head: other, upstream: 'origin/feature', alreadyCurrent: false, created: true } },
  { method: 'createBranch', request: { commitHash: other, branchName: 'release/from-commit', checkout: true }, result: { ref: 'refs/heads/release/from-commit', branch: 'release/from-commit', commitHash: other, head: other, checkout: true, checkedOut: true } },
  { method: 'addTag', request: { commitHash: other, tagName: '发布/v1.0', annotated: true, message: '第一行\n第二行' }, result: { ref: 'refs/tags/发布/v1.0', name: '发布/v1.0', objectHash: hash, targetHash: other, annotated: true } },
  { method: 'deleteTag', request: { ref: 'refs/tags/v1', objectHash: hash, remote: null }, result: { ref: 'refs/tags/v1' } },
  { method: 'archiveTag', request: { ref: 'refs/tags/v1', objectHash: hash, format: 'tar' }, result: { base64: 'AAAA' } },
  { method: 'pushTag', request: { ref: 'refs/tags/发布/v1.0', objectHash: hash, remotes: ['origin', 'backup'] }, result: { ref: 'refs/tags/发布/v1.0', name: '发布/v1.0', objectHash: hash, remotes: [{ remote: 'origin', ok: true, reason: null }, { remote: 'backup', ok: false, reason: 'rejected' }] } },
  { method: 'renameBranch', request: { ref: 'refs/heads/feature', expectedHash: other, newBranchName: 'feature-renamed' }, result: { oldRef: 'refs/heads/feature', ref: 'refs/heads/feature-renamed', branch: 'feature-renamed', commitHash: other, head: other, wasCurrent: true, upstream: 'origin/feature' } },
]

function descriptor(list: readonly InvocationDescriptor[], method: string): InvocationDescriptor {
  const value = list.find(entry => entry.method === method)
  if (value === undefined) throw new Error(`Missing ${method}`)
  return value
}

describe('Host / Client contract parity', () => {
  for (const sample of cases) {
    it(`validates ${sample.method} through the actual request and result codecs`, () => {
      const host = descriptor(gitGraphHostDescriptors, sample.method)
      const client = descriptor(gitGraphDescriptors, sample.method)
      for (const invocation of [host, client]) {
        expect(invocation.cancellation).toEqual({ parameter: 'signal' })
        const request = invocation.parameters.find(parameter => parameter.wire === 'request')?.codec
        if (request?.mode !== 'strict' || invocation.result.mode !== 'strict') throw new Error('Strict codecs required')
        const repository = 'sub:packages/子模块 lib'
        const scoped = sample.method === 'watchRepository' || sample.method === 'readWorkingTree' || sample.method === 'metadata'
        const bare = sample.method === 'repositories' || sample.method === 'addRepository'
        const payload = bare ? sample.request : scoped ? { repository } : { repository, input: sample.request }
        expect(request.create().parse(payload)).toEqual(payload)
        expect(() => request.create().parse({ ...payload as object, unsupported: true })).toThrow()
        if (!bare) expect(() => request.create().parse(sample.request)).toThrow()
        if (!bare && !scoped) {
          expect(() => request.create().parse({ repository, input: { ...sample.request as object, unsupported: true } })).toThrow()
        }
        expect(invocation.result.encode?.(sample.result, () => null)).toEqual(sample.result)
        expect(invocation.result.decode?.(sample.result)).toEqual(sample.result)
        expect(() => invocation.result.mode === 'strict' && invocation.result.encode?.({ ...sample.result as object, unsupported: true }, () => null)).toThrow()
        expect(() => invocation.result.mode === 'strict' && invocation.result.decode?.({ ...sample.result as object, unsupported: true })).toThrow()
      }
    })
  }

  it('accepts only exact local branch refs at the checkout boundary', () => {
    for (const list of [gitGraphHostDescriptors, gitGraphDescriptors]) {
      const checkout = descriptor(list, 'checkout')
      const codec = checkout.parameters.find(parameter => parameter.wire === 'request')?.codec
      if (codec?.mode !== 'strict' || checkout.result.mode !== 'strict') throw new Error('Strict codecs required')
      for (const ref of ['refs/heads/feature', 'refs/heads/release/2026', 'refs/heads/Head', 'refs/heads/name]',
        'refs/heads/feature.LOCK', 'refs/heads/release./v1']) {
        expect(() => codec.create().parse({ repository: null, input: { ref } })).not.toThrow()
      }
      for (const ref of ['main', 'refs/remotes/origin/main', 'refs/tags/v1', 'refs/heads/../main', 'refs/heads/a b', 'refs/heads/topic.lock', 'refs/heads/',
        'refs/heads/-', 'refs/heads/@', 'refs/heads/HEAD']) {
        expect(() => codec.create().parse({ repository: null, input: { ref } })).toThrow()
      }
      expect(() => codec.create().parse({ repository: null, input: { ref: 'refs/heads/feature', cwd: '/other' } })).toThrow()
      expect(() => codec.create().parse({ repository: null, input: { ref: 'refs/heads/feature', command: 'switch' } })).toThrow()
      expect(() => checkout.result.mode === 'strict' && checkout.result.create().parse({ ref: 'refs/heads/feature', branch: 'main', head: hash, alreadyCurrent: false })).toThrow()
    }
  })

  it('validates tag names, annotation messages and exact rename identities on both faces', () => {
    for (const list of [gitGraphHostDescriptors, gitGraphDescriptors]) {
      const tagCodec = descriptor(list, 'addTag').parameters.find(parameter => parameter.wire === 'request')?.codec
      const renameCodec = descriptor(list, 'renameBranch').parameters.find(parameter => parameter.wire === 'request')?.codec
      if (tagCodec?.mode !== 'strict' || renameCodec?.mode !== 'strict') throw new Error('Strict codecs required')
      for (const tagName of ['v1', 'release/2026', '发布/v1.0', '@']) {
        expect(() => tagCodec.create().parse({ repository: null, input: { commitHash: hash, tagName, annotated: false } })).not.toThrow()
      }
      for (const tagName of ['', '-force', '--force', 'bad name', 'a..b', 'topic.lock', '.hidden', 'refs/tags/a b']) {
        expect(() => tagCodec.create().parse({ repository: null, input: { commitHash: hash, tagName, annotated: false } })).toThrow()
      }
      expect(() => tagCodec.create().parse({ repository: null, input: { commitHash: hash, tagName: 'v1', annotated: true } })).toThrow()
      expect(() => tagCodec.create().parse({ repository: null, input: { commitHash: hash, tagName: 'v1', annotated: true, message: 'line\nline' } })).not.toThrow()
      expect(() => tagCodec.create().parse({ repository: null, input: { commitHash: hash, tagName: 'v1', annotated: false, message: 'ignored' } })).not.toThrow()

      for (const ref of ['refs/heads/main', 'refs/heads/release/2026']) {
        expect(() => renameCodec.create().parse({ repository: null, input: { ref, expectedHash: hash, newBranchName: 'renamed' } })).not.toThrow()
      }
      for (const ref of ['main', 'refs/remotes/origin/main', 'refs/tags/v1', 'refs/heads/-bad']) {
        expect(() => renameCodec.create().parse({ repository: null, input: { ref, expectedHash: hash, newBranchName: 'renamed' } })).toThrow()
      }
      expect(() => renameCodec.create().parse({ repository: null, input: { ref: 'refs/heads/main', expectedHash: hash, newBranchName: '-bad' } })).toThrow()
      expect(() => renameCodec.create().parse({ repository: null, input: { ref: 'refs/heads/main', expectedHash: hash, newBranchName: 'renamed', force: true } })).toThrow()
    }
  })

  it('rejects incomplete snapshots and oversized filters on both faces', () => {
    for (const list of [gitGraphHostDescriptors, gitGraphDescriptors]) {
      const read = descriptor(list, 'read')
      const codec = read.parameters.find(parameter => parameter.wire === 'request')?.codec
      if (codec?.mode !== 'strict' || read.result.mode !== 'strict') throw new Error('Strict codecs required')
      for (const key of ['glob', 'branches']) expect(() => codec.create().parse({ repository: null, input: { [key]: Array(MAX_BRANCH_FILTER + 1).fill('main') } })).toThrow()
      expect(() => codec.create().parse({ repository: null, input: { path: '/other' } })).toThrow()
      for (const locate of [false, 'true', 1]) expect(() => codec.create().parse({ repository: null, input: { locate } })).toThrow()
      for (const key of ['branches', 'searchTruncated']) {
        const incomplete: Record<string, unknown> = { ...snapshot }
        delete incomplete[key]
        expect(() => read.result.mode === 'strict' && read.result.create().parse(incomplete)).toThrow()
      }
      const row = { hash, parents: [], author: '', email: '', date: '', committerDate: '', subject: '', refs: [], isHead: true }
      for (const invalid of [{ ...snapshot, state: 'not-git' }, { ...snapshot, head: other },
        { ...snapshot, commits: [row, row] }, { ...snapshot, commits: [{ ...row, isHead: false }] }]) {
        expect(() => read.result.mode === 'strict' && read.result.create().parse(invalid)).toThrow()
      }
    }
  })
})
