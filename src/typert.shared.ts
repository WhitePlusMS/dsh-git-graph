import { workspaceInput, workspaceResult, parseSpace } from './workspace-contract.ts'
import type { GitGraphRemoteAction, GitGraphRemoteSettings, GitGraphRemoteConfig } from './domain.ts'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { InvocationDescriptor, TypertSchema } from '@deepseek-ai/dsh-typert-protocol'
import type { GitGraphAddRepositoryRequest, GitGraphAddRepositoryResult, GitGraphAddTagRequest, GitGraphAddTagResult, GitGraphBranch, GitGraphBranchFocus, GitGraphCommitTarget, GitGraphCheckoutRequest, GitGraphCheckoutResult, GitGraphCommit, GitGraphCreateBranchRequest, GitGraphCreateBranchResult, GitGraphDiffLine, GitGraphFileDiff, GitGraphDeleteTagRequest, GitGraphArchiveTagRequest, GitGraphPushTagRequest, GitGraphDeleteTagResult, GitGraphArchiveTagResult, GitGraphPushTagResult, GitGraphQuery, GitGraphRef, GitGraphRenameBranchRequest, GitGraphRenameBranchResult, GitGraphRepositories, GitGraphRepositoriesRequest, GitGraphRepository, GitGraphRepositoryRequest, GitGraphRepositoryScope, GitGraphRepoState, GitGraphSnapshot, GitGraphSort, GitGraphTagConfig, GitGraphTrackingCheckoutRequest, GitGraphTrackingCheckoutResult } from './domain.ts'
import { isRepositoryId, isRepositoryPath, COMMIT_HASH_PATTERN, localBranchNameFromRef, localBranchRefFromName, MAX_ADDED_REPOSITORIES, MAX_AVATAR_BATCH, MAX_BRANCH_FILTER, MAX_COMMITS, MAX_PUSH_TAG_REMOTES, MAX_REPOSITORY_PATH_LENGTH, MAX_REPOSITORY_SCAN_DEPTH, remoteTrackingNameFromRef, stashOrdinalFromSelector, tagNameFromRef, tagRefFromName, validGitGraphSnapshot, WORKTREE_HASH } from './domain.ts'

// Namespace for this package's Remote contributions. It equals the npm package
// name: scripts/verify-package.mjs asserts TYPERT_REMOTE.package === manifest.name.
export const TYPERT_PACKAGE = '@whiteplusms/dsh-git-graph'
const SESSION_ID_TYPE = '@deepseek-ai/dsh-session/types#SessionId'

type WireObject = Record<string, unknown>

function fail(path: string, expected: string): never {
  throw new TypeError(`Git Graph Remote: ${path} must be ${expected}`)
}

function objectAt(value: unknown, path: string): WireObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'an object')
  return value as WireObject
}

function rejectUnknown(value: WireObject, allowed: readonly string[], path: string): void {
  const allowedSet = new Set(allowed)
  for (const key of Object.keys(value)) {
    if (!allowedSet.has(key)) fail(`${path}.${key}`, 'a supported field')
  }
}

function stringAt(value: unknown, path: string): string {
  if (typeof value !== 'string') fail(path, 'a string')
  return value
}

function booleanAt(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') fail(path, 'a boolean')
  return value
}

function integerAt(value: unknown, path: string, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || typeof value !== 'number' || value < min || value > max) {
    fail(path, `an integer from ${min} to ${max}`)
  }
  return value
}

function nullableStringAt(value: unknown, path: string): string | null {
  if (value === null) return null
  return stringAt(value, path)
}

function arrayAt(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) fail(path, 'an array')
  return value
}

function refKindAt(value: unknown, path: string): GitGraphRef['kind'] {
  const kind = stringAt(value, path)
  if (kind === 'head' || kind === 'remote' || kind === 'tag' || kind === 'stash') return kind
  fail(path, 'head, remote, tag, or stash')
}

function parseRef(value: unknown, path: string): GitGraphRef {
  const object = objectAt(value, path)
  rejectUnknown(object, ['kind', 'name'], path)
  return {
    kind: refKindAt(object.kind, `${path}.kind`),
    name: stringAt(object.name, `${path}.name`),
  }
}

function parseCommit(value: unknown, path: string): GitGraphCommit {
  const object = objectAt(value, path)
  rejectUnknown(object, ['hash', 'parents', 'author', 'email', 'date', 'committerDate', 'subject', 'body', 'refs', 'isHead', 'headAncestor'], path)
  return {
    hash: stringAt(object.hash, `${path}.hash`),
    parents: arrayAt(object.parents, `${path}.parents`).map((parent, index) => stringAt(parent, `${path}.parents[${index}]`)),
    author: stringAt(object.author, `${path}.author`),
    email: stringAt(object.email, `${path}.email`),
    date: stringAt(object.date, `${path}.date`),
    committerDate: stringAt(object.committerDate, `${path}.committerDate`),
    subject: stringAt(object.subject, `${path}.subject`),
    ...(Object.hasOwn(object, 'body') ? { body: stringAt(object.body, `${path}.body`) } : {}),
    refs: arrayAt(object.refs, `${path}.refs`).map((ref, index) => parseRef(ref, `${path}.refs[${index}]`)),
    ...(object.headAncestor === undefined ? {} : { headAncestor: booleanAt(object.headAncestor, path + '.headAncestor') }),
    isHead: booleanAt(object.isHead, `${path}.isHead`),
  }
}

function parseInput(value: unknown): GitGraphQuery {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['fileHistory', 'maxCommits', 'all', 'firstParent', 'glob', 'branches', 'hiddenRemotes', 'locate', 'search', 'reflog', 'sort', 'headAncestry'], '$')
  const result: { fileHistory?: { path: string; hash: string }; maxCommits?: number; all?: boolean; firstParent?: boolean; glob?: string[]; branches?: string[]; hiddenRemotes?: string[]; locate?: true; search?: string; reflog?: boolean; headAncestry?: boolean; sort?: GitGraphSort } = {}
  if (object.fileHistory !== undefined) {
    const file = objectAt(object.fileHistory, '$.fileHistory')
    rejectUnknown(file, ['path', 'hash'], '$.fileHistory')
    result.fileHistory = { path: stringAt(file.path, '$.fileHistory.path'), hash: hashStringAt(file.hash, '$.fileHistory.hash') }
  }
  if (Object.hasOwn(object, 'maxCommits')) result.maxCommits = integerAt(object.maxCommits, '$.maxCommits', 1, MAX_COMMITS)
  if (Object.hasOwn(object, 'all')) result.all = booleanAt(object.all, '$.all')
  if (Object.hasOwn(object, 'firstParent')) result.firstParent = booleanAt(object.firstParent, '$.firstParent')
  if (Object.hasOwn(object, 'glob')) {
    result.glob = arrayAt(object.glob, '$.glob').map((item, index) => stringAt(item, `$.glob[${index}]`))
    if (result.glob.length > MAX_BRANCH_FILTER) fail('$.glob', `at most ${MAX_BRANCH_FILTER} patterns`)
  }
  if (Object.hasOwn(object, 'hiddenRemotes')) result.hiddenRemotes = stringListAt(object.hiddenRemotes, '$.hiddenRemotes')
  if (Object.hasOwn(object, 'branches')) {
    const branches = arrayAt(object.branches, '$.branches').map((item, index) => stringAt(item, `$.branches[${index}]`))
    if (branches.length > MAX_BRANCH_FILTER) fail('$.branches', `at most ${MAX_BRANCH_FILTER} branch names`)
    result.branches = branches
  }
  if (Object.hasOwn(object, 'locate')) {
    if (object.locate !== true) fail('$.locate', 'the literal true')
    result.locate = true
  }
  if (Object.hasOwn(object, 'search')) result.search = stringAt(object.search, '$.search')
  if (Object.hasOwn(object, 'headAncestry')) result.headAncestry = booleanAt(object.headAncestry, '$.headAncestry')
  if (Object.hasOwn(object, 'reflog')) result.reflog = booleanAt(object.reflog, '$.reflog')
  if (Object.hasOwn(object, 'sort')) {
    const sort = stringAt(object.sort, '$.sort')
    if (sort !== 'date' && sort !== 'author-date' && sort !== 'topological') fail('$.sort', 'date, author-date, or topological')
    result.sort = sort
  }
  return result
}

function parseBranch(value: unknown, path: string): GitGraphBranch {
  const object = objectAt(value, path)
  rejectUnknown(object, ['name', 'hash', 'kind', 'isCurrent', 'aliases'], path)
  const kind = stringAt(object.kind, `${path}.kind`)
  if (kind !== 'local' && kind !== 'remote') fail(`${path}.kind`, 'local or remote')
  return {
    name: stringAt(object.name, `${path}.name`),
    hash: stringAt(object.hash, `${path}.hash`),
    kind,
    ...(object.aliases === undefined ? {} : { aliases: stringListAt(object.aliases, path + '.aliases') }),
    isCurrent: booleanAt(object.isCurrent, `${path}.isCurrent`),
  }
}

function parseFocus(value: unknown): GitGraphBranchFocus {
  const object = objectAt(value, '$.focus')
  rejectUnknown(object, ['ref', 'tip', 'search', 'glob'], '$.focus')
  return {
    ref: stringAt(object.ref, '$.focus.ref'),
    tip: nullableStringAt(object.tip, '$.focus.tip'),
    search: stringAt(object.search, '$.focus.search'),
    glob: arrayAt(object.glob, '$.focus.glob').map((pattern, index) => stringAt(pattern, `$.focus.glob[${index}]`)),
  }
}

function parseSnapshot(value: unknown): GitGraphSnapshot {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['path', 'state', 'branch', 'head', 'remotes', 'branches', 'workingTree', 'commits', 'hasMore', 'searchTruncated', 'focus'], '$')
  const workingTree = objectAt(object.workingTree, '$.workingTree')
  rejectUnknown(workingTree, ['changed', 'summary'], '$.workingTree')
  const state = stringAt(object.state, '$.state')
  if (state !== 'not-git' && state !== 'empty' && state !== 'ready') fail('$.state', 'not-git, empty, or ready')
  const snapshot: GitGraphSnapshot = {
    path: stringAt(object.path, '$.path'),
    state: state as GitGraphRepoState,
    branch: nullableStringAt(object.branch, '$.branch'),
    head: nullableStringAt(object.head, '$.head'),
    remotes: arrayAt(object.remotes, '$.remotes').map((remote, index) => stringAt(remote, `$.remotes[${index}]`)),
    branches: arrayAt(object.branches, '$.branches').map((branch, index) => parseBranch(branch, `$.branches[${index}]`)),
    workingTree: {
      changed: booleanAt(workingTree.changed, '$.workingTree.changed'),
      summary: stringAt(workingTree.summary, '$.workingTree.summary'),
    },
    commits: arrayAt(object.commits, '$.commits').map((commit, index) => parseCommit(commit, `$.commits[${index}]`)),
    hasMore: booleanAt(object.hasMore, '$.hasMore'),
    searchTruncated: booleanAt(object.searchTruncated, '$.searchTruncated'),
    ...(Object.hasOwn(object, 'focus') ? { focus: parseFocus(object.focus) } : {}),
  }
  if (!validGitGraphSnapshot(snapshot)) fail('$', 'consistent graph snapshot refs and commits')
  return snapshot
}

/** Strict wire schemas intentionally use only the Typert `.parse()` contract. */
export const gitGraphQuerySchema: TypertSchema<GitGraphQuery> = { parse: parseInput }
export const gitGraphSnapshotSchema: TypertSchema<GitGraphSnapshot> = { parse: parseSnapshot }
const sessionIdSchema: TypertSchema<SessionId> = { parse: value => stringAt(value, '$.agentId') as SessionId }

/* ------------------------------------------------------------------ *
 * On-demand detail DTO schemas (strict, parse-only).
 * ------------------------------------------------------------------ */

function hashStringAt(value: unknown, path: string): string {
  const text = stringAt(value, path)
  if (!COMMIT_HASH_PATTERN.test(text)) fail(path, 'a full 40- or 64-character commit hash')
  return text
}

/**
 * The Host validates UTF-8 from raw bytes. A valid replacement character is
 * ordinary text. Enforce the same result contract on both Typert faces.
 */
export function validFileText(value: Pick<import('./domain.ts').GitGraphFileContent, 'kind' | 'text' | 'truncated'>): boolean {
  return value.kind === 'text' ? value.text !== null && !value.text.includes('\u0000') && !value.truncated : value.text === null
}

function parseFileChange(value: unknown, path: string): import('./domain.ts').GitGraphFileChange {
  const object = objectAt(value, path)
  rejectUnknown(object, ['type', 'oldPath', 'newPath', 'additions', 'deletions'], path)
  const type = stringAt(object.type, `${path}.type`)
  if (type !== 'A' && type !== 'M' && type !== 'D' && type !== 'R' && type !== 'T' && type !== 'U') {
    fail(`${path}.type`, 'A, M, D, R, T, or U')
  }
  return {
    type,
    oldPath: stringAt(object.oldPath, `${path}.oldPath`),
    newPath: stringAt(object.newPath, `${path}.newPath`),
    additions: nullableIntAt(object.additions, `${path}.additions`),
    deletions: nullableIntAt(object.deletions, `${path}.deletions`),
  }
}

function nullableIntAt(value: unknown, path: string): number | null {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) fail(path, 'a non-negative integer or null')
  return value
}

function parseSignature(value: unknown, path: string): import('./domain.ts').GitGraphSignature | null {
  if (value === null) return null
  const object = objectAt(value, path)
  rejectUnknown(object, ['status', 'key', 'signer'], path)
  const status = stringAt(object.status, `${path}.status`)
  if (!/^[GUXRYEB]$/u.test(status)) fail(`${path}.status`, 'G, U, X, Y, R, E, or B')
  return {
    status: status as import('./domain.ts').GitGraphSignature['status'],
    key: nullableStringAt(object.key, `${path}.key`),
    signer: nullableStringAt(object.signer, `${path}.signer`),
  }
}

function parseCommitDetails(value: unknown): import('./domain.ts').GitGraphCommitDetails {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'parents', 'author', 'authorEmail', 'committer', 'committerEmail', 'timestamps', 'signature', 'body', 'fileChanges', 'inspection'], '$')
  const timestamps = objectAt(object.timestamps, '$.timestamps')
  rejectUnknown(timestamps, ['authorDate', 'committerDate'], '$.timestamps')
  return {
    hash: stringAt(object.hash, '$.hash'),
    parents: arrayAt(object.parents, '$.parents').map((parent, index) => stringAt(parent, `$.parents[${index}]`)),
    author: stringAt(object.author, '$.author'),
    authorEmail: stringAt(object.authorEmail, '$.authorEmail'),
    committer: stringAt(object.committer, '$.committer'),
    committerEmail: stringAt(object.committerEmail, '$.committerEmail'),
    timestamps: {
      authorDate: stringAt(timestamps.authorDate, '$.timestamps.authorDate'),
      committerDate: stringAt(timestamps.committerDate, '$.timestamps.committerDate'),
    },
    signature: parseSignature(object.signature, '$.signature'),
    body: stringAt(object.body, '$.body'),
    fileChanges: arrayAt(object.fileChanges, '$.fileChanges').map((entry, index) => parseFileChange(entry, `$.fileChanges[${index}]`)),
    ...(Object.hasOwn(object, 'inspection') ? { inspection: parseInspection(object.inspection) } : {}),
  }
}

function parseCommitRequest(value: unknown): import('./domain.ts').GitGraphCommitRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'relationsOnly'], '$')
  return {
    hash: hashStringAt(object.hash, '$.hash'),
    ...(object.relationsOnly === undefined ? {} : { relationsOnly: booleanAt(object.relationsOnly, '$.relationsOnly') }),
  }
}

function parseFileRequest(value: unknown): import('./domain.ts').GitGraphFileRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'path'], '$')
  const hash = stringAt(object.hash, '$.hash')
  if (hash !== WORKTREE_HASH && !COMMIT_HASH_PATTERN.test(hash)) fail('$.hash', 'a full 40- or 64-character commit hash or WORKTREE')
  return { hash, path: stringAt(object.path, '$.path') }
}

/** File diffs accept an explicit base; blob reads remain hash/path-only. */
function parseFileDiffRequest(value: unknown): import('./domain.ts').GitGraphFileDiffRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'path', 'baseHash', 'contextLines','whitespace'], '$')
  return {
    ...(object.whitespace === undefined ? {} : {whitespace:parseSpace(object.whitespace)}),
    ...(object.contextLines === undefined ? {} : { contextLines: integerAt(object.contextLines, '$.contextLines', 3, 500) }),
    hash: hashStringAt(object.hash, '$.hash'),
    path: stringAt(object.path, '$.path'),
    ...(object.baseHash === undefined ? {} : { baseHash: hashStringAt(object.baseHash, '$.baseHash') }),
  }
}

function parseCompareRequest(value: unknown): import('./domain.ts').GitGraphCompareRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['baseHash', 'targetHash'], '$')
  const targetHash = stringAt(object.targetHash, '$.targetHash')
  if (targetHash !== WORKTREE_HASH && !COMMIT_HASH_PATTERN.test(targetHash)) {
    fail('$.targetHash', 'a full commit hash or WORKTREE')
  }
  return { baseHash: hashStringAt(object.baseHash, '$.baseHash'), targetHash }
}

function parseFileContent(value: unknown): import('./domain.ts').GitGraphFileContent {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'path', 'kind', 'text', 'size', 'truncated'], '$')
  const kind = stringAt(object.kind, '$.kind')
  if (kind !== 'text' && kind !== 'binary') fail('$.kind', 'text or binary')
  const text = object.text === null ? null : stringAt(object.text, '$.text')
  const truncated = booleanAt(object.truncated, '$.truncated')
  if (!validFileText({ kind, text, truncated })) fail('$.text', 'text content consistent with kind and truncation')
  return {
    hash: stringAt(object.hash, '$.hash'),
    path: stringAt(object.path, '$.path'),
    kind,
    text,
    size: integerAt(object.size, '$.size', 0, Number.MAX_SAFE_INTEGER),
    truncated,
  }
}

function parseDiffLine(value: unknown, path: string): GitGraphDiffLine {
  const object = objectAt(value, path)
  rejectUnknown(object, ['type', 'content', 'oldLine', 'newLine'], path)
  const type = stringAt(object.type, `${path}.type`)
  if (type !== 'context' && type !== 'added' && type !== 'removed') fail(`${path}.type`, 'context, added, or removed')
  return {
    type,
    content: stringAt(object.content, `${path}.content`),
    oldLine: nullableIntAt(object.oldLine, `${path}.oldLine`),
    newLine: nullableIntAt(object.newLine, `${path}.newLine`),
  }
}

function parseFileDiff(value: unknown): GitGraphFileDiff {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'path', 'oldPath', 'status', 'binary', 'additions', 'deletions', 'hunks'], '$')
  const status = stringAt(object.status, '$.status')
  if (status !== 'A' && status !== 'M' && status !== 'D' && status !== 'R' && status !== 'T' && status !== 'U') fail('$.status', 'A, M, D, R, T, or U')
  return {
    hash: stringAt(object.hash, '$.hash'),
    path: stringAt(object.path, '$.path'),
    oldPath: stringAt(object.oldPath, '$.oldPath'),
    status,
    binary: booleanAt(object.binary, '$.binary'),
    additions: integerAt(object.additions, '$.additions', 0, Number.MAX_SAFE_INTEGER),
    deletions: integerAt(object.deletions, '$.deletions', 0, Number.MAX_SAFE_INTEGER),
    hunks: arrayAt(object.hunks, '$.hunks').map((entry, index) => {
      const path = `$.hunks[${index}]`
      const hunk = objectAt(entry, path)
      rejectUnknown(hunk, ['header', 'lines'], path)
      return { header: stringAt(hunk.header, `${path}.header`),
        lines: arrayAt(hunk.lines, `${path}.lines`).map((line, lineIndex) => parseDiffLine(line, `${path}.lines[${lineIndex}]`)) }
    }),
  }
}

function parseWorkingTreeChanges(value: unknown): import('./domain.ts').GitGraphWorkingTreeChanges {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['changes'], '$')
  return {
    changes: arrayAt(object.changes, '$.changes').map((entry, index) => parseFileChange(entry, `$.changes[${index}]`)),
  }
}

function parseWorkingTreeFileRequest(value: unknown): import('./domain.ts').GitGraphWorkingTreeFileRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['path', 'baseHash', 'oldPath', 'contextLines','whitespace'], '$')
  return {
    ...(object.whitespace === undefined ? {} : {whitespace:parseSpace(object.whitespace)}),
    ...(object.contextLines === undefined ? {} : { contextLines: integerAt(object.contextLines, '$.contextLines', 3, 500) }),
    path: stringAt(object.path, '$.path'),
    ...(object.baseHash === undefined ? {} : { baseHash: hashStringAt(object.baseHash, '$.baseHash') }),
    ...(object.oldPath === undefined ? {} : { oldPath: stringAt(object.oldPath, '$.oldPath') }),
  }
}

function stringListAt(value: unknown, path: string): string[] {
  return arrayAt(value, path).map((entry, index) => stringAt(entry, `${path}[${index}]`))
}

function parseInspection(value: unknown): import('./domain.ts').GitGraphCommitInspection {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['hash', 'commit', 'rows', 'parents', 'children', 'head', 'branches', 'tags', 'stashes', 'shallow', 'complete', 'unreachable'], '$')
  return {
    hash: stringAt(object.hash, '$.hash'),
    commit: parseCommit(object.commit, '$.commit'),
    rows: arrayAt(object.rows, '$.rows').map((entry, index) => parseCommit(entry, `$.rows[${index}]`)),
    parents: stringListAt(object.parents, '$.parents'),
    children: stringListAt(object.children, '$.children'),
    head: booleanAt(object.head, '$.head'),
    branches: stringListAt(object.branches, '$.branches'),
    tags: stringListAt(object.tags, '$.tags'),
    stashes: stringListAt(object.stashes, '$.stashes'),
    shallow: booleanAt(object.shallow, '$.shallow'),
    complete: booleanAt(object.complete, '$.complete'),
    unreachable: booleanAt(object.unreachable, '$.unreachable'),
  }
}

function parseCompareResult(value: unknown): import('./domain.ts').GitGraphCompareResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['baseHash', 'targetHash', 'changes'], '$')
  return {
    baseHash: stringAt(object.baseHash, '$.baseHash'),
    targetHash: stringAt(object.targetHash, '$.targetHash'),
    changes: arrayAt(object.changes, '$.changes').map((entry, index) => parseFileChange(entry, `$.changes[${index}]`)),
  }
}

function remoteConfig(value: unknown): GitGraphRemoteConfig {
  const o = objectAt(value, 'remote')
  rejectUnknown(o, ['name', 'url', 'pushUrl'], 'remote')
  return { name: stringAt(o.name, 'name'), url: nullableStringAt(o.url, 'url'), pushUrl: nullableStringAt(o.pushUrl, 'pushUrl') }
}
function stashTarget(o: WireObject) {
  const selector = stringAt(o.selector, 'selector')
  if (stashOrdinalFromSelector(selector) === null) return fail('selector', 'an exact stash reflog selector')
  return { selector, hash: hashStringAt(o.hash, 'hash') }
}
const remoteActionSchema: TypertSchema<GitGraphRemoteAction> = { parse(value) {
  const o = objectAt(value, '$')
  const action = o.action
  switch (action) {
    case 'list':
      rejectUnknown(o, ['action'], '$')
      return { action }
    case 'add':
      rejectUnknown(o, ['action', 'remote', 'fetch'], '$')
      return { action, remote: remoteConfig(o.remote), fetch: booleanAt(o.fetch, 'fetch') }
    case 'edit':
      rejectUnknown(o, ['action', 'remote', 'previous'], '$')
      return { action, remote: remoteConfig(o.remote), previous: remoteConfig(o.previous) }
    case 'prune': case 'remove':
      rejectUnknown(o, ['action', 'name'], '$')
      return { action, name: stringAt(o.name, 'name') }
    case 'dropStash':
      rejectUnknown(o, ['action', 'selector', 'hash'], '$')
      return { action, ...stashTarget(o) }
    case 'branchFromStash': {
      rejectUnknown(o, ['action', 'selector', 'hash', 'branch'], '$')
      const branch = stringAt(o.branch, 'branch')
      if (!localBranchRefFromName(branch)) return fail('branch', 'a valid branch name')
      return { action, ...stashTarget(o), branch }
    }
    case 'popStash':
    case 'applyStash':
      rejectUnknown(o, ['action', 'selector', 'hash', 'reinstateIndex'], '$')
      return { action, ...stashTarget(o), reinstateIndex: booleanAt(o.reinstateIndex, 'reinstateIndex') }
    case 'pushStash':
      rejectUnknown(o, ['action', 'message', 'includeUntracked'], '$')
      return { action, message: stringAt(o.message, 'message'), includeUntracked: booleanAt(o.includeUntracked, 'includeUntracked') }
    case 'cherryPick':
    case 'revert': {
      rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'commitHash', 'parentIndex', ...(action === 'cherryPick' ? ['recordOrigin', 'noCommit'] : [])], '$')
      const target = { ...mergeDestination(o), commitHash: hashStringAt(o.commitHash, 'commitHash'), parentIndex: integerAt(o.parentIndex, 'parentIndex', 0, Number.MAX_SAFE_INTEGER) }
      return action === 'revert' ? { action, ...target } : { action, ...target, recordOrigin: booleanAt(o.recordOrigin, 'recordOrigin'), noCommit: booleanAt(o.noCommit, 'noCommit') }
    }
    case 'recoverReplay': {
      rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'commitHash', 'kind', 'step'], '$')
      if (o.step !== 'continue' && o.step !== 'skip' && o.step !== 'abort') return fail('step', 'continue, skip or abort')
      return { action, ...mergeDestination(o), commitHash: hashStringAt(o.commitHash, 'commitHash'), kind: replayKind(o.kind), step: o.step }
    }
    case 'continueMerge':
    case 'abortMerge':
      rejectUnknown(o, ['action', 'currentBranch', 'expectedHead', 'mergeHead'], '$')
      return { action, ...mergeDestination(o), mergeHead: hashStringAt(o.mergeHead, 'mergeHead') }
    case 'merge': {
      rejectUnknown(o, ['action', 'source', 'sourceHash', 'currentBranch', 'expectedHead', 'createNewCommit', 'squash', 'noCommit'], '$')
      const source = stringAt(o.source, 'source'), sourceHash = hashStringAt(o.sourceHash, 'sourceHash')
      if (source !== sourceHash && !localBranchNameFromRef(source) && !remoteTrackingNameFromRef(source)) return fail('source', 'a branch ref or the selected commit')
      return { action, ...mergeDestination(o), source, sourceHash, createNewCommit: booleanAt(o.createNewCommit, 'createNewCommit'),
        squash: booleanAt(o.squash, 'squash'), noCommit: booleanAt(o.noCommit, 'noCommit') }
    }
    case 'pullBranch': {
      rejectUnknown(o, ['action', 'name', 'branch', 'currentBranch', 'expectedHead', 'createNewCommit', 'squash'], '$')
      const branch = stringAt(o.branch, 'branch'), currentBranch = nullableStringAt(o.currentBranch, 'currentBranch')
      if (!localBranchRefFromName(branch) || (currentBranch !== null && !localBranchRefFromName(currentBranch))) return fail('branch', 'a valid branch name')
      return { action, name: stringAt(o.name, 'name'), branch, currentBranch, expectedHead: hashStringAt(o.expectedHead, 'expectedHead'),
        createNewCommit: booleanAt(o.createNewCommit, 'createNewCommit'), squash: booleanAt(o.squash, 'squash') }
    }
    case 'pushBranch': {
      rejectUnknown(o, ['action', 'branch', 'expectedLocalHash', 'remotes', 'setUpstream'], '$')
      const branch = stringAt(o.branch, 'branch')
      if (localBranchRefFromName(branch) === null) return fail('branch', 'a valid local branch name')
      return { action, branch, expectedLocalHash: hashStringAt(o.expectedLocalHash, 'expectedLocalHash'),
        remotes: arrayAt(o.remotes, 'remotes').map(value => stringAt(value, 'remote')), setUpstream: booleanAt(o.setUpstream, 'setUpstream') }
    }
    case 'fetchBranch': {
      rejectUnknown(o, ['action', 'name', 'branch', 'expectedLocalHash', 'force'], '$')
      const branch = stringAt(o.branch, 'branch')
      if (localBranchRefFromName(branch) === null) return fail('branch', 'a valid local branch name')
      return { action, name: stringAt(o.name, 'name'), branch, expectedLocalHash: hashStringAt(o.expectedLocalHash, 'expectedLocalHash'), force: booleanAt(o.force, 'force') }
    }
    case 'fetch':
      rejectUnknown(o, ['action', 'name', 'prune', 'pruneTags'], '$')
      return { action, name: nullableStringAt(o.name, 'name'), prune: booleanAt(o.prune, 'prune'), pruneTags: booleanAt(o.pruneTags, 'pruneTags') }
    default: return fail('action', 'a remote operation')
  }
} }
function replayKind(value: unknown) {
  if (value === 'revert' || value === 'cherryPick') return value
  return fail('kind', 'revert or cherryPick')
}
function mergeDestination(o: WireObject) {
  const currentBranch = nullableStringAt(o.currentBranch, 'currentBranch')
  if (currentBranch !== null && !localBranchRefFromName(currentBranch)) return fail('currentBranch', 'a valid local branch')
  return { currentBranch, expectedHead: hashStringAt(o.expectedHead, 'expectedHead') }
}
const remoteSettingsSchema: TypertSchema<GitGraphRemoteSettings> = { parse(value) {
  const o = objectAt(value, '$')
  rejectUnknown(o, ['remotes', 'fetchAndPrune', 'fetchAndPruneTags', 'prune', 'pruneTags', 'forceFetch', 'showFetchIntoLocalBranch', 'pushDefaults', 'showPushBranch', 'showPullBranch', 'pullNoFastForward', 'pullSquash', 'pullResult', 'merge', 'activeMerge', 'mergeResult', 'replay', 'activeReplay', 'stash'], '$')
  const pushDefaults = arrayAt(o.pushDefaults, 'pushDefaults').map(value => {
    const item = objectAt(value, 'pushDefault')
    rejectUnknown(item, ['branch', 'remote'], 'pushDefault')
    return { branch: nullableStringAt(item.branch, 'branch'), remote: stringAt(item.remote, 'remote') }
  })
  const stashFlags = objectAt(o.stash, 'stash')
  rejectUnknown(stashFlags, ['spaceSubstitution', 'applyStash', 'copyName', 'dropStash', 'popStash', 'branchFromStash', 'copyHash', 'applyIndex', 'popIndex', 'save', 'includeUntracked'], 'stash')
  const spaceSubstitution = nullableStringAt(stashFlags.spaceSubstitution, 'spaceSubstitution')
  if (spaceSubstitution !== null && spaceSubstitution !== '-' && spaceSubstitution !== '_') return fail('spaceSubstitution', 'hyphen, underscore or null')
  const stash: GitGraphRemoteSettings['stash'] = {
    spaceSubstitution,
    branchFromStash: booleanAt(stashFlags.branchFromStash, 'branchFromStash'),
    popStash: booleanAt(stashFlags.popStash, 'popStash'),
    dropStash: booleanAt(stashFlags.dropStash, 'dropStash'),
    applyStash: booleanAt(stashFlags.applyStash, 'applyStash'), copyName: booleanAt(stashFlags.copyName, 'copyName'),
    popIndex: booleanAt(stashFlags.popIndex, 'popIndex'),
    copyHash: booleanAt(stashFlags.copyHash, 'copyHash'), applyIndex: booleanAt(stashFlags.applyIndex, 'applyIndex'),
    save: booleanAt(stashFlags.save, 'save'), includeUntracked: booleanAt(stashFlags.includeUntracked, 'includeUntracked') }
  const flags = objectAt(o.replay, 'replay')
  rejectUnknown(flags, ['cherryPick', 'revert', 'recordOrigin', 'noCommit'], 'replay')
  const replay = { cherryPick: booleanAt(flags.cherryPick, 'cherryPick'), revert: booleanAt(flags.revert, 'revert'),
    recordOrigin: booleanAt(flags.recordOrigin, 'recordOrigin'), noCommit: booleanAt(flags.noCommit, 'noCommit') }
  const seq = o.activeReplay === undefined ? undefined : objectAt(o.activeReplay, 'activeReplay')
  if (seq) rejectUnknown(seq, ['kind', 'commitHash', 'expectedHead', 'currentBranch', 'conflicts'], 'activeReplay')
  const m = objectAt(o.merge, 'merge')
  rejectUnknown(m, ['noFastForward', 'squash', 'noCommit', 'local', 'remote', 'commit'], 'merge')
  const merge = { noFastForward: booleanAt(m.noFastForward, 'noFastForward'), squash: booleanAt(m.squash, 'squash'), noCommit: booleanAt(m.noCommit, 'noCommit'),
    local: booleanAt(m.local, 'local'), remote: booleanAt(m.remote, 'remote'), commit: booleanAt(m.commit, 'commit') }
  const active = o.activeMerge === undefined ? undefined : objectAt(o.activeMerge, 'activeMerge')
  if (active) rejectUnknown(active, ['currentBranch', 'expectedHead', 'mergeHead', 'conflicts'], 'activeMerge')
  const result = o.mergeResult
  if (result !== undefined && result !== 'merged' && result !== 'unchanged' && result !== 'staged') return fail('mergeResult', 'a merge outcome')
  const pull = o.pullResult === undefined ? undefined : objectAt(o.pullResult, 'pullResult')
  if (pull) rejectUnknown(pull, ['before', 'after'], 'pullResult')
  return { stash, replay, ...(seq ? { activeReplay: { ...mergeDestination(seq), commitHash: hashStringAt(seq.commitHash, 'commitHash'), kind: replayKind(seq.kind), conflicts: booleanAt(seq.conflicts, 'conflicts') } } : {}), merge, ...(result ? { mergeResult: result } : {}), ...(active ? { activeMerge: { ...mergeDestination(active), mergeHead: hashStringAt(active.mergeHead, 'mergeHead'), conflicts: booleanAt(active.conflicts, 'conflicts') } } : {}),
    ...(pull ? { pullResult: { before: hashStringAt(pull.before, 'before'), after: hashStringAt(pull.after, 'after') } } : {}),
    pullNoFastForward: booleanAt(o.pullNoFastForward, 'pullNoFastForward'), pullSquash: booleanAt(o.pullSquash, 'pullSquash'),
    showPullBranch: booleanAt(o.showPullBranch, 'showPullBranch'), pushDefaults, showPushBranch: booleanAt(o.showPushBranch, 'showPushBranch'), forceFetch: booleanAt(o.forceFetch, 'forceFetch'), showFetchIntoLocalBranch: booleanAt(o.showFetchIntoLocalBranch, 'showFetchIntoLocalBranch'), remotes: arrayAt(o.remotes, 'remotes').map(remoteConfig),
    fetchAndPrune: booleanAt(o.fetchAndPrune, 'fetchAndPrune'), fetchAndPruneTags: booleanAt(o.fetchAndPruneTags, 'fetchAndPruneTags'),
    prune: booleanAt(o.prune, 'prune'), pruneTags: booleanAt(o.pruneTags, 'pruneTags') }
} }

const gitGraphCommitTargetSchema: TypertSchema<GitGraphCommitTarget> = { parse(value) {
  const input = objectAt(value, '$')
  rejectUnknown(input, ['hash'], '$')
  return { hash: hashStringAt(input.hash, '$.hash') }
} }

function parseCheckoutRequest(value: unknown): GitGraphCheckoutRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (localBranchNameFromRef(ref) === null) fail('$.ref', 'a valid full refs/heads/... branch ref')
  return { ref }
}

function parseCheckoutResult(value: unknown): GitGraphCheckoutResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'branch', 'head', 'alreadyCurrent'], '$')
  const ref = stringAt(object.ref, '$.ref')
  const name = localBranchNameFromRef(ref)
  if (name === null) fail('$.ref', 'a valid full refs/heads/... branch ref')
  const branch = stringAt(object.branch, '$.branch')
  if (branch !== name) fail('$.branch', 'the short name of $.ref')
  return {
    ref,
    branch,
    head: hashStringAt(object.head, '$.head'),
    alreadyCurrent: booleanAt(object.alreadyCurrent, '$.alreadyCurrent'),
  }
}

export const gitGraphCommitRequestSchema: TypertSchema<import('./domain.ts').GitGraphCommitRequest> = { parse: parseCommitRequest }
export const gitGraphCommitDetailsSchema: TypertSchema<import('./domain.ts').GitGraphCommitDetails> = { parse: parseCommitDetails }
export const gitGraphFileRequestSchema: TypertSchema<import('./domain.ts').GitGraphFileRequest> = { parse: parseFileRequest }
export const gitGraphFileDiffRequestSchema: TypertSchema<import('./domain.ts').GitGraphFileDiffRequest> = { parse: parseFileDiffRequest }
export const gitGraphFileContentSchema: TypertSchema<import('./domain.ts').GitGraphFileContent> = { parse: parseFileContent }
export const gitGraphFileDiffSchema: TypertSchema<GitGraphFileDiff> = { parse: parseFileDiff }
export const gitGraphWorkingTreeChangesSchema: TypertSchema<import('./domain.ts').GitGraphWorkingTreeChanges> = { parse: parseWorkingTreeChanges }
export const gitGraphWorkingTreeFileRequestSchema: TypertSchema<import('./domain.ts').GitGraphWorkingTreeFileRequest> = { parse: parseWorkingTreeFileRequest }
export const gitGraphCompareRequestSchema: TypertSchema<import('./domain.ts').GitGraphCompareRequest> = { parse: parseCompareRequest }
export const gitGraphCompareResultSchema: TypertSchema<import('./domain.ts').GitGraphCompareResult> = { parse: parseCompareResult }
export const gitGraphCheckoutRequestSchema: TypertSchema<GitGraphCheckoutRequest> = { parse: parseCheckoutRequest }
export const gitGraphCheckoutResultSchema: TypertSchema<GitGraphCheckoutResult> = { parse: parseCheckoutResult }

function parseCreateBranchRequest(value: unknown): GitGraphCreateBranchRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['commitHash', 'branchName', 'checkout'], '$')
  const branchName = stringAt(object.branchName, '$.branchName')
  if (localBranchRefFromName(branchName) === null) fail('$.branchName', 'a valid short local branch name')
  return {
    commitHash: hashStringAt(object.commitHash, '$.commitHash'),
    branchName,
    checkout: booleanAt(object.checkout, '$.checkout'),
  }
}

function parseCreateBranchResult(value: unknown): GitGraphCreateBranchResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'branch', 'commitHash', 'head', 'checkout', 'checkedOut'], '$')
  const ref = stringAt(object.ref, '$.ref')
  const branch = localBranchNameFromRef(ref)
  if (branch === null || stringAt(object.branch, '$.branch') !== branch) {
    fail('$.branch', 'the short name of $.ref')
  }
  const checkout = booleanAt(object.checkout, '$.checkout')
  const checkedOut = booleanAt(object.checkedOut, '$.checkedOut')
  if (checkedOut && !checkout) fail('$.checkedOut', 'false when checkout was not requested')
  return {
    ref,
    branch,
    commitHash: hashStringAt(object.commitHash, '$.commitHash'),
    head: object.head === null ? null : hashStringAt(object.head, '$.head'),
    checkout,
    checkedOut,
  }
}

export const gitGraphCreateBranchRequestSchema: TypertSchema<GitGraphCreateBranchRequest> = { parse: parseCreateBranchRequest }
export const gitGraphCreateBranchResultSchema: TypertSchema<GitGraphCreateBranchResult> = { parse: parseCreateBranchResult }

function parseAddTagRequest(value: unknown): GitGraphAddTagRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['commitHash', 'tagName', 'annotated', 'message', 'force', 'expectedObjectHash'], '$')
  const tagName = stringAt(object.tagName, '$.tagName')
  if (tagRefFromName(tagName) === null) fail('$.tagName', 'a valid short tag name')
  const annotated = booleanAt(object.annotated, '$.annotated')
  if (annotated) stringAt(object.message, '$.message')
  else if (Object.hasOwn(object, 'message')) stringAt(object.message, '$.message')
  const force = Object.hasOwn(object, 'force') ? booleanAt(object.force, '$.force') : undefined
  const expectedObjectHash = Object.hasOwn(object, 'expectedObjectHash')
    ? hashStringAt(object.expectedObjectHash, '$.expectedObjectHash') : undefined
  if (force === true && expectedObjectHash === undefined) fail('$.expectedObjectHash', 'required when force is true')
  return {
    commitHash: hashStringAt(object.commitHash, '$.commitHash'),
    tagName,
    annotated,
    ...(Object.hasOwn(object, 'message') ? { message: stringAt(object.message, '$.message') } : {}),
    ...(force === undefined ? {} : { force }),
    ...(expectedObjectHash === undefined ? {} : { expectedObjectHash }),
  }
}

function parseAddTagResult(value: unknown): GitGraphAddTagResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'name', 'objectHash', 'targetHash', 'annotated'], '$')
  const ref = stringAt(object.ref, '$.ref')
  const name = tagNameFromRef(ref)
  if (name === null || stringAt(object.name, '$.name') !== name) fail('$.name', 'the short name of $.ref')
  return {
    ref,
    name,
    objectHash: hashStringAt(object.objectHash, '$.objectHash'),
    targetHash: hashStringAt(object.targetHash, '$.targetHash'),
    annotated: booleanAt(object.annotated, '$.annotated'),
  }
}

export const gitGraphAddTagRequestSchema: TypertSchema<GitGraphAddTagRequest> = { parse: parseAddTagRequest }
export const gitGraphAddTagResultSchema: TypertSchema<GitGraphAddTagResult> = { parse: parseAddTagResult }

function tagTarget(object: Record<string, unknown>) {
  const ref = stringAt(object.ref, '$.ref')
  if (tagNameFromRef(ref) === null) fail('$.ref', 'a valid full tag ref')
  return { ref, objectHash: hashStringAt(object.objectHash, '$.objectHash') }
}
const gitGraphDeleteTagRequestSchema: TypertSchema<GitGraphDeleteTagRequest> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'objectHash', 'remote'], '$')
  const remote = object.remote === null ? null : stringAt(object.remote, '$.remote')
  if (remote !== null && !validTagRemote(remote)) fail('$.remote', 'a remote name')
  return { ...tagTarget(object), remote }
} }
const gitGraphArchiveTagRequestSchema: TypertSchema<GitGraphArchiveTagRequest> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'objectHash', 'format'], '$')
  const format = object.format
  if (format !== 'zip' && format !== 'tar') return fail('$.format', 'zip or tar')
  return { ...tagTarget(object), format }
} }
const gitGraphDeleteTagResultSchema: TypertSchema<GitGraphDeleteTagResult> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (tagNameFromRef(ref) === null) fail('$.ref', 'a valid full tag ref')
  return { ref }
} }
const gitGraphArchiveTagResultSchema: TypertSchema<GitGraphArchiveTagResult> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['base64'], '$')
  return { base64: stringAt(object.base64, '$.base64') }
} }

function validTagRemote(remote: string): boolean {
  return remote.length > 0 && remote.length <= 256 && !remote.startsWith('-') && !/[\u0000-\u0020\u007f]/u.test(remote)
}

function parsePushTagRequest(value: unknown): GitGraphPushTagRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'objectHash', 'remotes'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (tagNameFromRef(ref) === null) fail('$.ref', 'a valid full refs/tags/... ref')
  const remotes = stringListAt(object.remotes, '$.remotes')
  if (remotes.length === 0 || remotes.length > MAX_PUSH_TAG_REMOTES || new Set(remotes).size !== remotes.length) {
    fail('$.remotes', `1 to ${MAX_PUSH_TAG_REMOTES} unique configured remote names`)
  }
  for (const remote of remotes) {
    if (remote.length === 0 || remote.length > 256 || remote.startsWith('-') || /[\u0000-\u0020\u007f]/u.test(remote)) {
      fail('$.remotes', 'remote names that are not URLs or command options')
    }
  }
  return { ref, objectHash: hashStringAt(object.objectHash, '$.objectHash'), remotes }
}

function parsePushTagResult(value: unknown): GitGraphPushTagResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'name', 'objectHash', 'remotes'], '$')
  const ref = stringAt(object.ref, '$.ref')
  const name = tagNameFromRef(ref)
  if (name === null || stringAt(object.name, '$.name') !== name) fail('$.name', 'the short name of $.ref')
  return {
    ref,
    name,
    objectHash: hashStringAt(object.objectHash, '$.objectHash'),
    remotes: arrayAt(object.remotes, '$.remotes').map((entry, index) => {
      const path = `$.remotes[${index}]`
      const result = objectAt(entry, path)
      rejectUnknown(result, ['remote', 'ok', 'reason'], path)
      const ok = booleanAt(result.ok, `${path}.ok`)
      const reason = nullableStringAt(result.reason, `${path}.reason`)
      if (ok !== (reason === null)) fail(`${path}.reason`, 'null exactly on success')
      return { remote: stringAt(result.remote, `${path}.remote`), ok, reason }
    }),
  }
}

export const gitGraphPushTagRequestSchema: TypertSchema<GitGraphPushTagRequest> = { parse: parsePushTagRequest }
export const gitGraphPushTagResultSchema: TypertSchema<GitGraphPushTagResult> = { parse: parsePushTagResult }

function parseRenameBranchRequest(value: unknown): GitGraphRenameBranchRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'expectedHash', 'newBranchName'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (localBranchNameFromRef(ref) === null) fail('$.ref', 'a valid full refs/heads/... branch ref')
  const newBranchName = stringAt(object.newBranchName, '$.newBranchName')
  if (localBranchRefFromName(newBranchName) === null) fail('$.newBranchName', 'a valid short local branch name')
  return {
    ref,
    expectedHash: hashStringAt(object.expectedHash, '$.expectedHash'),
    newBranchName,
  }
}

function parseRenameBranchResult(value: unknown): GitGraphRenameBranchResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['oldRef', 'ref', 'branch', 'commitHash', 'head', 'wasCurrent', 'upstream'], '$')
  const oldRef = stringAt(object.oldRef, '$.oldRef')
  if (localBranchNameFromRef(oldRef) === null) fail('$.oldRef', 'a valid full refs/heads/... branch ref')
  const ref = stringAt(object.ref, '$.ref')
  const branch = localBranchNameFromRef(ref)
  if (branch === null || stringAt(object.branch, '$.branch') !== branch) fail('$.branch', 'the short name of $.ref')
  return {
    oldRef,
    ref,
    branch,
    commitHash: hashStringAt(object.commitHash, '$.commitHash'),
    head: object.head === null ? null : hashStringAt(object.head, '$.head'),
    wasCurrent: booleanAt(object.wasCurrent, '$.wasCurrent'),
    upstream: nullableStringAt(object.upstream, '$.upstream'),
  }
}

export const gitGraphRenameBranchRequestSchema: TypertSchema<GitGraphRenameBranchRequest> = { parse: parseRenameBranchRequest }
export const gitGraphRenameBranchResultSchema: TypertSchema<GitGraphRenameBranchResult> = { parse: parseRenameBranchResult }

function parseTrackingCheckoutRequest(value: unknown): GitGraphTrackingCheckoutRequest {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'localBranch', 'expectedHash', 'mode'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (remoteTrackingNameFromRef(ref) === null) fail('$.ref', 'a valid full refs/remotes/... tracking ref')
  const localBranch = stringAt(object.localBranch, '$.localBranch')
  if (localBranchRefFromName(localBranch) === null) fail('$.localBranch', 'a valid short local branch name')
  const mode = stringAt(object.mode, '$.mode')
  if (mode !== 'create' && mode !== 'existing') fail('$.mode', 'create or existing')
  return {
    ref,
    localBranch,
    expectedHash: hashStringAt(object.expectedHash, '$.expectedHash'),
    mode,
  }
}

function parseTrackingCheckoutResult(value: unknown): GitGraphTrackingCheckoutResult {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['ref', 'remoteHash', 'branch', 'head', 'upstream', 'alreadyCurrent', 'created'], '$')
  const ref = stringAt(object.ref, '$.ref')
  if (remoteTrackingNameFromRef(ref) === null) fail('$.ref', 'a valid full refs/remotes/... tracking ref')
  const branch = stringAt(object.branch, '$.branch')
  if (localBranchRefFromName(branch) === null) fail('$.branch', 'a valid short local branch name')
  const upstream = nullableStringAt(object.upstream, '$.upstream')
  return {
    ref,
    remoteHash: hashStringAt(object.remoteHash, '$.remoteHash'),
    branch,
    head: hashStringAt(object.head, '$.head'),
    upstream,
    alreadyCurrent: booleanAt(object.alreadyCurrent, '$.alreadyCurrent'),
    created: booleanAt(object.created, '$.created'),
  }
}

export const gitGraphTrackingCheckoutRequestSchema: TypertSchema<GitGraphTrackingCheckoutRequest> = { parse: parseTrackingCheckoutRequest }
export const gitGraphTrackingCheckoutResultSchema: TypertSchema<GitGraphTrackingCheckoutResult> = { parse: parseTrackingCheckoutResult }

/* ------------------------------------------------------------------ *
 * Repository metadata (tags + stashes) for the on-demand view.
 * ------------------------------------------------------------------ */

function parseTagDetails(value: unknown, path: string): import('./domain.ts').GitGraphTagDetails | null {
  if (value === null) return null
  const object = objectAt(value, path)
  rejectUnknown(object, ['objectHash', 'targetHash', 'targetType', 'tagger', 'taggerEmail', 'taggerDate', 'message', 'signature'], path)
  return {
    objectHash: stringAt(object.objectHash, `${path}.objectHash`),
    ...(Object.hasOwn(object, 'targetHash') ? { targetHash: stringAt(object.targetHash, `${path}.targetHash`) } : {}),
    ...(Object.hasOwn(object, 'targetType') ? { targetType: stringAt(object.targetType, `${path}.targetType`) } : {}),
    tagger: stringAt(object.tagger, `${path}.tagger`),
    taggerEmail: stringAt(object.taggerEmail, `${path}.taggerEmail`),
    taggerDate: stringAt(object.taggerDate, `${path}.taggerDate`),
    message: stringAt(object.message, `${path}.message`),
    signature: parseSignature(object.signature, `${path}.signature`),
  }
}

function parseTagConfig(value: unknown, path: string): GitGraphTagConfig {
  const object = objectAt(value, path)
  rejectUnknown(object, ['dialogAddTagPushToRemote', 'dialogAddTagType', 'signTags', 'pushDefault'], path)
  const type = stringAt(object.dialogAddTagType, `${path}.dialogAddTagType`)
  if (type !== 'annotated' && type !== 'lightweight') fail(`${path}.dialogAddTagType`, 'annotated or lightweight')
  return {
    dialogAddTagPushToRemote: booleanAt(object.dialogAddTagPushToRemote, `${path}.dialogAddTagPushToRemote`),
    dialogAddTagType: type,
    signTags: booleanAt(object.signTags, `${path}.signTags`),
    pushDefault: nullableStringAt(object.pushDefault, `${path}.pushDefault`),
  }
}

function parseTag(value: unknown, path: string): import('./domain.ts').GitGraphTag {
  const object = objectAt(value, path)
  rejectUnknown(object, ['name', 'annotated', 'objectHash', 'targetHash', 'targetType', 'detail'], path)
  const annotated = booleanAt(object.annotated, `${path}.annotated`)
  return {
    name: stringAt(object.name, `${path}.name`),
    annotated,
    objectHash: hashStringAt(object.objectHash, `${path}.objectHash`),
    ...(Object.hasOwn(object, 'targetHash') ? { targetHash: stringAt(object.targetHash, `${path}.targetHash`) } : {}),
    ...(Object.hasOwn(object, 'targetType') ? { targetType: stringAt(object.targetType, `${path}.targetType`) } : {}),
    detail: annotated ? parseTagDetails(object.detail, `${path}.detail`) : null,
  }
}

function parseStash(value: unknown, path: string): import('./domain.ts').GitGraphStash {
  const object = objectAt(value, path)
  rejectUnknown(object, ['selector', 'hash', 'baseHash', 'untrackedFilesHash', 'author', 'email', 'date', 'message'], path)
  return {
    selector: stringAt(object.selector, `${path}.selector`),
    hash: stringAt(object.hash, `${path}.hash`),
    baseHash: stringAt(object.baseHash, `${path}.baseHash`),
    untrackedFilesHash: nullableStringAt(object.untrackedFilesHash, `${path}.untrackedFilesHash`),
    author: stringAt(object.author, `${path}.author`),
    email: stringAt(object.email, `${path}.email`),
    date: stringAt(object.date, `${path}.date`),
    message: stringAt(object.message, `${path}.message`),
  }
}

function parseMetadata(value: unknown): import('./domain.ts').GitGraphMetadata {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['tags', 'stashes', 'config'], '$')
  return {
    tags: arrayAt(object.tags, '$.tags').map((entry, index) => parseTag(entry, `$.tags[${index}]`)),
    stashes: arrayAt(object.stashes, '$.stashes').map((entry, index) => parseStash(entry, `$.stashes[${index}]`)),
    config: parseTagConfig(object.config, '$.config'),
  }
}

export const gitGraphMetadataSchema: TypertSchema<import('./domain.ts').GitGraphMetadata> = { parse: parseMetadata }

function parseRepository(value: unknown, path: string): GitGraphRepository {
  const object = objectAt(value, path)
  rejectUnknown(object, ['id', 'path', 'label', 'kind', 'available', 'added'], path)
  const id = nullableStringAt(object.id, `${path}.id`)
  if (id !== null && !isRepositoryId(id)) fail(`${path}.id`, 'a validated repository identifier')
  const kind = stringAt(object.kind, `${path}.kind`)
  if (kind !== 'main' && kind !== 'submodule' && kind !== 'workspace') fail(`${path}.kind`, 'main, submodule, or workspace')
  const repositoryPath = stringAt(object.path, `${path}.path`)
  if (repositoryPath.length === 0) fail(`${path}.path`, 'a non-empty path')
  if (kind !== 'main' && !isRepositoryPath(repositoryPath)) fail(`${path}.path`, 'a relative repository path')
  if ((kind === 'main') !== (id === null)) fail(`${path}.id`, 'null exactly for the main repository')
  const label = stringAt(object.label, `${path}.label`)
  if (label.length === 0) fail(`${path}.label`, 'a non-empty label')
  return {
    id,
    path: repositoryPath,
    label,
    kind,
    available: booleanAt(object.available, `${path}.available`),
    added: booleanAt(object.added, `${path}.added`),
  }
}

export const gitGraphRepositoriesSchema: TypertSchema<GitGraphRepositories> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['workspace', 'main', 'repositories'], '$')
  const workspace = stringAt(object.workspace, '$.workspace')
  if (workspace.length === 0) fail('$.workspace', 'a non-empty path')
  const repositories = arrayAt(object.repositories, '$.repositories').map((item, index) => parseRepository(item, `$.repositories[${index}]`))
  const identities = new Set<string>()
  for (const repository of repositories) {
    const identity = repository.id ?? 'main'
    if (identities.has(identity)) fail('$.repositories', 'unique repository identifiers')
    identities.add(identity)
  }
  const main = nullableStringAt(object.main, '$.main')
  if (main !== null && !repositories.some(repository => repository.kind === 'main' && repository.path === main)) {
    fail('$.main', 'the main repository entry')
  }
  return { workspace, main, repositories }
} }

export const gitGraphRepositoriesRequestSchema: TypertSchema<GitGraphRepositoriesRequest> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['scanDepth', 'added'], '$')
  const scanDepth = integerAt(object.scanDepth, '$.scanDepth', 0, MAX_REPOSITORY_SCAN_DEPTH)
  const added = arrayAt(object.added, '$.added').map((item, index) => {
    const path = stringAt(item, `$.added[${index}]`)
    if (!isRepositoryPath(path) || path.length > MAX_REPOSITORY_PATH_LENGTH) fail(`$.added[${index}]`, 'a workspace-relative repository path')
    return path
  })
  if (added.length > MAX_ADDED_REPOSITORIES) fail('$.added', `at most ${MAX_ADDED_REPOSITORIES} paths`)
  return { scanDepth, added }
} }

export const gitGraphAddRepositoryRequestSchema: TypertSchema<GitGraphAddRepositoryRequest> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['path'], '$')
  const path = stringAt(object.path, '$.path')
  if (!isRepositoryPath(path) || path.length > MAX_REPOSITORY_PATH_LENGTH) fail('$.path', 'a workspace-relative repository path')
  return { path }
} }

export const gitGraphAddRepositoryResultSchema: TypertSchema<GitGraphAddRepositoryResult> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['repository'], '$')
  return { repository: parseRepository(object.repository, '$.repository') }
} }

const repositoryScopeSchema: TypertSchema<GitGraphRepositoryScope> = { parse(value) {
  const object = objectAt(value, '$')
  rejectUnknown(object, ['repository'], '$')
  const repository = nullableStringAt(object.repository, '$.repository')
  if (repository !== null && !isRepositoryId(repository)) fail('$.repository', 'a validated repository identifier')
  return { repository }
} }

/** Keep repository identity separate from file paths and graph options. */
function repositoryRequestSchema<T>(input: TypertSchema<T>): TypertSchema<GitGraphRepositoryRequest<T>> {
  return { parse(value) {
    const object = objectAt(value, '$')
    rejectUnknown(object, ['repository', 'input'], '$')
    const repository = nullableStringAt(object.repository, '$.repository')
    if (repository !== null && !isRepositoryId(repository)) fail('$.repository', 'a validated repository identifier')
    return { repository, input: input.parse(object.input) }
  } }
}

export const gitGraphAvatarRequestSchema: TypertSchema<import('./domain.ts').GitGraphAvatarRequest> = { parse(value) {
  const request = objectAt(value, '$')
  rejectUnknown(request, ['hashes', 'source'], '$')
  const hashes = arrayAt(request.hashes, '$.hashes').map((hash, index) => hashStringAt(hash, `$.hashes[${index}]`))
  if (hashes.length === 0 || hashes.length > MAX_AVATAR_BATCH) fail('$.hashes', '1 to 24 commit hashes')
  const source = stringAt(request.source, '$.source')
  if (source !== 'auto' && source !== 'gravatar') fail('$.source', 'auto or gravatar')
  return { hashes, source }
} }

export const gitGraphAvatarResultSchema: TypertSchema<import('./domain.ts').GitGraphAvatarResult> = { parse(value) {
  const result = objectAt(value, '$')
  rejectUnknown(result, ['avatars'], '$')
  const entries = arrayAt(result.avatars, '$.avatars')
  if (entries.length > MAX_AVATAR_BATCH) fail('$.avatars', 'at most 24 avatars')
  return { avatars: entries.map((entry, index) => {
    const path = `$.avatars[${index}]`
    const avatar = objectAt(entry, path)
    rejectUnknown(avatar, ['email', 'image', 'provider', 'unavailable'], path)
    const email = stringAt(avatar.email, `${path}.email`)
    const image = nullableStringAt(avatar.image, `${path}.image`)
    const provider = nullableStringAt(avatar.provider, `${path}.provider`)
    if (email.length > 320) fail(`${path}.email`, 'at most 320 characters')
    if (image !== null && (image.length > 100000 || !/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/u.test(image))) fail(`${path}.image`, 'a bounded raster data URL')
    if (provider !== null && provider !== 'github' && provider !== 'gravatar' && provider !== 'host') fail(`${path}.provider`, 'github, gravatar, host, or null')
    const unavailable = booleanAt(avatar.unavailable, `${path}.unavailable`)
    if ((image === null) !== (provider === null) || (unavailable && image !== null)) fail(path, 'matching image and provider availability')
    return { email, image, provider, unavailable }
  }) }
} }

/* ------------------------------------------------------------------ *
 * Generic invocation builder shared by Host and Client faces.
 * ------------------------------------------------------------------ */

export interface GitGraphInvocationSchemas {
  readonly input: TypertSchema
  readonly result: TypertSchema
  readonly sessionId: TypertSchema
}

interface InvocationSpec {
  readonly method: string
  readonly inputSymbol: string
  readonly resultSymbol: string
  readonly schemas: GitGraphInvocationSchemas
}

/** Build the shared endpoint metadata with a face-specific schema runtime. */
export function createGitGraphInvocation(spec: InvocationSpec): InvocationDescriptor {
  return {
    id: `${TYPERT_PACKAGE}#gitGraph/${spec.method}`,
    service: 'gitGraph',
    namespace: 'gitGraph',
    method: spec.method,
    invocation: { kind: 'direct' },
    cancellation: { parameter: 'signal' },
    scope: {
      context: 'agent',
      wire: 'agentId',
    },
    parameters: [
      {
        name: 'agent',
        wire: 'agentId',
        source: 'lookup',
        lookup: 'agent',
        codec: {
          mode: 'strict',
          typeSymbol: SESSION_ID_TYPE,
          create: () => spec.schemas.sessionId,
        },
      },
      {
        name: 'request',
        wire: 'request',
        source: 'json',
        codec: {
          mode: 'strict',
          typeSymbol: `${TYPERT_PACKAGE}#${spec.inputSymbol}`,
          create: () => spec.schemas.input,
        },
      },
    ],
    result: {
      mode: 'strict',
      typeSymbol: `${TYPERT_PACKAGE}#${spec.resultSymbol}`,
      create: () => spec.schemas.result,
      // Gateway unary results use these hooks; create().parse alone only
      // validates inputs. Validate both sides so DTO drift fails at the seam.
      encode: value => spec.schemas.result.parse(value),
      decode: value => spec.schemas.result.parse(value),
    },
  }
}

/** Client descriptors use the local parse-only schemas to keep the bundle closed. */
const gitGraphRepositoriesInvocation = createGitGraphInvocation({
  method: 'repositories',
  inputSymbol: 'GitGraphRepositoriesRequest',
  resultSymbol: 'GitGraphRepositories',
  schemas: { input: gitGraphRepositoriesRequestSchema, result: gitGraphRepositoriesSchema, sessionId: sessionIdSchema },
})

export const gitGraphAddRepositoryInvocation = createGitGraphInvocation({
  method: 'addRepository',
  inputSymbol: 'GitGraphAddRepositoryRequest',
  resultSymbol: 'GitGraphAddRepositoryResult',
  schemas: { input: gitGraphAddRepositoryRequestSchema, result: gitGraphAddRepositoryResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphInvocation = createGitGraphInvocation({
  method: 'read',
  inputSymbol: 'GitGraphQuery',
  resultSymbol: 'GitGraphSnapshot',
  schemas: { input: repositoryRequestSchema(gitGraphQuerySchema), result: gitGraphSnapshotSchema, sessionId: sessionIdSchema },
})

export const gitGraphReadCommitInvocation = createGitGraphInvocation({
  method: 'readCommit',
  inputSymbol: 'GitGraphCommitRequest',
  resultSymbol: 'GitGraphCommitDetails',
  schemas: { input: repositoryRequestSchema(gitGraphCommitRequestSchema), result: gitGraphCommitDetailsSchema, sessionId: sessionIdSchema },
})

export const gitGraphFileInvocation = createGitGraphInvocation({
  method: 'readFile',
  inputSymbol: 'GitGraphFileRequest',
  resultSymbol: 'GitGraphFileContent',
  schemas: { input: repositoryRequestSchema(gitGraphFileRequestSchema), result: gitGraphFileContentSchema, sessionId: sessionIdSchema },
})

export const gitGraphFileDiffInvocation = createGitGraphInvocation({
  method: 'readFileDiff',
  inputSymbol: 'GitGraphFileDiffRequest',
  resultSymbol: 'GitGraphFileDiff',
  schemas: { input: repositoryRequestSchema(gitGraphFileDiffRequestSchema), result: gitGraphFileDiffSchema, sessionId: sessionIdSchema },
})

export const gitGraphWatchInvocation = createGitGraphInvocation({
  method: 'watchRepository', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'number',
  schemas: { input: repositoryScopeSchema, result: { parse: (value: unknown) => integerAt(value, '$', 1, Number.MAX_SAFE_INTEGER) }, sessionId: sessionIdSchema },
})

export const gitGraphWorkingTreeInvocation = createGitGraphInvocation({
  method: 'readWorkingTree', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphWorkingTreeChanges',
  schemas: { input: repositoryScopeSchema, result: gitGraphWorkingTreeChangesSchema, sessionId: sessionIdSchema },
})

export const gitGraphWorkingTreeFileInvocation = createGitGraphInvocation({
  method: 'readWorkingTreeFile',
  inputSymbol: 'GitGraphWorkingTreeFileRequest',
  resultSymbol: 'GitGraphFileDiff',
  schemas: { input: repositoryRequestSchema(gitGraphWorkingTreeFileRequestSchema), result: gitGraphFileDiffSchema, sessionId: sessionIdSchema },
})

export const gitGraphCompareInvocation = createGitGraphInvocation({
  method: 'compare',
  inputSymbol: 'GitGraphCompareRequest',
  resultSymbol: 'GitGraphCompareResult',
  schemas: { input: repositoryRequestSchema(gitGraphCompareRequestSchema), result: gitGraphCompareResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphMetadataInvocation = createGitGraphInvocation({
  method: 'metadata', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphMetadata',
  schemas: { input: repositoryScopeSchema, result: gitGraphMetadataSchema, sessionId: sessionIdSchema },
})

export const gitGraphCheckoutInvocation = createGitGraphInvocation({
  method: 'checkout', inputSymbol: 'GitGraphCheckoutRequest', resultSymbol: 'GitGraphCheckoutResult',
  schemas: { input: repositoryRequestSchema(gitGraphCheckoutRequestSchema), result: gitGraphCheckoutResultSchema, sessionId: sessionIdSchema },
})
export const gitGraphWorkspaceInvocation = createGitGraphInvocation({
  method:'workspace', inputSymbol:'WorkspaceRequest', resultSymbol:'WorkspaceResult',
  schemas:{input:repositoryRequestSchema(workspaceInput),result:workspaceResult,sessionId:sessionIdSchema},
})

export const gitGraphRemoteOperationInvocation = createGitGraphInvocation({
  method: 'remoteOperation', inputSymbol: 'GitGraphRemoteAction', resultSymbol: 'GitGraphRemoteSettings',
  schemas: { input: repositoryRequestSchema(remoteActionSchema), result: remoteSettingsSchema, sessionId: sessionIdSchema },
})

export const gitGraphCheckoutCommitInvocation = createGitGraphInvocation({
  method: 'checkoutCommit', inputSymbol: 'GitGraphCommitTarget', resultSymbol: 'GitGraphCommitTarget',
  schemas: { input: repositoryRequestSchema(gitGraphCommitTargetSchema), result: gitGraphCommitTargetSchema, sessionId: sessionIdSchema },
})

export const gitGraphTrackingCheckoutInvocation = createGitGraphInvocation({
  method: 'trackingCheckout', inputSymbol: 'GitGraphTrackingCheckoutRequest', resultSymbol: 'GitGraphTrackingCheckoutResult',
  schemas: { input: repositoryRequestSchema(gitGraphTrackingCheckoutRequestSchema), result: gitGraphTrackingCheckoutResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphCreateBranchInvocation = createGitGraphInvocation({
  method: 'createBranch', inputSymbol: 'GitGraphCreateBranchRequest', resultSymbol: 'GitGraphCreateBranchResult',
  schemas: { input: repositoryRequestSchema(gitGraphCreateBranchRequestSchema), result: gitGraphCreateBranchResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphAddTagInvocation = createGitGraphInvocation({
  method: 'addTag', inputSymbol: 'GitGraphAddTagRequest', resultSymbol: 'GitGraphAddTagResult',
  schemas: { input: repositoryRequestSchema(gitGraphAddTagRequestSchema), result: gitGraphAddTagResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphDeleteTagInvocation = createGitGraphInvocation({
  method: 'deleteTag', inputSymbol: 'GitGraphDeleteTagRequest', resultSymbol: 'GitGraphDeleteTagResult',
  schemas: { input: repositoryRequestSchema(gitGraphDeleteTagRequestSchema), result: gitGraphDeleteTagResultSchema, sessionId: sessionIdSchema },
})
export const gitGraphArchiveTagInvocation = createGitGraphInvocation({
  method: 'archiveTag', inputSymbol: 'GitGraphArchiveTagRequest', resultSymbol: 'GitGraphArchiveTagResult',
  schemas: { input: repositoryRequestSchema(gitGraphArchiveTagRequestSchema), result: gitGraphArchiveTagResultSchema, sessionId: sessionIdSchema },
})
export const gitGraphPushTagInvocation = createGitGraphInvocation({
  method: 'pushTag', inputSymbol: 'GitGraphPushTagRequest', resultSymbol: 'GitGraphPushTagResult',
  schemas: { input: repositoryRequestSchema(gitGraphPushTagRequestSchema), result: gitGraphPushTagResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphRenameBranchInvocation = createGitGraphInvocation({
  method: 'renameBranch', inputSymbol: 'GitGraphRenameBranchRequest', resultSymbol: 'GitGraphRenameBranchResult',
  schemas: { input: repositoryRequestSchema(gitGraphRenameBranchRequestSchema), result: gitGraphRenameBranchResultSchema, sessionId: sessionIdSchema },
})

export const gitGraphDescriptors = [
  gitGraphRepositoriesInvocation,
  gitGraphAddRepositoryInvocation,
  createGitGraphInvocation({
    method: 'avatars', inputSymbol: 'GitGraphAvatarRequest', resultSymbol: 'GitGraphAvatarResult',
    schemas: { input: repositoryRequestSchema(gitGraphAvatarRequestSchema), result: gitGraphAvatarResultSchema, sessionId: sessionIdSchema },
  }),
  gitGraphInvocation,
  gitGraphReadCommitInvocation,
  gitGraphFileInvocation,
  gitGraphFileDiffInvocation,
  gitGraphWatchInvocation,
  gitGraphWorkingTreeInvocation,
  gitGraphWorkingTreeFileInvocation,
  gitGraphCompareInvocation,
  gitGraphMetadataInvocation,
  gitGraphCheckoutInvocation,
  gitGraphWorkspaceInvocation,
  gitGraphRemoteOperationInvocation,
  gitGraphCheckoutCommitInvocation,
  gitGraphTrackingCheckoutInvocation,
  gitGraphCreateBranchInvocation,
  gitGraphAddTagInvocation,
  gitGraphDeleteTagInvocation,
  gitGraphArchiveTagInvocation,
  gitGraphPushTagInvocation,
  gitGraphRenameBranchInvocation,
] as const
