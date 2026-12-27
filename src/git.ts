import type { SpaceMode } from './workspace-contract.ts'
import type { GitGraphRemoteAction, GitGraphRemoteSettings } from './domain.ts'
/**
 * Host-side Git adapter. The only process seam is ctx.subprocess; no shell
 * interpolation is used, so a repository path never becomes command text.
 */
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { lstat, mkdtemp, open, readdir, readFile, realpath, rename, rm, rmdir, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createHash, randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { SubprocessHandle, SubprocessSpawnSpec } from '@deepseek-ai/dsh-subprocess'
import type {
  GitGraphAddTagRequest,
  GitGraphAddTagResult,
  GitGraphBranch,
  GitGraphBranchFocus,
  GitGraphCommitTarget,
  GitGraphCheckoutRequest,
  GitGraphCheckoutResult,
  GitGraphCommit,
  GitGraphCommitDetails,
  GitGraphCommitInspection,
  GitGraphCompareRequest,
  GitGraphCompareResult,
  GitGraphCreateBranchRequest,
  GitGraphCreateBranchResult,
  GitGraphDiffLine,
  GitGraphDiffHunk,
  GitGraphFileChange,
  GitGraphFileContent,
  GitGraphFileDiff,
  GitGraphFileDiffRequest,
  GitGraphFileRequest,
  GitGraphInput,
  GitGraphMetadata,
  GitGraphDeleteTagRequest,
  GitGraphArchiveTagRequest,
  GitGraphPushTagRequest,
  GitGraphDeleteTagResult,
  GitGraphArchiveTagResult,
  GitGraphPushTagResult,
  GitGraphRef,
  GitGraphRepositories,
  GitGraphRenameBranchRequest,
  GitGraphRenameBranchResult,
  GitGraphRepositoriesRequest,
  GitGraphRepository,
  GitGraphRepositoryId,
  GitGraphSignature,
  GitGraphSignatureStatus,
  GitGraphSnapshot,
  GitGraphStash,
  GitGraphTag,
  GitGraphTagConfig,
  GitGraphTrackingCheckoutRequest,
  GitGraphTrackingCheckoutResult,
  GitGraphWorkingTree,
  GitGraphWorkingTreeChanges,
  GitGraphWorkingTreeFileRequest,
} from './domain.ts'
import { directoryRepository, branchRef, COMMIT_HASH_PATTERN, isRepositoryPath, localBranchNameFromRef, localBranchRefFromName, MAX_ADDED_REPOSITORIES, MAX_AVATAR_BATCH, MAX_BRANCH_FILTER, MAX_COMMITS, MAX_PUSH_TAG_REMOTES, MAX_REPOSITORY_PATH_LENGTH, MAX_REPOSITORY_SCAN_DEPTH, MAX_SEARCH_COMMITS, parseRepositoryId, remoteTrackingNameFromRef, repositoryId, stashOrdinalFromSelector, tagNameFromRef, tagRefFromName, WORKTREE_HASH } from './domain.ts'
import type { AvatarAuthor } from './avatars.ts'

const LOG_FORMAT = '%H%x00%P%x00%aN%x00%aE%x00%aI%x00%cI%x00%s%x00%D'
const LOG_FORMAT_SEARCH = `${LOG_FORMAT}%x00%b`
const OUTPUT_MAX_BYTES = 8 * 1024 * 1024
const ARCHIVE_MAX_BYTES = 8 * 1024 * 1024
const STDERR_MAX_BYTES = 64 * 1024
const GRACE_MS = 3_000
const DIFF_OPTIONS = ['--no-color', '--no-ext-diff', '--no-textconv', '--no-relative', '--find-renames'] as const
function patchOptions(lines = 3, whitespace?:SpaceMode) {
  if (!Number.isInteger(lines) || lines < 3 || lines > 500) throw new GitGraphError('Invalid diff context')
  const flags = {amount:'-b',all:'-w',eol:'--ignore-space-at-eol',cr:'--ignore-cr-at-eol'}
  return [...(whitespace ? [flags[whitespace]] : []),'--unified=' + lines, '--output-indicator-new=+', '--output-indicator-old=-', '--output-indicator-context= '] as const
}

/**
 * Ambient Git repository variables would redirect reads and writes away from
 * the session worktree. A tombstone removes the inherited value while keeping
 * the explicit, non-repository settings that follow in the spawn environment.
 */
const GIT_LOCAL_ENV: NodeJS.ProcessEnv = {
  GIT_ALTERNATE_OBJECT_DIRECTORIES: undefined,
  GIT_CEILING_DIRECTORIES: undefined,
  GIT_COMMON_DIR: undefined,
  GIT_CONFIG: undefined,
  GIT_CONFIG_PARAMETERS: undefined,
  GIT_DIR: undefined,
  GIT_DISCOVERY_ACROSS_FILESYSTEM: undefined,
  GIT_GRAFT_FILE: undefined,
  GIT_IMPLICIT_WORK_TREE: undefined,
  GIT_INDEX_FILE: undefined,
  GIT_NAMESPACE: undefined,
  GIT_NO_REPLACE_OBJECTS: undefined,
  GIT_OBJECT_DIRECTORY: undefined,
  GIT_PREFIX: undefined,
  GIT_QUARANTINE_PATH: undefined,
  GIT_REPLACE_REF_BASE: undefined,
  GIT_SHALLOW_FILE: undefined,
  GIT_WORK_TREE: undefined,
}

/** Minimal execution identity shared by the tool and the independent view. */
export interface GitGraphExecutionContext {
  readonly agent?: Agent
  readonly signal: AbortSignal
}

/** A stable error type for all Git acquisition failures. */
export class GitGraphError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitGraphError'
  }
}

export class GitObjectMissingError extends GitGraphError {}
export class GitSubmoduleUnavailableError extends GitGraphError {}
export class GitOutputLimitError extends GitGraphError {}

/** Stable write-side categories, kept separate from Git's localized wording. */
export type GitCheckoutFailure = 'not-repository' | 'invalid-target' | 'worktree-occupied' | 'conflict' | 'failed'

/**
 * A checkout rejection. Occupancy and target validity are decided by commands
 * whose purpose is that check; Git's switch stderr is attached only as the
 * human reason for a refused working-tree update.
 */
export class GitCheckoutError extends GitGraphError {
  readonly category: GitCheckoutFailure

  constructor(category: GitCheckoutFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitCheckoutError'
    this.category = category
  }
}

/** Stable failure categories for creating or selecting a tracking branch. */
export type GitTrackingCheckoutFailure =
  | 'not-repository'
  | 'invalid-target'
  | 'remote-moved'
  | 'local-exists'
  | 'worktree-occupied'
  | 'conflict'
  | 'upstream-failed'
  | 'failed'

/** Stable failure categories for creating a local branch at a commit. */
export type GitCreateBranchFailure =
  | 'not-repository'
  | 'invalid-target'
  | 'missing-commit'
  | 'branch-exists'
  | 'worktree-occupied'
  | 'conflict'
  | 'failed'

/**
 * A create-branch refusal. `branch-exists` is deliberately separate from
 * `failed`: no force path exists, so a colliding branch is always left intact
 * and the confirmation can ask for another name.
 */
export class GitCreateBranchError extends GitGraphError {
  readonly category: GitCreateBranchFailure

  constructor(category: GitCreateBranchFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitCreateBranchError'
    this.category = category
  }
}

/** Stable failure categories for creating or replacing a tag at a commit. */
export type GitAddTagFailure = 'not-repository' | 'invalid-target' | 'missing-commit' | 'tag-exists' | 'tag-moved' | 'failed'

/** A tag refusal. Only an explicit confirmed overwrite can replace a tag. */
export class GitAddTagError extends GitGraphError {
  readonly category: GitAddTagFailure

  constructor(category: GitAddTagFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitAddTagError'
    this.category = category
  }
}

/** Stable failure categories for pushing one exact tag ref. */
export type GitPushTagFailure = 'not-repository' | 'invalid-target' | 'tag-missing' | 'tag-moved' | 'invalid-remote' | 'failed'

export class GitPushTagError extends GitGraphError {
  readonly category: GitPushTagFailure

  constructor(category: GitPushTagFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitPushTagError'
    this.category = category
  }
}

/** Stable failure categories for renaming a local branch. */
export type GitRenameBranchFailure =
  | 'not-repository'
  | 'invalid-target'
  | 'branch-missing'
  | 'branch-moved'
  | 'branch-exists'
  | 'worktree-occupied'
  | 'failed'

/** A rename refusal; the old and new refs are left exactly as Git reports them. */
export class GitRenameBranchError extends GitGraphError {
  readonly category: GitRenameBranchFailure

  constructor(category: GitRenameBranchFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitRenameBranchError'
    this.category = category
  }
}

/**
 * A tracking checkout refusal. A message beginning with `部分成功` carries the
 * state Git actually produced; retries must inspect that state instead of
 * creating a second local branch or rolling back unrelated work.
 */
export class GitTrackingCheckoutError extends GitGraphError {
  readonly category: GitTrackingCheckoutFailure

  constructor(category: GitTrackingCheckoutFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitTrackingCheckoutError'
    this.category = category
  }
}

interface GitCommandResult<T = string> {
  readonly exitCode: number | null
  readonly signal: NodeJS.Signals | null
  readonly stdout: T
  readonly stderr: string
}

function outputOf(handle: SubprocessHandle, stream: 'stdout' | 'stderr'): string {
  const reader = handle.collected[stream]
  if (reader === undefined) throw new GitGraphError(`git ${stream} output was not collected`)
  const result = reader.readFrom(0)
  if (result.lossy) throw new GitOutputLimitError(`git ${stream} output exceeded the capture limit`)
  return result.text
}

interface GitRunOptions {
  /** Stash push generates its own pathspecs when cleaning untracked files. */
  readonly nativePathspecs?: boolean
  /** Explicit signing-capable operations use the user's Git signing configuration. */
  readonly allowSigning?: boolean
  /** Build an annotated tag in isolated refs while storing its object in the real repository. */
  readonly objectDirectory?: string
  /** Fetch and remote prune also support Git’s native HTTP and git transports. */
  readonly fetchTransport?: boolean
  readonly allowTransport?: boolean
  /** Local transport may leave a helper holding a pipe after the ref is updated. */
  readonly graceMs?: number
}

export function runGit(ctx: Context, cwd: string, args: readonly string[], signal: AbortSignal, allowedExitCodes?: readonly number[]): Promise<GitCommandResult>
export function runGit<T>(ctx: Context, cwd: string, args: readonly string[], signal: AbortSignal, allowedExitCodes: readonly number[], readStdout: (handle: SubprocessHandle) => Promise<T>): Promise<GitCommandResult<T>>
export function runGit(
  ctx: Context,
  cwd: string,
  args: readonly string[],
  signal: AbortSignal,
  allowedExitCodes: readonly number[] = [0],
  readStdout?: (handle: SubprocessHandle) => Promise<string>,
): Promise<GitCommandResult> {
  return runGitWithOptions(ctx, cwd, args, signal, allowedExitCodes, readStdout, {})
}

async function runGitWithOptions<T>(
  ctx: Context,
  cwd: string,
  args: readonly string[],
  signal: AbortSignal,
  allowedExitCodes: readonly number[] = [0],
  readStdout?: (handle: SubprocessHandle) => Promise<T>,
  options: GitRunOptions = {},
): Promise<GitCommandResult<string | T>> {
  signal.throwIfAborted()
  let handle: SubprocessHandle
  try {
    const spec: SubprocessSpawnSpec = {
      // The protocol allowlist also blocks transport on Git versions that do not
      // honor GIT_NO_LAZY_FETCH. Keep read commands local, including in partial clones.
      argv: ['git', '--no-pager', '--no-optional-locks', ...(options.nativePathspecs ? [] : ['--literal-pathspecs']),
        '-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', '-c', 'diff.suppressBlankEmpty=false',
        // Ordinary writes must never start an interactive/configured tag signature.
        ...(options.allowSigning === true
          ? []
          : ['-c', 'tag.gpgSign=false', '-c', 'tag.forceSignAnnotated=false', '-c', 'commit.gpgSign=false']),
        ...args],
      cwd,
      // DSH strips inherited GIT_CONFIG_KEY_n entries, so ignore their surviving count.
      env: {
        ...GIT_LOCAL_ENV,
        ...(options.objectDirectory === undefined ? {} : { GIT_OBJECT_DIRECTORY: options.objectDirectory }),
        ...(options.nativePathspecs ? { GIT_LITERAL_PATHSPECS: undefined } : {}),
        GIT_CONFIG_COUNT: '0',
        GIT_NO_LAZY_FETCH: '1',
        // Reads stay strictly local. Only explicit UI network operations are
        // allowed to reach a configured remote, and only over these transports.
        GIT_ALLOW_PROTOCOL: options.fetchTransport ? 'file:http:https:ssh:git' : options.allowTransport === true ? 'file:https:ssh' : '',
        GIT_TERMINAL_PROMPT: '0',
        ...(options.allowTransport === true ? { SSH_ASKPASS_REQUIRE: 'never' } : {}),
        LC_ALL: 'C',
      },
      stdio: {
        stdin: 'ignore',
        stdout: readStdout === undefined ? { maxBytes: OUTPUT_MAX_BYTES } : 'pipe',
        stderr: { maxBytes: STDERR_MAX_BYTES },
      },
      graceMs: options.graceMs ?? GRACE_MS,
      signal,
    }
    handle = ctx.subprocess.spawn(spec)
  } catch (error: unknown) {
    throw new GitGraphError(`无法启动 Git：${String(error)}`, { cause: error })
  }

  let outcome: { exitCode: number | null; signal: NodeJS.Signals | null }
  let stdout: string | T
  try {
    if (readStdout === undefined) {
      outcome = await handle.done
      if (signal.aborted) throw new GitGraphError('Git 图谱请求已取消', { cause: signal.reason })
      stdout = outputOf(handle, 'stdout')
    } else {
      // Keep the operation active until the child exits, even when streaming stops at its byte limit.
      const [processResult, outputResult] = await Promise.allSettled([handle.done, readStdout(handle).catch(error => {
        handle.terminate()
        throw error
      })])
      if (outputResult.status === 'rejected') throw outputResult.reason
      if (processResult.status === 'rejected') throw processResult.reason
      outcome = processResult.value
      stdout = outputResult.value
    }
  } catch (error: unknown) {
    if (error instanceof GitGraphError) throw error
    throw new GitGraphError(`Git 进程启动失败：${String(error)}`, { cause: error })
  }
  if (signal.aborted) throw new GitGraphError('Git 图谱请求已取消', { cause: signal.reason })

  const stderr = outputOf(handle, 'stderr')
  if (outcome.signal !== null || outcome.exitCode === null) {
    throw new GitGraphError(`Git 进程被信号终止：${outcome.signal ?? 'unknown'}`)
  }
  if (!allowedExitCodes.includes(outcome.exitCode)) {
    const detail = stderr.trim()
    throw new GitGraphError(`Git 命令失败（退出码 ${outcome.exitCode}）${detail.length > 0 ? `：${detail}` : ''}`)
  }
  return { ...outcome, stdout, stderr }
}

export async function readGitBytes(handle: SubprocessHandle, maxBytes: number): Promise<Buffer> {
  if (handle.stdout === undefined) throw new GitGraphError('Git 原始输出不可用')
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of handle.stdout as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > maxBytes) {
      throw new GitOutputLimitError('Git 原始输出超过读取上限')
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size)
}

function parseRefs(decorations: string): GitGraphRef[] {
  const refs: GitGraphRef[] = []
  for (const raw of decorations.split(', ').map(item => item.trim()).filter(item => item.length > 0)) {
    if (raw.startsWith('HEAD -> refs/heads/')) {
      refs.push({ kind: 'head', name: raw.slice('HEAD -> refs/heads/'.length) })
      continue
    }
    if (raw === 'HEAD') {
      // HEAD is represented by isHead, not by a fabricated local branch.
      continue
    }
    if (raw.startsWith('tag: refs/tags/')) {
      refs.push({ kind: 'tag', name: raw.slice('tag: refs/tags/'.length) })
      continue
    }
    if (raw.startsWith('refs/remotes/')) {
      refs.push({ kind: 'remote', name: raw.slice('refs/remotes/'.length) })
      continue
    }
    if (raw.startsWith('refs/heads/')) refs.push({ kind: 'head', name: raw.slice('refs/heads/'.length) })
    else if (raw === 'refs/stash') refs.push({ kind: 'stash', name: 'stash' })
    // Other namespaces (e.g. refs/notes) are not graph labels. The Git command
    // supplies full decorations, so slash guessing is unnecessary.
  }
  return refs
}

/** `git log -z --format` terminates fixed-width records with NUL. */
export function parseGitLog(text: string, withBody = false): GitGraphCommit[] {
  const commits: GitGraphCommit[] = []
  if (text.length === 0) return commits
  const raw = text.split('\u0000')
  if (raw.pop() !== '') throw new GitGraphError('Git 输出记录格式不完整')
  const width = withBody ? 9 : 8
  if (raw.length % width !== 0) throw new GitGraphError('Git 输出记录格式不完整')
  for (let index = 0; index < raw.length; index += width) {
    const [hash, parents, author, email, date, committerDate, subject, decorations, body] = raw.slice(index, index + width)
    if (hash === undefined || parents === undefined || author === undefined || email === undefined
      || date === undefined || committerDate === undefined || subject === undefined || decorations === undefined || hash.length === 0) {
      throw new GitGraphError('Git log 输出包含空提交记录')
    }
    if (!COMMIT_HASH_PATTERN.test(hash)) throw new GitGraphError('Git log 输出包含无效提交 Hash')
    const refs = parseRefs(decorations)
    commits.push({
      hash,
      parents: parents.length === 0 ? [] : parents.split(' '),
      author,
      email,
      date,
      committerDate,
      subject,
      ...(body === undefined ? {} : { body }),
      refs,
      isHead: decorations.split(', ').some(ref => ref.trim() === 'HEAD' || ref.trim().startsWith('HEAD -> ')),
    })
  }
  return commits
}

function* gitRecords(text: string, width: number): Iterable<string[]> {
  if (text.length === 0) return
  const fields = text.split('\u0000')
  if (fields.pop() !== '' || fields.length % width !== 0) throw new GitGraphError('Git 输出记录格式不完整')
  for (let index = 0; index < fields.length; index += width) yield fields.slice(index, index + width)
}

/** Parse `git status --porcelain=v1 -b` without interpreting file contents. */
export function parseGitStatus(text: string): { branch: string | null; changed: boolean; summary: string } {
  const lines = text.split(/\r?\n/u).filter(line => line.length > 0)
  const header = lines[0]?.startsWith('## ') === true ? lines[0].slice(3) : ''
  const rawBranch = (header.split('...')[0]?.trim() ?? '').replace(/^No commits yet on /u, '')
  const branch = rawBranch.length === 0 || rawBranch === 'HEAD' || rawBranch.startsWith('HEAD (')
    ? null
    : rawBranch
  const changedCount = lines.slice(header.length > 0 ? 1 : 0).length
  return {
    branch,
    changed: changedCount > 0,
    summary: changedCount === 0 ? '工作区干净' : `${changedCount} 个路径有未提交变更`,
  }
}

function validateInput(input: GitGraphInput): Required<Pick<GitGraphInput, 'maxCommits' | 'all' | 'firstParent' | 'sort' | 'glob' | 'branches' | 'search'>> & GitGraphInput {
  const maxCommits = input.maxCommits ?? 100
  if (!Number.isSafeInteger(maxCommits) || maxCommits < 1 || maxCommits > MAX_COMMITS) {
    throw new GitGraphError(`max_commits 必须是 1 到 ${MAX_COMMITS} 之间的整数`)
  }
  const sort = input.sort ?? 'date'
  if (sort !== 'date' && sort !== 'author-date' && sort !== 'topological') {
    throw new GitGraphError('sort 必须是 date、author-date 或 topological')
  }
  const glob = (input.glob ?? []).map(item => item.trim()).filter(item => item.length > 0)
  if (glob.length > MAX_BRANCH_FILTER) throw new GitGraphError(`glob 最多 ${MAX_BRANCH_FILTER} 项`)
  // Exact branch focus is bounded for the same reason as globs: the value is
  // joined into one bounded query, not an unbounded selector list.
  const branches = (input.branches ?? []).map(item => item.trim()).filter(item => item.length > 0)
  if (branches.length > MAX_BRANCH_FILTER) {
    throw new GitGraphError(`branches 最多 ${MAX_BRANCH_FILTER} 项`)
  }
  const search = (input.search ?? '').trim()
  return {
    ...input,
    maxCommits,
    all: input.all ?? true,
    firstParent: input.firstParent ?? false,
    sort,
    glob,
    branches,
    search,
    reflog: input.reflog ?? false,
  }
}

/** Case-insensitive substring match against the full search surface of a commit. */
function commitMatchesSearch(commit: GitGraphCommit, query: string): boolean {
  const needle = query.toLocaleLowerCase()
  const haystack = [
    commit.hash,
    commit.subject,
    commit.body ?? '',
    commit.author,
    commit.email,
    commit.date,
    commit.committerDate,
    ...commit.refs.map(ref => ref.name),
  ].join('\n').toLocaleLowerCase()
  return haystack.includes(needle)
}

/** Wire format for one branch row: full ref, tip, short name, symbolic target. */
const BRANCH_FORMAT = '%(refname)%00%(objectname)%00%(refname:short)%00%(symref)'

/** Pure parser for the branch listing, exported so it can be tested alone. */
export function parseBranches(stdout: string, currentBranch: string | null): GitGraphBranch[] {
  const branches: GitGraphBranch[] = []
  const aliases = new Map<string, string[]>()
  for (const line of stdout.split(/\r?\n/u)) {
    if (line.length === 0) continue
    const [refname, hash, short, symref] = line.split('\u0000')
    if (refname === undefined || hash === undefined || short === undefined) continue
    if (short.length === 0 || hash.length === 0) continue
    if (symref) {
      const alias = remoteTrackingNameFromRef(refname)
      if (alias && remoteTrackingNameFromRef(symref)) {
        const key = symref + '\0' + hash
        const names = aliases.get(key) ?? []
        names.push(alias)
        aliases.set(key, names)
      }
      continue
    }
    const kind = refname.startsWith('refs/heads/') ? 'local'
      : refname.startsWith('refs/remotes/') ? 'remote'
        : undefined
    if (kind === undefined) continue
    const name = refname.slice(kind === 'local' ? 'refs/heads/'.length : 'refs/remotes/'.length)
    branches.push({ name, hash, kind, isCurrent: kind === 'local' && name === currentBranch })
  }
  return branches.map(branch => {
    const names = aliases.get(branchRef(branch) + '\0' + branch.hash)
    return names ? { ...branch, aliases: names } : branch
  })
}

/**
 * Pin every branch label to the tip recorded in the same snapshot.
 *
 * A ref can move after the branch listing. Replace live branch decorations
 * with the listed tips and captured aliases. Tags and Stash use separate lookups.
 */
export function pinBranchTips(commits: readonly GitGraphCommit[], branches: readonly GitGraphBranch[], head: string | null): GitGraphCommit[] {
  const listed = new Set(branches.map(branchRef))
  const labels = new Map<string, GitGraphRef[]>()
  for (const branch of branches) {
    const ref: GitGraphRef = { kind: branch.kind === 'local' ? 'head' : 'remote', name: branch.name }
    const atTip = labels.get(branch.hash) ?? []
    atTip.push(ref)
    for (const alias of branch.aliases ?? []) {
      const full = 'refs/remotes/' + alias
      if (listed.has(full)) continue
      listed.add(full)
      atTip.push({ kind: 'remote', name: alias })
    }
    labels.set(branch.hash, atTip)
  }
  return commits.map(commit => {
    const kept = commit.refs.filter(ref => ref.kind === 'tag' || ref.kind === 'stash')
    return {
      ...commit,
      refs: [...kept, ...(labels.get(commit.hash) ?? [])],
      isHead: commit.hash === head,
    }
  })
}

/** Load every branch once per snapshot; one command covers local and remote. */
async function loadBranches(ctx: Context, cwd: string, currentBranch: string | null, signal: AbortSignal, globs: readonly string[] = []): Promise<GitGraphBranch[]> {
  // Delegate wildmatch (negation, ranges and malformed classes) to Git itself.
  // Preserve the UI's plain-prefix convention while constraining namespaces.
  const refs = globs.length === 0 ? ['refs/heads', 'refs/remotes']
    : globs.flatMap(pattern => {
      const suffix = /[*?[]/u.test(pattern) ? pattern : `${pattern}*`
      return [`refs/heads/${suffix}`, `refs/remotes/${suffix}`]
    })
  const result = await runGit(ctx, cwd, ['for-each-ref', `--format=${BRANCH_FORMAT}`, ...refs], signal)
  return parseBranches(result.stdout, currentBranch)
}

function workingDirectory(input: GitGraphInput, exec: GitGraphExecutionContext): string {
  const candidate = input.path?.trim() || exec.agent?.session.header.cwd || process.cwd()
  if (candidate.length === 0) throw new GitGraphError('path 不能为空')
  return resolve(candidate)
}

function isNotGitRepositoryError(error: unknown): boolean {
  return error instanceof GitGraphError && /not a git repository/iu.test(error.message)
}

function nonGitRepositorySnapshot(cwd: string): GitGraphSnapshot {
  return {
    path: cwd,
    state: 'not-git',
    branch: null,
    head: null,
    remotes: [],
    branches: [],
    workingTree: {
      changed: false,
      summary: '不是 Git 仓库',
    },
    commits: [],
    hasMore: false,
    searchTruncated: false,
  }
}

/** Load the bounded graph snapshot used by the model result and Client renderer. */
export async function loadGitGraph(
  ctx: Context,
  input: GitGraphInput,
  exec: GitGraphExecutionContext,
): Promise<GitGraphSnapshot> {
  const validated = validateInput(input)
  const requestedCwd = workingDirectory(validated, exec)
  let cwd = requestedCwd
  let status: GitCommandResult
  try {
    status = await runGit(ctx, cwd, ['status', '--porcelain=v1', '-b', '--untracked-files=normal'], exec.signal)
  } catch (error: unknown) {
    if (isNotGitRepositoryError(error)) return nonGitRepositorySnapshot(cwd)
    throw error
  }
  let statusInfo = parseGitStatus(status.stdout)
  cwd = await repositoryRoot(ctx, requestedCwd, exec.signal)
  // `rev-parse --verify HEAD` on a fresh repo (no commits yet) exits 128, so a
  // missing HEAD is treated as an empty repository, not a query failure.
  const readHead = async () => {
    const result = await runGit(ctx, cwd, ['rev-parse', '--verify', 'HEAD'], exec.signal, [0, 1, 128])
    return result.exitCode === 0 ? result.stdout.trim() || null : null
  }
  let head = await readHead()
  const remoteResult = await runGit(ctx, cwd, ['remote'], exec.signal)
  const remotes = remoteResult.stdout.split(/\r?\n/u).filter(name => name.length > 0)
  // Listed once per snapshot so the Client can jump to a branch tip and focus
  // exactly that branch without running any write command of its own.
  const hidden = new Set(validated.hiddenRemotes)
  const owners = [...remotes].sort((a, b) => b.length - a.length)
  const visibleRemote = (name: string) => !hidden.has(owners.find(remote => name.startsWith(remote + '/')) ?? '')
  const visibleBranches = async () => (await loadBranches(ctx, cwd, statusInfo.branch, exec.signal))
    .filter(branch => branch.kind !== 'remote' || visibleRemote(branch.name))
    .map(branch => branch.aliases === undefined ? branch : { ...branch, aliases: branch.aliases.filter(visibleRemote) })
  let branches = await visibleBranches()
  // Retry if the current branch moved between reading HEAD and its listed tip.
  const headMatchesBranch = () => statusInfo.branch === null
    || (branches.find(branch => branch.isCurrent)?.hash ?? null) === head
  if (!headMatchesBranch()) {
    statusInfo = parseGitStatus((await runGit(ctx, cwd, ['status', '--porcelain=v1', '-b', '--untracked-files=normal'], exec.signal)).stdout)
    head = await readHead()
    branches = await visibleBranches()
    if (!headMatchesBranch()) throw new GitGraphError('读取期间当前分支发生变化，请刷新')
  }
  const orderFlag = validated.sort === 'author-date' ? '--author-date-order'
    : validated.sort === 'topological' ? '--topo-order'
    : '--date-order'
  // Two filters select branches by resolving the real ref list and passing the
  // matched tips as fixed rev arguments. Exact names win when both are sent:
  // focusing one branch must never silently widen into a glob. Using the listed
  // commit id rather than the ref name keeps the branch list and the history on
  // the same tip even when a ref moves between the two commands.
  const nameFilterActive = validated.branches.length > 0 || validated.glob.length > 0
  const focusRef = validated.locate === true && validated.branches.length === 1 ? validated.branches[0] : undefined
  const globbed = validated.branches.length === 0 && validated.glob.length > 0
    ? await loadBranches(ctx, cwd, statusInfo.branch, exec.signal, validated.glob)
    : undefined
  // The glob listing only decides membership. Its hash is deliberately ignored:
  // the first branch listing owns this snapshot's tips, and log/labels must use
  // those same ids even when the ref moves between the two commands.
  const selectedBranches = validated.branches.length > 0
    ? branches.filter(branch => validated.branches.includes(branchRef(branch)))
    : globbed === undefined
      ? []
      : branches.filter(branch => globbed.some(match => branchRef(match) === branchRef(branch)))
  // Git is the only wildcard implementation. This extra listing only asks
  // whether the current glob still selects the exact branch being located.
  let focusGlob: string[] = []
  if (focusRef !== undefined && validated.glob.length > 0) {
    const focusMatches = await loadBranches(ctx, cwd, statusInfo.branch, exec.signal, validated.glob)
    if (focusMatches.some(branch => branchRef(branch) === focusRef)) focusGlob = validated.glob
  }
  const refArgs = nameFilterActive
    ? [...new Set(selectedBranches.map(branch => branch.hash))]
    : !validated.all ? (head === null ? [] : [head]) : hidden.size === 0 ? ['--all', ...(head === null ? [] : [head])] : [
      '--branches', '--tags', ...branches.filter(branch => branch.kind === 'remote').map(branch => branch.hash), ...(head ? [head] : []),
    ]
  // Older stash entries live only in the refs/stash reflog. Add their exact
  // commits to the same walk so they appear as graph nodes without one Git
  // process per node. Branch-filtered views deliberately keep their scope.
  const stashEntries = nameFilterActive || !validated.all ? [] : await loadStashes(ctx, cwd, exec.signal)
  const stashHints = stashEntries.map(stash => stash.hash)
  const historyRevisions = [...new Set([...refArgs, ...stashHints])]
  // A branch filter that matches nothing yields an empty graph rather than
  // falling back to HEAD history. The repository itself may still be non-empty.
  if (nameFilterActive && selectedBranches.length === 0) {
    return {
      path: cwd,
      state: head === null ? 'empty' : 'ready',
      branch: statusInfo.branch,
      head,
      remotes,
      branches,
      workingTree: {
        changed: statusInfo.changed,
        summary: statusInfo.summary,
      },
      commits: [],
      hasMore: false,
      searchTruncated: false,
      ...(focusRef === undefined ? {} : {
        focus: { ref: focusRef, tip: null, search: '', glob: focusGlob } satisfies GitGraphBranchFocus,
      }),
    }
  }
  // Search scans beyond the displayed page up to its explicit resource budget;
  // paging is applied to matches and truncation is reported independently.
  // An exact focus first needs the tip record to judge search against that one
  // tip, so it requests the search-sized scan even if the search is later
  // cleared.
  const searching = validated.search.length > 0
  // One extra record detects truncation without presenting it as a search hit.
  const cap = searching ? MAX_SEARCH_COMMITS + 1 : validated.maxCommits + 1
  const file = validated.fileHistory
  if (file) {
    assertValidHash(file.hash)
    assertRepoRelativePath(file.path, cwd)
  }
  const logArgs = [
    'log',
    '-z',
    '--decorate=full',
    '--decorate-refs=HEAD',
    '--decorate-refs=refs/heads/*',
    '--decorate-refs=refs/remotes/*',
    '--decorate-refs=refs/tags/*',
    '--decorate-refs=refs/stash',
    ...(file ? ['--follow', file.hash] : historyRevisions),
    orderFlag,
    ...(validated.firstParent ? ['--first-parent'] : []),
    ...(validated.reflog ? ['--reflog'] : []),
    `--max-count=${cap}`,
    `--format=${searching ? LOG_FORMAT_SEARCH : LOG_FORMAT}`,
    ...(file ? ['--', file.path] : []),
  ]
  // A fresh repository (no commits) makes `git log` exit 128 with "Needed a
  // single revision"; treat that as an empty repository, not a failure.
  let log: GitCommandResult
  try {
    log = await runGit(ctx, cwd, logArgs, exec.signal)
  } catch (error: unknown) {
    if (error instanceof GitGraphError && /Needed a single revision|does not have any commits/iu.test(error.message)) {
      log = { exitCode: 128, signal: null, stdout: '', stderr: '' }
    } else {
      throw error
    }
  }
  const records = parseGitLog(log.stdout, searching)
  const baseHistory = pinBranchTips(records, branches, head)
  // Older stash entries are reachable through reflog hashes but do not carry a
  // ref decoration. Attach their exact selectors to the loaded commit rows so
  // every graph stash node opens the same verified detail as metadata.
  const stashLabels = new Map(stashEntries.map(stash => [stash.hash, stash.selector]))
  const parsed = baseHistory.map(commit => {
    const selector = stashLabels.get(commit.hash)
    if (selector === undefined || commit.refs.some(ref => ref.kind === 'stash' && ref.name === selector)) return commit
    return { ...commit, refs: [...commit.refs.filter(ref => ref.kind !== 'stash'), { kind: 'stash' as const, name: selector }] }
  })
  // The exact branch tip is the authority for its own search and glob. Resolve
  // both against this one snapshot instead of keeping a judgement made for an
  // earlier commit or reimplementing Git wildcards in the browser.
  const focusTip = focusRef === undefined
    ? undefined
    : parsed.find(commit => commit.hash === selectedBranches[0]?.hash)
  const effectiveSearch = focusRef === undefined
    ? validated.search
    : focusTip === undefined || validated.search.length === 0
      ? ''
      : commitMatchesSearch(focusTip, validated.search) ? validated.search : ''
  const activeSearch = effectiveSearch.length > 0
  const searchTruncated = activeSearch && parsed.length > MAX_SEARCH_COMMITS
  const allCommits = (activeSearch ? parsed.slice(0, MAX_SEARCH_COMMITS) : parsed)
  const searched = activeSearch
    ? allCommits.filter(commit => commitMatchesSearch(commit, effectiveSearch))
    : allCommits
  const hasMore = searched.length > validated.maxCommits
  const commits = searched.slice(0, validated.maxCommits)
  return {
    path: cwd,
    state: allCommits.length === 0 ? 'empty' : 'ready',
    branch: statusInfo.branch,
    head,
    remotes,
    branches,
    workingTree: {
      changed: statusInfo.changed,
      summary: statusInfo.summary,
    },
    commits: validated.headAncestry && head !== null ? await markHeadAncestry(ctx, cwd, commits, head, exec.signal) : commits,
    hasMore,
    searchTruncated,
    ...(focusRef === undefined ? {} : {
      focus: { ref: focusRef, tip: focusTip?.hash ?? null, search: effectiveSearch, glob: focusGlob } satisfies GitGraphBranchFocus,
    }),
  }
}

/* ------------------------------------------------------------------ *
 * Phase 0 — read-only data pipeline (commit details, tags, stashes,
 * config, working-tree inventory). Pure parsers are exported for tests;
 * command loaders reuse the no-shell runGit seam.
 * ------------------------------------------------------------------ */

/** NUL/record separator used between records and fields (matches the log). */
const DETAILS_FORMAT = [
  '%H',      // 0 hash
  '%P',      // 1 parents
  '%aN',     // 2 author name
  '%aE',     // 3 author email
  '%aI',     // 4 author ISO date
  '%cN',     // 5 committer name
  '%cE',     // 6 committer email
  '%cI',     // 7 committer ISO date
  '%G?',     // 8 signature status (G/U/X/Y/R/E/B or empty)
  '%GS',     // 9 signature signer
  '%GK',     // 10 signature key
  '%B',      // 11 body
].join('%x00')

const DETAILS_FIELD_COUNT = 12

/** Parse an empty-or-status signature string ("", or G/U/X/Y/R/E/B) into a signature. */
export function parseSignatureStatus(status: string, signer: string, key: string): GitGraphSignature | null {
  const trimmed = status.trim()
  if (trimmed.length === 0) return null
  const statuses: GitGraphSignatureStatus[] = ['G', 'U', 'X', 'Y', 'R', 'E', 'B']
  if (!(statuses as string[]).includes(trimmed)) return null
  return {
    status: trimmed as GitGraphSignatureStatus,
    key: key.trim() || null,
    signer: signer.trim() || null,
  }
}

/** Parse one `git show --quiet` details record into a details object. */
function parseCommitDetailsRecord(record: string): GitGraphCommitDetails {
  const fields = record.split('\u0000')
  if (fields.length < DETAILS_FIELD_COUNT) throw new GitGraphError('Git commit details 输出格式不完整')
  const [
    hash, parents, author, authorEmail, authorDate,
    committer, committerEmail, committerDate, sigStatus, sigSigner, sigKey, body,
  ] = fields
  // Root commits have no parents, so `parents` is allowed to be empty; the
  // remaining header fields must all be populated.
  for (const field of [hash, author, authorEmail, authorDate, committer, committerEmail, committerDate]) {
    if (field === undefined || field.length === 0) throw new GitGraphError('Git commit details 包含空字段')
  }
  return {
    hash: hash!,
    parents: parents!.length === 0 ? [] : parents!.split(' '),
    author: author!,
    authorEmail: authorEmail!,
    committer: committer!,
    committerEmail: committerEmail!,
    timestamps: {
      authorDate: authorDate!,
      committerDate: committerDate!,
    },
    signature: parseSignatureStatus(sigStatus ?? '', sigSigner ?? '', sigKey ?? ''),
    body: (body ?? '').replace(/\s+$/u, ''),
    fileChanges: [],
  }
}

/** Parse the whole `git show --quiet` stream (may contain one record). */
export function parseCommitDetails(text: string): GitGraphCommitDetails {
  return parseCommitDetailsRecord(text)
}

/** Parse `git diff-tree/diff --name-status -z` records into path/status pairs. */
export function parseDiffNameStatus(text: string): Array<{ readonly type: GitGraphFileChange['type']; readonly oldPath: string; readonly newPath: string }> {
  const tokens = text.split('\u0000')
  const result: Array<{ readonly type: GitGraphFileChange['type']; readonly oldPath: string; readonly newPath: string }> = []
  let i = 0
  while (i < tokens.length) {
    const statusToken = tokens[i]
    if (statusToken === undefined || statusToken.length === 0) { i += 1; continue }
    // Rename/copy status come as "R100" / "C80" with two paths after.
    const isRename = /^[RC]/u.test(statusToken)
    if (isRename) {
      const oldPath = tokens[i + 1]
      const newPath = tokens[i + 2]
      if (oldPath === undefined || newPath === undefined) throw new GitGraphError('Git diff name-status 重命名记录不完整')
      result.push({ type: 'R', oldPath, newPath })
      i += 3
    } else {
      const path = tokens[i + 1]
      if (path === undefined) throw new GitGraphError('Git diff name-status 记录不完整')
      const type = (statusToken[0] ?? 'M') as GitGraphFileChange['type']
      result.push({ type, oldPath: path, newPath: path })
      i += 2
    }
  }
  return result
}

/** Parse `git diff-tree/diff --numstat -z` records: "add\tdel\tpath" (or old/new for renames). */
export function parseDiffNumStat(text: string): Map<string, { readonly additions: number | null; readonly deletions: number | null }> {
  // With -z a rename has an empty path field followed by old/new NUL tokens.
  // Read only the first two TAB separators; a filename may itself contain TAB.
  const records = text.split('\u0000')
  const map = new Map<string, { readonly additions: number | null; readonly deletions: number | null }>()
  let index = 0
  while (index < records.length) {
    const record = records[index++]
    if (record === undefined || record.length === 0) continue
    const fields = /^(-|\d+)\t(-|\d+)\t([\s\S]*)$/u.exec(record)
    if (fields === null) throw new GitGraphError('Git numstat 记录格式不完整')
    let path = fields[3] ?? ''
    if (path.length === 0) {
      const oldPath = records[index++]
      const newPath = records[index++]
      if (!oldPath || !newPath) throw new GitGraphError('Git numstat 重命名记录不完整')
      path = newPath
    }
    const additions = fields[1] === '-' ? null : Number(fields[1])
    const deletions = fields[2] === '-' ? null : Number(fields[2])
    if ((additions !== null && !Number.isSafeInteger(additions)) || (deletions !== null && !Number.isSafeInteger(deletions))) {
      throw new GitGraphError('Git numstat 行数超出安全整数范围')
    }
    map.set(path, { additions, deletions })
  }
  return map
}

/** Merge name-status and numstat into file changes (reusing vscode semantics). */
export function mergeFileChanges(
  nameStatus: ReadonlyArray<{ readonly type: GitGraphFileChange['type']; readonly oldPath: string; readonly newPath: string }>,
  numStat: Map<string, { readonly additions: number | null; readonly deletions: number | null }>,
): GitGraphFileChange[] {
  return nameStatus.map(entry => {
    const stat = numStat.get(entry.newPath)
    if (stat === undefined) throw new GitGraphError(`Git numstat 缺少文件记录：${entry.newPath}`)
    return {
      type: entry.type,
      oldPath: entry.oldPath,
      newPath: entry.newPath,
      additions: stat?.additions ?? null,
      deletions: stat?.deletions ?? null,
    }
  })
}

/**
 * Load the full details of one commit: `git show --quiet` for the header +
 * `diff-tree --name-status/--numstat` against its first parent (or root).
 */
export async function loadCommitDetails(
  ctx: Context,
  cwd: string,
  hash: string,
  signal: AbortSignal,
  relationsOnly = false,
): Promise<GitGraphCommitDetails> {
  assertValidHash(hash)
  const show = await runGit(ctx, cwd, ['show', '--quiet', hash, `--format=${DETAILS_FORMAT}`], signal)
  const details = parseCommitDetails(show.stdout)
  const inspection = relationsOnly ? await inspectCommit(ctx, cwd, { hash }, signal) : undefined
  const fileChanges = relationsOnly ? [] : await loadChangeInventory(ctx, cwd,
    [details.parents[0] ?? await firstParentOrEmptyTree(ctx, cwd, hash, signal), hash], signal)
  return {
    ...details,
    ...(inspection === undefined ? {} : { inspection }),
    body: relationsOnly ? '' : details.body,
    fileChanges,
  }
}

/** Parse `git reflog refs/stash --format=<fmt>` into stash entries. */
export function parseStashReflog(text: string): GitGraphStash[] {
  const stashes: GitGraphStash[] = []
  for (const fields of gitRecords(text, 7)) {
    const [hash, parents, selector, author, email, date, subject] = fields
    if (hash === undefined || parents === undefined || selector === undefined || author === undefined || email === undefined || date === undefined || subject === undefined) {
      throw new GitGraphError('Git stash reflog 包含空字段')
    }
    const parentHashes = parents.length === 0 ? [] : parents.split(' ')
    const baseHash = parentHashes[0] ?? ''
    // A 3-parent stash has an untracked-files commit as the third parent.
    const untrackedFilesHash = parentHashes.length >= 3 ? parentHashes[2] ?? null : null
    stashes.push({
      selector,
      hash,
      baseHash,
      untrackedFilesHash,
      author,
      email,
      date,
      message: subject,
    })
  }
  return stashes
}

/** Load all stashes (`git reflog refs/stash`). */
export async function loadStashes(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphStash[]> {
  const stashFormat = ['%H', '%P', '%gD', '%aN', '%aE', '%aI', '%s'].join('%x00')
  // When no stash exists, `git reflog refs/stash` exits 128 ("bad revision").
  // Those exit codes mean "no stashes", not a query failure.
  const result = await runGit(ctx, cwd, ['reflog', '-z', `--format=${stashFormat}`, 'refs/stash', '--'], signal, [0, 1, 128])
  if (result.exitCode !== 0 && result.stdout.trim().length === 0) return []
  return parseStashReflog(result.stdout)
}

/** Load one bounded summary batch for an exact commit and its direct relations. */
/** Excluding HEAD leaves exactly the divergent history. Bound each walk, and
 * ask Git directly for unresolved rows if it hit the limit before finishing. */
async function markHeadAncestry(ctx: Context, root: string, rows: GitGraphCommit[], head: string, signal: AbortSignal): Promise<GitGraphCommit[]> {
  const marked: GitGraphCommit[] = []
  for (let start = 0; start < rows.length; start += 128) {
    const batch = rows.slice(start, start + 128)
    const limit = 256
    const walk = await runGit(ctx, root, ['rev-list', '--max-count=' + limit, ...batch.map(row => row.hash), '^' + head, '--'], signal)
    const outside = new Set(walk.stdout.trim().split(/\s+/u).filter(Boolean))
    for (const row of batch) {
      let headAncestor = !outside.has(row.hash)
      if (headAncestor && outside.size === limit && row.hash !== head) {
        const result = await runGit(ctx, root, ['merge-base', '--is-ancestor', row.hash, head], signal, [0, 1])
        headAncestor = result.exitCode === 0
      }
      marked.push({ ...row, headAncestor })
    }
  }
  return marked
}

async function loadCommitSummaries(ctx: Context, root: string, hashes: readonly string[], signal: AbortSignal): Promise<GitGraphCommit[]> {
  const unique = [...new Set(hashes)]
  if (unique.length === 0) return []
  const result = await runGit(ctx, root, [
    'log', '-z', '--no-walk=unsorted', '--decorate=full',
    '--decorate-refs=HEAD', '--decorate-refs=refs/heads/*', '--decorate-refs=refs/remotes/*',
    '--decorate-refs=refs/tags/*', '--decorate-refs=refs/stash',
    `--format=${LOG_FORMAT}`, ...unique, '--',
  ], signal)
  return parseGitLog(result.stdout, false)
}

/**
 * Resolve one exact commit through Git itself. This is the single batch source
 * for both inline commit relations and exact-hash location: branches/tags use one
 * `for-each-ref --contains`, HEAD one ancestry query, and children/stash
 * containment one bounded topology walk. The UI never infers absence from an
 * unloaded page.
 */
export async function inspectCommit(
  ctx: Context,
  cwd: string,
  request: { readonly hash: string },
  signal: AbortSignal,
): Promise<GitGraphCommitInspection> {
  assertValidHash(request.hash)
  const hash = request.hash.toLowerCase()
  const root = await repositoryRoot(ctx, cwd, signal)
  const exists = await runGit(ctx, root, ['cat-file', '-e', `${hash}^{commit}`], signal, [0, 1, 128])
  if (exists.exitCode !== 0) throw new GitObjectMissingError('本地缺少该提交对象（可能已被回收、属于浅克隆边界或不在当前仓库）')

  const rawCommit = (await runGit(ctx, root, ['cat-file', 'commit', hash], signal)).stdout
  const header = rawCommit.split('\n\n', 1)[0] ?? ''
  const parents = [...header.matchAll(/^parent ([0-9a-f]{40,64})$/gmu)].map(match => match[1]!)
  let complete = true

  // One topology walk supplies direct children and modest stash ancestry.
  const parentMap = new Map<string, string[]>()
  const stashes = await loadStashes(ctx, root, signal)
  try {
    const graph = await runGit(ctx, root, ['rev-list', '--parents', '--all', ...stashes.map(stash => stash.hash), '--'], signal)
    for (const line of graph.stdout.split(/\r?\n/u)) {
      const [child, ...lineParents] = line.trim().split(/\s+/u).filter(Boolean)
      if (child !== undefined && COMMIT_HASH_PATTERN.test(child)) parentMap.set(child, lineParents)
    }
  } catch {
    // An incomplete topology is reported as unknown, never as a negative.
    complete = false
  }
  const children = [...parentMap].filter(([, lineParents]) => lineParents.includes(hash)).map(([child]) => child)

  let head = false
  let headHash: string | undefined
  try {
    const headResult = await runGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal, [0, 1, 128])
    if (headResult.exitCode === 0 && headResult.stdout.trim().length > 0) {
      headHash = headResult.stdout.trim()
      const contained = await runGit(ctx, root, ['merge-base', '--is-ancestor', hash, headHash], signal, [0, 1, 128])
      head = contained.exitCode === 0
      if (contained.exitCode !== 0 && contained.exitCode !== 1) complete = false
    }
  } catch {
    complete = false
  }

  const branches: string[] = []
  const tags: string[] = []
  try {
    const refs = await runGit(ctx, root, ['for-each-ref', `--contains=${hash}`, '--format=%(refname)', 'refs/heads', 'refs/remotes', 'refs/tags'], signal)
    for (const ref of refs.stdout.split(/\r?\n/u).map(value => value.trim()).filter(Boolean)) {
      if (ref.startsWith('refs/heads/')) branches.push(ref.slice('refs/heads/'.length))
      else if (ref.startsWith('refs/remotes/')) branches.push(ref.slice('refs/remotes/'.length))
      else if (ref.startsWith('refs/tags/')) tags.push(ref.slice('refs/tags/'.length))
    }
  } catch {
    complete = false
  }

  const isAncestorOf = (start: string, needle: string): boolean => {
    const seen = new Set<string>()
    const queue = [start]
    while (queue.length > 0) {
      const current = queue.pop()
      if (current === undefined || seen.has(current)) continue
      if (current === needle) return true
      seen.add(current)
      const lineParents = parentMap.get(current)
      if (lineParents !== undefined) queue.push(...lineParents)
    }
    return false
  }
  const stashesContained: string[] = []
  if (complete) {
    for (const stash of stashes) {
      // Walking from the stash itself includes its index and untracked parents.
      if (isAncestorOf(stash.hash, hash)) {
        stashesContained.push(stash.selector)
      }
    }
  }

  let shallow = false
  const shallowRepo = await runGit(ctx, root, ['rev-parse', '--is-shallow-repository'], signal)
  const isShallow = shallowRepo.stdout.trim() === 'true'
  const existingParents: string[] = []
  for (const parent of parents) {
    const present = await runGit(ctx, root, ['cat-file', '-e', `${parent}^{commit}`], signal, [0, 1, 128])
    if (present.exitCode === 0) existingParents.push(parent)
    else if (isShallow) shallow = true
    else complete = false
  }
  const summaries = await loadCommitSummaries(ctx, root, [hash, ...existingParents, ...children], signal)
  const rows = headHash === undefined ? summaries : await markHeadAncestry(ctx, root, summaries, headHash, signal)
  const commit = rows.find(row => row.hash === hash)
  if (commit === undefined) throw new GitGraphError('无法读取该提交的摘要')
  return {
    hash,
    commit,
    rows,
    parents,
    children,
    head,
    branches,
    tags,
    stashes: stashesContained,
    shallow,
    complete,
    unreachable: complete && !head && branches.length === 0 && tags.length === 0 && stashesContained.length === 0,
  }
}


/**
 * Parse `git verify-tag --raw` status without treating "a signature exists" as
 * trustworthy. Trust comes only from an explicit full/ultimate GPG trust line;
 * good-but-unvalidated signatures remain `U`.
 */
export function parseTagVerification(output: string, verified: boolean): GitGraphSignature {
  let status: GitGraphSignatureStatus = 'E'
  if (/\[GNUPG:\] BADSIG\b/u.test(output)) status = 'B'
  else if (/\[GNUPG:\] REVKEYSIG\b/u.test(output)) status = 'R'
  else if (/\[GNUPG:\] EXPKEYSIG\b/u.test(output)) status = 'Y'
  else if (/\[GNUPG:\] EXPSIG\b/u.test(output)) status = 'X'
  else if (/\[GNUPG:\] (?:ERRSIG|NO_PUBKEY)\b/u.test(output)) status = 'E'
  else if (/\[GNUPG:\] (?:GOODSIG|VALIDSIG)\b/u.test(output)) {
    status = verified && /\[GNUPG:\] TRUST_(?:FULLY|ULTIMATE)\b/u.test(output) ? 'G' : 'U'
  } else if (/Good ["']?git["']? signature/iu.test(output)) {
    status = verified ? 'G' : 'U'
  }
  const gpgSigner = /\[GNUPG:\] GOODSIG [0-9A-F]+ (.+)$/mu.exec(output)?.[1]?.trim()
  const sshSigner = /Good ["']?git["']? signature for (.+?) with /iu.exec(output)?.[1]?.trim()
  const key = /\[GNUPG:\] VALIDSIG ([0-9A-F]+)/u.exec(output)?.[1]
    ?? /with (?:RSA|ED25519|ECDSA|DSA) key (SHA256:[A-Za-z0-9+/=]+)/iu.exec(output)?.[1]
    ?? null
  return { status, key, signer: gpgSigner ?? sshSigner ?? null }
}

/** Verify an annotated tag when Git/GPG can do so; a marker alone stays E. */
async function verifyTagSignature(ctx: Context, root: string, tag: string, signal: AbortSignal): Promise<GitGraphSignature> {
  const result = await runGit(ctx, root, ['verify-tag', '--raw', `refs/tags/${tag}`], signal, [0, 1, 128])
  return parseTagVerification(`${result.stdout}\n${result.stderr}`, result.exitCode === 0)
}

/** Load all tags and their details in one bounded subprocess capture. */
export async function loadTags(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphTag[]> {
  const fields = [
    '%(objectname)', '%(objecttype)', '%(refname)', '%(*objectname)', '%(*objecttype)',
    '%(taggername)', '%(taggeremail)', '%(taggerdate:iso-strict)', '%(contents:signature)', '%(contents)',
  ]
  const result = await runGit(ctx, cwd, ['for-each-ref', 'refs/tags', `--format=${fields.join('%00')}%00`], signal)
  const tokens = result.stdout.split('\u0000')
  const tags: GitGraphTag[] = []
  for (let index = 0; index + 9 < tokens.length; index += 10) {
    const [rawHash = '', objectType = '', ref = '', rawTarget = '', targetType = '', tagger = '',
      email = '', date = '', signature = '', rawMessage = ''] = tokens.slice(index, index + 10)
    const objectHash = rawHash.replace(/^[\r\n]+/u, '')
    if (!ref.startsWith('refs/tags/') || objectHash.length === 0) throw new GitGraphError('Git tag 输出格式不完整')
    const annotated = objectType === 'tag'
    const dereferenced = rawTarget.replace(/^[\r\n]+/u, '')
    const targetHash = dereferenced || (annotated ? undefined : objectHash)
    const targetKind = targetType || (annotated ? undefined : objectType)
    const message = rawMessage
      .replace(/\r?\n-----BEGIN (?:PGP|SSH) SIGNATURE-----[\s\S]*$/u, '')
      .replace(/\s+$/u, '')
    const hasSignature = signature.trim().length > 0
    tags.push({
      name: ref.slice('refs/tags/'.length),
      annotated,
      objectHash,
      ...(targetHash === undefined ? {} : { targetHash }),
      ...(targetKind === undefined ? {} : { targetType: targetKind }),
      detail: annotated ? {
        objectHash,
        ...(targetHash === undefined ? {} : { targetHash }),
        ...(targetKind === undefined ? {} : { targetType: targetKind }),
        tagger: tagger.trim(),
        taggerEmail: email.trim(),
        taggerDate: date,
        message,
        // Only GPG's actual verification result is trusted. Seeing signature
        // armor without a verifier result remains "cannot verify".
        signature: hasSignature
          ? await verifyTagSignature(ctx, cwd, ref.slice('refs/tags/'.length), signal)
          : null,
      } : null,
    })
  }
  return tags
}

/** Parse `git status -s --porcelain -z` into modified/deleted/untracked inventories. */
export function parseWorkingTreeStatus(text: string): GitGraphWorkingTree & { readonly conflicts: readonly string[] } {
  const tokens = text.split('\u0000').filter(t => t.length > 0)
  const modified: string[] = []
  const deleted: string[] = []
  const untracked: string[] = []
  const conflicts: string[] = []
  let i = 0
  while (i < tokens.length) {
    const token = tokens[i]
    if (token === undefined) break
    // In porcelain v1 -z the destination comes first; the next token is the
    // source path. Both index and worktree columns can report a rename/copy.
    const status = token.slice(0, 2)
    const path = token.slice(3)
    const consumedPath = path.length > 0
    i += /[RC]/u.test(status) ? 2 : 1
    if (consumedPath && path.length > 0) {
      if (['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'].includes(status)) { conflicts.push(path); modified.push(path) }
      else if (status.includes('D') && !status.includes('A')) deleted.push(path)
      else if (status.startsWith('?')) untracked.push(path)
      else modified.push(path)
    }
  }
  const changed = modified.length > 0 || deleted.length > 0 || untracked.length > 0
  return { changed, deleted, untracked, modified, conflicts }
}

/* ------------------------------------------------------------------ *
 * On-demand file read and commit comparison (tickets 04).
 * Paths are validated to stay repo-relative; no shell is used.
 * ------------------------------------------------------------------ */

/** Per-file content cap for `gitGraph/readFile`. */
export const FILE_MAX_BYTES = 1 * 1024 * 1024

/**
 * Reject absolute paths, NUL bytes and path traversal outside the repository.
 * Git reports every path in its output relative to the repository root, so
 * `root` is that top level — never the session working directory, which may be
 * a subdirectory of it.
 */
export function assertRepoRelativePath(path: string, root: string): void {
  if (path.length === 0) throw new GitGraphError('文件路径不能为空')
  if (path.includes('\u0000')) throw new GitGraphError('文件路径不能包含 NUL 字节')
  if (path.startsWith('/') || path.startsWith('\\')) throw new GitGraphError('文件路径不能是绝对路径')
  if (/^[A-Za-z]:/u.test(path)) throw new GitGraphError('文件路径不能包含盘符')
  const parts = path.split(/[/\\]+/u)
  if (parts.includes('..')) throw new GitGraphError('文件路径不能包含路径穿越')
  const resolved = resolve(root, path)
  const within = relative(resolve(root), resolved)
  if (within === '..' || within.startsWith(`..${sep}`) || isAbsolute(within)) {
    throw new GitGraphError('文件路径超出工作区范围')
  }
  if (within.length === 0) throw new GitGraphError('文件路径不能指向工作区本身')
}

/**
 * Resolve the repository top level for a working directory that may be any
 * subdirectory of it. Every path Git prints — and every path this module uses
 * as a pathspec or file-system path — is relative to that root, while a bare
 * pathspec is resolved against the process working directory. Reading files and
 * diffs therefore run at the root, so both sides agree.
 */
export async function repositoryRoot(ctx: Context, cwd: string, signal: AbortSignal): Promise<string> {
  const result = await runGit(ctx, cwd, ['rev-parse', '--show-toplevel'], signal)
  const root = result.stdout.trim()
  // A worktree-less (bare) or unusual layout still resolves paths the old way.
  return root.length === 0 ? cwd : resolve(root)
}

function missingPath(error: NodeJS.ErrnoException): null {
  if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null
  throw error
}

/** Use Git's config parser for quoted paths and preserve whitespace in their values. */
async function declaredSubmodulePaths(ctx: Context, root: string, signal: AbortSignal): Promise<string[]> {
  const file = await lstat(resolve(root, '.gitmodules')).catch(missingPath)
  if (file?.isFile() !== true) return []
  const result = await runGit(ctx, root, [
    'config', '--no-includes', '--file', '.gitmodules', '--null', '--get-regexp', '^submodule\\..*\\.path$',
  ], signal, [0, 1])
  const paths = new Set<string>()
  for (const entry of result.stdout.split('\u0000')) {
    const newline = entry.indexOf('\n')
    if (newline < 0) continue
    const path = entry.slice(newline + 1)
    // Only canonical relative Git paths may be used as repository identifiers.
    if (!isRepositoryPath(path)) continue
    paths.add(path)
  }
  return [...paths]
}

/** Only resolved gitlinks in the current repository's own index can be selected. */
async function indexedGitlinks(ctx: Context, root: string, signal: AbortSignal, path?: string): Promise<string[]> {
  const result = await runGit(ctx, root, ['ls-files', '--stage', '-z', '--', ...(path === undefined ? [] : [path])], signal, [0], async handle => {
    if (handle.stdout === undefined) throw new GitGraphError('Git 索引输出不可用')
    const links: string[] = []
    let pending = ''
    for await (const chunk of handle.stdout.setEncoding('utf8') as AsyncIterable<string>) {
      const records = (pending + chunk).split('\u0000')
      pending = records.pop() ?? ''
      if (pending.length > OUTPUT_MAX_BYTES) {
        throw new GitOutputLimitError('单条 Git 索引记录超过读取上限')
      }
      for (const entry of records) {
        const tab = entry.indexOf('\t')
        if (tab >= 0 && /^160000 [0-9a-f]+ 0$/u.test(entry.slice(0, tab))) links.push(entry.slice(tab + 1))
      }
    }
    if (pending.length !== 0) throw new GitGraphError('Git 索引记录不完整')
    return links
  })
  return result.stdout
}

/** Stable reasons an explicitly added repository path is refused. */
export type GitRepositoryAddFailure =
  | 'invalid'
  | 'outside-workspace'
  | 'not-repository'
  | 'not-worktree-root'
  | 'permission'
  | 'unavailable'

export class GitRepositoryAddError extends GitGraphError {
  readonly category: GitRepositoryAddFailure

  constructor(category: GitRepositoryAddFailure, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'GitRepositoryAddError'
    this.category = category
  }
}

/** Scan and probe limits keep one refresh bounded even in a large workspace. */
const SCAN_DIRECTORY_LIMIT = 2000
const SCAN_ENTRY_LIMIT = 6000
const SCAN_REPOSITORY_LIMIT = 200
const SUBMODULE_RECURSION_LIMIT = 16
const SUBMODULE_PROBE_LIMIT = 240
const SKIP_SCAN_NAMES = new Set(['.git', 'node_modules', '.pnpm'])

interface ScanBudget {
  directories: number
  entries: number
  repositories: number
  probes: number
}

interface MutableRepository {
  id: GitGraphRepositoryId
  path: string
  label: string
  kind: GitGraphRepository['kind']
  available: boolean
  added: boolean
  root: string | null
}

interface DiscoveryState {
  workspace: string
  main: string | null
  entries: MutableRepository[]
  byRoot: Map<string, MutableRepository>
  ids: Set<string>
  recursed: Set<string>
  budget: ScanBudget
}

interface SubmoduleCandidate {
  readonly path: string
  readonly root: string | null
}

function pathWithin(root: string, target: string): boolean {
  const value = relative(root, target)
  return value === '' || (value !== '..' && !value.startsWith(`..${sep}`) && !isAbsolute(value))
}

function workspaceRelative(workspace: string, target: string): string | null {
  if (!pathWithin(workspace, target)) return null
  const value = relative(workspace, target).split(sep).join('/')
  return isRepositoryPath(value) ? value : null
}

function fsFailure(error: unknown): 'missing' | 'permission' | 'other' {
  const code = (error as NodeJS.ErrnoException | undefined)?.code
  if (code === 'ENOENT' || code === 'ENOTDIR') return 'missing'
  if (code === 'EACCES' || code === 'EPERM') return 'permission'
  return 'other'
}

async function canonicalWorkspace(cwd: string): Promise<string> {
  const absolute = resolve(cwd)
  return await realpath(absolute).catch(() => absolute)
}

async function requiredWorkspace(cwd: string): Promise<string> {
  const absolute = resolve(cwd)
  try {
    return await realpath(absolute)
  } catch (error: unknown) {
    const failure = fsFailure(error)
    if (failure === 'permission') {
      throw new GitRepositoryAddError('permission', '无法访问当前工作区', { cause: error })
    }
    throw new GitRepositoryAddError('unavailable', '当前工作区不存在或已失效', { cause: error })
  }
}

async function hasGitMarker(directory: string): Promise<boolean> {
  try {
    const marker = await lstat(join(directory, '.git'))
    return !marker.isSymbolicLink() && (marker.isDirectory() || marker.isFile())
  } catch (error: unknown) {
    if (fsFailure(error) === 'missing') return false
    throw error
  }
}

/** The nearest Git worktree root, or null when the directory is outside one. */
async function nearestWorktreeRoot(ctx: Context, directory: string, signal: AbortSignal): Promise<string | null> {
  const result = await runGit(ctx, directory, ['rev-parse', '--show-toplevel'], signal, [0, 128])
  if (result.exitCode !== 0) return null
  const text = result.stdout.trim()
  if (text.length === 0) return null
  const root = await realpath(resolve(directory, text)).catch(() => resolve(directory, text))
  return root
}

async function submoduleRoot(ctx: Context, root: string, path: string, signal: AbortSignal): Promise<string | null> {
  const candidate = resolve(root, path)
  const actual = await realpath(candidate).catch(missingPath)
  // An aliased path must not redirect the browser to another working tree.
  if (actual === null || relative(candidate, actual) !== '') return null
  if (!(await lstat(actual).catch(missingPath))?.isDirectory()) return null
  const top = await nearestWorktreeRoot(ctx, actual, signal)
  // Git walks up from an uninitialized module directory to the superproject.
  return top !== null && relative(actual, top) === '' ? actual : null
}

/**
 * Resolve one workspace-relative directory without ever following a link. Every
 * component is checked, so replacing an intermediate directory with a junction
 * after it was added cannot redirect a later read outside the workspace.
 */
async function workspaceDirectory(workspace: string, path: string): Promise<string> {
  if (!isRepositoryPath(path)) {
    throw new GitRepositoryAddError('invalid', '仓库路径必须是工作区内的相对路径')
  }
  let current = workspace
  for (const part of path.split('/')) {
    current = resolve(current, part)
    let info
    try {
      info = await lstat(current)
    } catch (error: unknown) {
      const failure = fsFailure(error)
      if (failure === 'permission') {
        throw new GitRepositoryAddError('permission', '无法访问该仓库路径', { cause: error })
      }
      if (failure === 'missing') {
        throw new GitRepositoryAddError('unavailable', '仓库路径不存在或已失效', { cause: error })
      }
      throw new GitRepositoryAddError('unavailable', '无法读取该仓库路径', { cause: error })
    }
    if (info.isSymbolicLink()) {
      throw new GitRepositoryAddError('outside-workspace', '仓库路径不能包含符号链接或 junction')
    }
  }
  const actual = await realpath(current).catch(error => {
    const failure = fsFailure(error)
    if (failure === 'permission') throw new GitRepositoryAddError('permission', '无法访问该仓库路径', { cause: error })
    throw new GitRepositoryAddError('unavailable', '仓库路径不存在或已失效', { cause: error })
  })
  if (!pathWithin(workspace, actual)) {
    throw new GitRepositoryAddError('outside-workspace', '仓库路径超出当前工作区')
  }
  let info
  try {
    info = await lstat(actual)
  } catch (error: unknown) {
    const failure = fsFailure(error)
    if (failure === 'permission') throw new GitRepositoryAddError('permission', '无法访问该仓库路径', { cause: error })
    throw new GitRepositoryAddError('unavailable', '仓库路径不存在或已失效', { cause: error })
  }
  if (!info.isDirectory()) {
    throw new GitRepositoryAddError('not-repository', '目标路径不是目录')
  }
  return actual
}

/** Require the target directory itself, not a parent, to be a Git worktree root. */
async function workspaceWorktreeRoot(ctx: Context, workspace: string, path: string, signal: AbortSignal): Promise<string> {
  return checkedWorktreeRoot(ctx, await workspaceDirectory(workspace, path), signal)
}

async function checkedWorktreeRoot(ctx: Context, actual: string, signal: AbortSignal): Promise<string> {
  let marker: boolean
  try {
    marker = await hasGitMarker(actual)
  } catch (error: unknown) {
    if (fsFailure(error) === 'permission') {
      throw new GitRepositoryAddError('permission', '无法读取该仓库的 Git 标记', { cause: error })
    }
    throw error
  }
  let root: string | null
  try {
    root = await nearestWorktreeRoot(ctx, actual, signal)
  } catch (error: unknown) {
    if (error instanceof GitGraphError) {
      throw new GitRepositoryAddError('not-repository', '目标目录不是 Git 仓库', { cause: error })
    }
    throw error
  }
  if (root === null) {
    throw new GitRepositoryAddError('not-repository', '目标目录不是 Git 仓库')
  }
  if (relative(actual, root) !== '') {
    throw new GitRepositoryAddError('not-worktree-root', '目标不是独立的 Git 工作树根')
  }
  if (!marker) {
    throw new GitRepositoryAddError('not-worktree-root', '目标不是独立的 Git 工作树根')
  }
  return actual
}

/** Direct submodules, bounded by the shared probe budget. */
async function directSubmodules(ctx: Context, root: string, signal: AbortSignal,
  budget: ScanBudget, includeUnavailable: boolean): Promise<SubmoduleCandidate[]> {
  const [declared, links] = await Promise.all([
    declaredSubmodulePaths(ctx, root, signal),
    indexedGitlinks(ctx, root, signal),
  ])
  const declaredPaths = new Set(declared)
  const paths = links.filter(isRepositoryPath).sort()
  const submodules: SubmoduleCandidate[] = []
  for (let i = 0; i < paths.length; i += 8) {
    if (budget.probes >= SUBMODULE_PROBE_LIMIT || budget.repositories >= SCAN_REPOSITORY_LIMIT) break
    const batch = await Promise.all(paths.slice(i, i + 8).map(async path => {
      if (budget.probes >= SUBMODULE_PROBE_LIMIT) return { path, root: null, probed: false }
      budget.probes += 1
      return { path, root: await submoduleRoot(ctx, root, path, signal), probed: true }
    }))
    for (const module of batch) {
      if (!module.probed) continue
      if (module.root !== null) submodules.push({ path: module.path, root: module.root })
      else if (includeUnavailable && declaredPaths.has(module.path)) submodules.push({ path: module.path, root: null })
    }
  }
  return submodules
}

function addRepositoryEntry(state: DiscoveryState, repository: Omit<MutableRepository, 'root'>, root: string | null): MutableRepository {
  if (root !== null) {
    const existing = state.byRoot.get(root)
    if (existing !== undefined) return existing
  }
  const identity = repository.id ?? 'main'
  if (state.ids.has(identity)) {
    return state.entries.find(entry => (entry.id ?? 'main') === identity) as MutableRepository
  }
  if (state.budget.repositories >= SCAN_REPOSITORY_LIMIT) {
    throw new GitGraphError('仓库数量超过扫描上限')
  }
  const candidate: MutableRepository = { ...repository, root }
  state.budget.repositories += 1
  state.entries.push(candidate)
  state.ids.add(identity)
  if (root !== null) state.byRoot.set(root, candidate)
  return candidate
}

/**
 * Add one initialized repository and its initialized submodules. Git's index is
 * the authority for the parent/child relation; a nested `.git` marker alone is
 * not enough to invent a submodule.
 */
async function collectSubmodules(state: DiscoveryState, ctx: Context, root: string,
  mainParent: boolean, signal: AbortSignal, depth = 0): Promise<void> {
  if (depth > SUBMODULE_RECURSION_LIMIT || state.recursed.has(root)) return
  if (state.budget.repositories >= SCAN_REPOSITORY_LIMIT) return
  state.recursed.add(root)
  const modules = await directSubmodules(ctx, root, signal, state.budget, mainParent)
  for (const module of modules) {
    if (state.budget.repositories >= SCAN_REPOSITORY_LIMIT) return
    if (module.root === null) {
      addRepositoryEntry(state, {
        id: repositoryId('submodule', module.path),
        path: module.path,
        label: module.path,
        kind: 'submodule',
        available: false,
        added: false,
      }, null)
      continue
    }
    const relativePath = mainParent ? module.path : workspaceRelative(state.workspace, module.root)
    if (relativePath === null) continue
    addRepositoryEntry(state, {
      id: repositoryId(mainParent ? 'submodule' : 'workspace', relativePath),
      path: relativePath,
      label: relativePath,
      kind: 'submodule',
      available: true,
      added: false,
    }, module.root)
    await collectSubmodules(state, ctx, module.root, false, signal, depth + 1)
  }
}

async function scanWorkspace(state: DiscoveryState, ctx: Context, maxDepth: number, signal: AbortSignal): Promise<void> {
  if (maxDepth <= 0) return
  // A workspace already inside the known main worktree is not searched for
  // ordinary nested repositories; those are explicit additions. Submodules are
  // still discovered through Git's own index relationship.
  if (state.main !== null && pathWithin(state.main, state.workspace)) return
  const queue: { readonly directory: string; readonly depth: number }[] = [{ directory: state.workspace, depth: 0 }]
  while (queue.length > 0) {
    signal.throwIfAborted()
    if (state.budget.directories >= SCAN_DIRECTORY_LIMIT || state.budget.entries >= SCAN_ENTRY_LIMIT) return
    const current = queue.shift()
    if (current === undefined) break
    state.budget.directories += 1
    let items
    try {
      items = await readdir(current.directory, { withFileTypes: true })
    } catch {
      continue
    }
    state.budget.entries += items.length
    items.sort((left, right) => left.name.localeCompare(right.name))
    for (const item of items) {
      if (state.budget.directories >= SCAN_DIRECTORY_LIMIT || state.budget.entries >= SCAN_ENTRY_LIMIT) return
      if (SKIP_SCAN_NAMES.has(item.name) || item.isSymbolicLink()) continue
      const child = join(current.directory, item.name)
      let info
      try {
        info = await lstat(child)
      } catch {
        continue
      }
      if (info.isSymbolicLink() || !info.isDirectory()) continue
      let actual: string
      try {
        actual = await realpath(child)
      } catch {
        continue
      }
      if (!pathWithin(state.workspace, actual)) continue
      let marker = false
      try {
        marker = await hasGitMarker(actual)
      } catch {
        continue
      }
      let recognizedRepository = false
      if (marker && state.budget.probes < SUBMODULE_PROBE_LIMIT) {
        state.budget.probes += 1
        const root = await nearestWorktreeRoot(ctx, actual, signal).catch(() => null)
        if (root !== null && relative(actual, root) === '') {
          recognizedRepository = true
          if (state.budget.repositories >= SCAN_REPOSITORY_LIMIT) return
          const relativePath = workspaceRelative(state.workspace, root)
          if (relativePath !== null) {
            addRepositoryEntry(state, {
              id: repositoryId('workspace', relativePath),
              path: relativePath,
              label: relativePath,
              kind: 'workspace',
              available: true,
              added: false,
            }, root)
            await collectSubmodules(state, ctx, root, false, signal)
          }
        }
      }
      // Match upstream: once a worktree root is recognized, do not walk its
      // ordinary subdirectories. Internal independent repositories stay
      // available through explicit Add; submodules come from Git relations.
      if (!recognizedRepository && current.depth + 1 < maxDepth) {
        queue.push({ directory: actual, depth: current.depth + 1 })
      }
    }
  }
}

function repositoryEntries(state: DiscoveryState): GitGraphRepository[] {
  const order: Record<GitGraphRepository['kind'], number> = { main: 0, submodule: 1, workspace: 2 }
  return [...state.entries]
    .sort((left, right) => order[left.kind] - order[right.kind] || left.path.localeCompare(right.path))
    .map(({ root: _root, ...entry }) => entry)
}

async function discoverRepositories(ctx: Context, cwd: string, request: GitGraphRepositoriesRequest,
  signal: AbortSignal, includeParent = true): Promise<{ readonly value: GitGraphRepositories; readonly roots: Map<string, GitGraphRepositoryId> }> {
  const workspace = await canonicalWorkspace(cwd)
  const state: DiscoveryState = {
    workspace,
    main: null,
    entries: [],
    byRoot: new Map(),
    ids: new Set(),
    recursed: new Set(),
    budget: { directories: 0, entries: 0, repositories: 0, probes: 0 },
  }
  if (includeParent || await hasGitMarker(workspace)) {
    try {
      const root = await realpath(await repositoryRoot(ctx, workspace, signal))
      state.main = root
      addRepositoryEntry(state, {
        id: null,
        path: root,
        label: basename(root),
        kind: 'main',
        available: true,
        added: false,
      }, root)
      await collectSubmodules(state, ctx, root, true, signal)
    } catch (error: unknown) {
      if (!isNotGitRepositoryError(error)) throw error
    }
  }

  const scanDepth = Math.max(0, Math.min(MAX_REPOSITORY_SCAN_DEPTH, Math.trunc(request.scanDepth)))
  await scanWorkspace(state, ctx, scanDepth, signal)

  const added = [...new Set(request.added)].slice(0, MAX_ADDED_REPOSITORIES)
  for (const path of added) {
    if (!isRepositoryPath(path) || path.length > MAX_REPOSITORY_PATH_LENGTH) continue
    let target: string
    try {
      target = await workspaceWorktreeRoot(ctx, workspace, path, signal)
    } catch {
      continue
    }
    const existing = state.byRoot.get(target)
    if (existing !== undefined) {
      if (existing.kind === 'workspace') existing.added = true
      continue
    }
    const relativePath = workspaceRelative(workspace, target)
    if (relativePath === null) continue
    if (state.budget.repositories >= SCAN_REPOSITORY_LIMIT) break
    const entry = addRepositoryEntry(state, {
      id: repositoryId('workspace', relativePath),
      path: relativePath,
      label: relativePath,
      kind: 'workspace',
      available: true,
      added: true,
    }, target)
    entry.added = true
    await collectSubmodules(state, ctx, target, false, signal)
  }

  const roots = new Map<string, GitGraphRepositoryId>()
  for (const entry of state.entries) {
    if (entry.root !== null) roots.set(entry.root, entry.id)
  }
  return { value: { workspace, main: state.main, repositories: repositoryEntries(state) }, roots }
}

/** List main, submodules and bounded workspace repositories. */
export async function loadRepositories(ctx: Context, cwd: string, request: GitGraphRepositoriesRequest,
  signal: AbortSignal, directories: readonly string[] = []): Promise<GitGraphRepositories> {
  const { value, roots } = await discoverRepositories(ctx, cwd, request, signal)
  for (const directory of directories) {
    if (value.repositories.length >= SCAN_REPOSITORY_LIMIT) break
    signal.throwIfAborted()
    if (!await physicalDirectory(directory) || relative(value.workspace, directory) === '') continue
    try {
      const extra = await discoverRepositories(ctx, directory, { scanDepth: request.scanDepth, added: [] }, signal, false)
      const key = directoryKey(directory)
      for (const entry of extra.value.repositories) {
        if (value.repositories.length >= SCAN_REPOSITORY_LIMIT) break
        const root = entry.kind === 'main' ? entry.path : join(directory, entry.path)
        if (roots.has(root) || !pathWithin(directory, root)) continue
        const id = 'dir:' + key + ':' + (entry.id ?? 'main')
        roots.set(root, id)
        value.repositories.push({ ...entry, id, kind: entry.kind === 'main' ? 'workspace' : entry.kind,
          path: entry.kind === 'main' ? basename(directory) : entry.path, label: root })
      }
    } catch (error) {
      signal.throwIfAborted()
      if (!(error instanceof GitGraphError) && fsFailure(error) === 'other') throw error
    }
  }
  return value
}

function directoryKey(directory: string): string {
  return createHash('sha256').update(directory).digest('hex')
}

async function physicalDirectory(directory: string): Promise<boolean> {
  if (!isAbsolute(directory)) return false
  const actual = await realpath(directory).catch(() => null)
  return actual !== null && relative(directory, actual) === ''
}

/**
 * Validate and resolve one explicitly added workspace repository. The target
 * must be its own worktree root; entries already present are returned instead
 * of duplicated.
 */
export async function addRepository(ctx: Context, cwd: string, path: string, signal: AbortSignal): Promise<GitGraphRepository> {
  if (!isRepositoryPath(path)) {
    throw new GitRepositoryAddError('invalid', '仓库路径必须是工作区内的相对路径')
  }
  const workspace = await requiredWorkspace(cwd)
  const target = await workspaceWorktreeRoot(ctx, workspace, path, signal)
  const { value, roots } = await discoverRepositories(ctx, cwd, { scanDepth: 0, added: [path] }, signal)
  if (!roots.has(target)) {
    throw new GitRepositoryAddError('unavailable', '该仓库已失效，请重新扫描')
  }
  const id = roots.get(target) ?? null
  const entry = value.repositories.find(repository => repository.id === id)
  if (entry === undefined) {
    throw new GitRepositoryAddError('unavailable', '该仓库已失效，请重新扫描')
  }
  return entry
}

/**
 * Resolve one repository identifier for every real access. Main is resolved
 * from the session workspace each time; an explicit identifier is rechecked
 * against the workspace, its own worktree root and (for submodules) the current
 * index. A stale explicit selection never falls back to main.
 */
export async function resolveRepository(ctx: Context, cwd: string, repository: GitGraphRepositoryId,
  signal: AbortSignal, directories: readonly string[] = []): Promise<string> {
  if (repository === null) return cwd
  const scoped = directoryRepository(repository)
  if (scoped) {
    const directory = directories.find(path => directoryKey(path) === scoped.key)
    if (directory && await physicalDirectory(directory)) {
      try {
        if (scoped.local === null || scoped.local.startsWith('sub:')) {
          await checkedWorktreeRoot(ctx, directory, signal)
        }
        return await resolveRepository(ctx, directory, scoped.local, signal)
      } catch {
        signal.throwIfAborted()
      }
    }
    throw new GitSubmoduleUnavailableError('工作区目录或仓库已不可用，请刷新仓库列表')
  }
  const parsed = parseRepositoryId(repository)
  if (parsed === null) {
    throw new GitSubmoduleUnavailableError(repository.startsWith('sub:')
      ? '所选子模块不可用，请刷新仓库列表' : '所选仓库不可用，请刷新仓库列表')
  }
  const workspace = await canonicalWorkspace(cwd)
  if (parsed.kind === 'submodule') {
    let root: string
    try {
      root = await realpath(await repositoryRoot(ctx, cwd, signal))
    } catch {
      throw new GitSubmoduleUnavailableError('所选子模块不可用，请刷新仓库列表')
    }
    if ((await indexedGitlinks(ctx, root, signal, parsed.path)).includes(parsed.path)) {
      const target = await submoduleRoot(ctx, root, parsed.path, signal)
      if (target !== null) return target
    }
    throw new GitSubmoduleUnavailableError('所选子模块不可用，请刷新仓库列表')
  }
  try {
    return await workspaceWorktreeRoot(ctx, workspace, parsed.path, signal)
  } catch {
    throw new GitSubmoduleUnavailableError('所选仓库不可用，请刷新仓库列表')
  }
}

/** Resolve the real worktree identity used as the Host checkout guard key. */
export async function resolveCheckoutRoot(ctx: Context, cwd: string, signal: AbortSignal): Promise<string> {
  try {
    return await realpath(await repositoryRoot(ctx, cwd, signal))
  } catch (error: unknown) {
    if (isNotGitRepositoryError(error)
      || (error instanceof GitGraphError && /cannot change to|not a working tree/iu.test(error.message))) {
      throw new GitCheckoutError('not-repository', '当前工作目录不是 Git 仓库，无法检出分支', { cause: error })
    }
    throw error
  }
}

/** Linked worktrees have separate HEADs but share refs and repository config. */
export async function resolveGitCommonDirectory(ctx: Context, root: string, signal: AbortSignal): Promise<string> {
  const { stdout } = await checkoutGit(ctx, root, ['rev-parse', '--git-common-dir'], signal)
  return realpath(resolve(root, stdout.replace(/\r?\n$/u, '')))
}

function currentBranchRef(result: GitCommandResult): string | null {
  return result.exitCode === 0 && result.stdout.trim().length > 0 ? result.stdout.trim() : null
}

/** Pin checkout commands to the already-resolved worktree, including submodule gitfiles. */
export function checkoutGit(ctx: Context, root: string, args: readonly string[], signal: AbortSignal,
  allowedExitCodes: readonly number[] = [0], options: GitRunOptions = {}): Promise<GitCommandResult> {
  return runGitWithOptions(ctx, root, [`--git-dir=${resolve(root, '.git')}`, `--work-tree=${root}`, ...args],
    signal, allowedExitCodes, undefined, options)
}

/**
 * Switch to an existing local branch in one resolved worktree. The ref is
 * revalidated inside the caller's guard, occupancy is checked before invoking
 * switch, and every Git command is pinned to this root. Git remains the
 * authority on whether tracked or untracked changes may be preserved.
 */
export async function checkoutLocalBranch(
  ctx: Context,
  root: string,
  request: GitGraphCheckoutRequest,
  signal: AbortSignal,
): Promise<GitGraphCheckoutResult> {
  const branch = localBranchNameFromRef(request.ref)
  if (branch === null) {
    throw new GitCheckoutError('invalid-target', '只能检出完整的 refs/heads/... 本地分支引用')
  }
  // BRANCH_FORMAT/parseBranches exclude symbolic refs and retain the exact full
  // ref. A plain show-ref would accept a symbolic refs/heads alias that `switch`
  // can write before its recursive target makes the post-check look wrong.
  const listed = await checkoutGit(ctx, root, ['for-each-ref', `--format=${BRANCH_FORMAT}`, 'refs/heads'], signal)
  const target = parseBranches(listed.stdout, null).find(candidate =>
    candidate.kind === 'local' && candidate.name === branch && branchRef(candidate) === request.ref)
  if (target === undefined) {
    throw new GitCheckoutError('invalid-target', `本地分支不存在、为符号引用或已失效：${request.ref}`)
  }

  const current = currentBranchRef(await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]))
  if (current === request.ref) {
    const head = (await checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal)).stdout.trim()
    return { ref: request.ref, branch, head, alreadyCurrent: true }
  }

  // `switch` would also refuse this, but a dedicated worktree query yields a
  // stable category without matching Git's language for an expected state.
  const worktrees = (await checkoutGit(ctx, root, ['worktree', 'list', '--porcelain'], signal)).stdout
  if (worktrees.split(/\r?\n/u).some(line => line.trim() === `branch ${request.ref}`)) {
    throw new GitCheckoutError('worktree-occupied', `分支 ${branch} 已在另一个 Git worktree 中检出`)
  }

  try {
    await checkoutGit(ctx, root, ['switch', '--no-guess', '--no-recurse-submodules', '--no-overwrite-ignore', '--', branch], signal)
  } catch (error: unknown) {
    if (error instanceof GitGraphError) {
      const reason = error.message
      if (/already used by worktree|is already checked out at/iu.test(reason)) {
        throw new GitCheckoutError('worktree-occupied', `分支 ${branch} 已在另一个 Git worktree 中检出`, { cause: error })
      }
      if (/would be overwritten|untracked working tree files|Please commit your changes|Please move or remove/iu.test(reason)) {
        throw new GitCheckoutError('conflict', `Git 拒绝检出 ${branch}，以保护本地已跟踪或未跟踪改动：${reason}`, { cause: error })
      }
      if (/not a valid branch name|invalid reference/iu.test(reason)) {
        throw new GitCheckoutError('invalid-target', `本地分支已失效：${request.ref}`, { cause: error })
      }
      throw new GitCheckoutError('failed', `检出分支 ${branch} 失败：${reason}`, { cause: error })
    }
    throw new GitCheckoutError('failed', `检出分支 ${branch} 失败：${String(error)}`, { cause: error })
  }

  // Report the state Git actually produced, not the requested branch name.
  const verifiedRef = currentBranchRef(await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]))
  const head = (await checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal)).stdout.trim()
  if (verifiedRef !== request.ref) {
    throw new GitCheckoutError('failed', `Git 未将 HEAD 切换到 ${request.ref}`)
  }
  return { ref: request.ref, branch, head, alreadyCurrent: false }
}

/** Detach at an exact commit and let Git protect the index and working tree. */
export async function checkoutCommit(ctx: Context, root: string, request: GitGraphCommitTarget,
  signal: AbortSignal): Promise<GitGraphCommitTarget> {
  if (!COMMIT_HASH_PATTERN.test(request.hash)) throw new GitCheckoutError('invalid-target', '请选择完整的提交 Hash')
  const hash = request.hash.toLowerCase()
  const object = await checkoutGit(ctx, root, ['cat-file', '-t', hash], signal, [0, 1, 128])
  if (object.stdout.trim() !== 'commit') throw new GitCheckoutError('invalid-target', '目标提交已不存在或不是提交对象')
  // The peeled revision also disambiguates a branch named after the object ID.
  await checkoutGit(ctx, root, ['checkout', '--detach', '--no-overwrite-ignore', '--no-recurse-submodules', hash + '^{commit}', '--'], signal)
  const [symbolic, head] = await Promise.all([
    checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]),
    checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal),
  ])
  if (symbolic.exitCode !== 1 || head.stdout.trim() !== hash) throw new GitCheckoutError('failed', '检出后 HEAD 与目标不一致，请刷新')
  return { hash: head.stdout.trim() }
}

function createBranchFailure(category: GitCreateBranchFailure, reason: string,
  cause?: unknown): GitCreateBranchError {
  return new GitCreateBranchError(category, reason, cause === undefined ? undefined : { cause })
}

/** Read the actual ref, HEAD and symbolic HEAD for post-write verification. */
async function createBranchState(ctx: Context, root: string, localRef: string, signal: AbortSignal): Promise<{
  readonly branch: GitGraphBranch | undefined
  readonly head: string | null
  readonly currentRef: string | null
}> {
  const [branch, head, current] = await Promise.all([
    branchByRef(ctx, root, localRef, signal),
    checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal, [0, 1, 128]),
    checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]),
  ])
  return {
    branch,
    head: head.exitCode === 0 ? head.stdout.trim() : null,
    currentRef: currentBranchRef(current),
  }
}

function mapCreateBranchError(error: unknown, branch: string): GitCreateBranchError {
  if (error instanceof GitCreateBranchError) return error
  const message = error instanceof Error ? error.message : String(error)
  if (/already exists|a branch named .* already exists/iu.test(message)) {
    return createBranchFailure('branch-exists',
      `本地分支 ${branch} 已存在。未修改它的 tip，请换一个名称后重试`, error)
  }
  if (/already used by worktree|is already checked out at/iu.test(message)) {
    return createBranchFailure('worktree-occupied', `本地分支 ${branch} 已在另一个 Git worktree 中检出`, error)
  }
  if (/would be overwritten|untracked working tree files|Please commit your changes|Please move or remove/iu.test(message)) {
    return createBranchFailure('conflict',
      `Git 拒绝创建并检出 ${branch}，以保护本地已跟踪、未跟踪或被忽略的改动：${message}`, error)
  }
  if (/not a valid branch name|invalid reference|not a valid object name/iu.test(message)) {
    return createBranchFailure('invalid-target', `本地分支名或起点提交无效：${message}`, error)
  }
  return createBranchFailure('failed', `创建分支 ${branch} 失败：${message}`, error)
}

/**
 * Create one local branch at an exact commit. The only process that may update
 * a ref here is a non-force `git branch` (create-only) or a non-force
 * `git switch -c` (create and check out), both pinned to the already-resolved
 * worktree. Existing refs are checked first and Git remains the final authority
 * on branch syntax, collisions, occupancy and working-tree safety.
 */
export async function createBranch(
  ctx: Context,
  root: string,
  request: GitGraphCreateBranchRequest,
  signal: AbortSignal,
): Promise<GitGraphCreateBranchResult> {
  const branch = request.branchName
  const localRef = localBranchRefFromName(branch)
  if (localRef === null || !COMMIT_HASH_PATTERN.test(request.commitHash)) {
    throw createBranchFailure('invalid-target', '只能以合法本地分支名和完整 40/64 位提交 Hash 创建分支')
  }
  const target = request.commitHash.toLowerCase()

  // `cat-file -t` distinguishes a real commit from an annotated tag, tree or a
  // vanished object. `^{commit}` would peel a tag and falsely accept it.
  const objectType = await checkoutGit(ctx, root, ['cat-file', '-t', target], signal, [0, 1, 128])
  if (objectType.exitCode !== 0) {
    throw createBranchFailure('missing-commit', `所选提交对象不存在：${target}`)
  }
  if (objectType.stdout.trim() !== 'commit') {
    throw createBranchFailure('invalid-target', `所选对象不是提交：${target}`)
  }

  // The settled check gives a precise collision category before any process is
  // spawned. The final Git command still never forces, so a ref created by a
  // racing client between this check and the write is never replaced.
  const existing = await checkoutGit(ctx, root, ['show-ref', '--verify', '--quiet', localRef], signal, [0, 1])
  if (existing.exitCode === 0) {
    throw createBranchFailure('branch-exists',
      `本地分支 ${branch} 已存在。未修改它的 tip，请换一个名称后重试`)
  }

  const command = request.checkout
    ? ['switch', '--no-guess', '--no-recurse-submodules', '--no-overwrite-ignore', '--no-track',
      '-c', branch, target]
    : ['branch', '--no-track', '--', branch, target]
  try {
    await checkoutGit(ctx, root, command, signal)
  } catch (error: unknown) {
    // Read the real post-failure state without ever deleting or resetting a ref:
    // it may belong to a concurrent client, and a partial result must be
    // reported rather than guessed from the request.
    const state = await createBranchState(ctx, root, localRef, signal).catch(() => undefined)
    const mapped = mapCreateBranchError(error, branch)
    if (mapped.category !== 'failed' || state?.branch === undefined) throw mapped
    const reason = error instanceof Error ? error.message : String(error)
    throw createBranchFailure('failed',
      `创建分支 ${branch} 的状态不完整：当前引用 ${state.currentRef ?? '游离 HEAD'}，` +
      `HEAD ${state.head?.slice(0, 12) ?? '无'}，分支 tip ${state.branch.hash.slice(0, 12)}；` +
      `未删除或改写该引用，请刷新核实。命令：${reason}`, error)
  }

  const state = await createBranchState(ctx, root, localRef, signal)
  if (state.branch === undefined) {
    throw createBranchFailure('failed',
      `Git 报告成功但无法回读本地分支 ${branch}，请刷新核实`)
  }
  if (state.branch.hash.toLowerCase() !== target) {
    throw createBranchFailure('failed',
      `本地分支 ${branch} 的实际 tip 为 ${state.branch.hash.slice(0, 12)}，` +
      `不是请求的 ${target.slice(0, 12)}；请刷新核实`)
  }
  if (request.checkout && (state.currentRef !== localRef || state.head?.toLowerCase() !== target)) {
    throw createBranchFailure('failed',
      `部分成功：本地分支 ${branch} 已存在，但实际 HEAD 为 ${state.head?.slice(0, 12) ?? '无'}` +
      `（${state.currentRef ?? '游离 HEAD'}），请刷新核实`)
  }
  return {
    ref: localRef,
    branch,
    commitHash: state.branch.hash,
    head: state.head,
    checkout: request.checkout,
    checkedOut: state.currentRef === localRef,
  }
}

function addTagFailure(category: GitAddTagFailure, reason: string, cause?: unknown): GitAddTagError {
  return new GitAddTagError(category, reason, cause === undefined ? undefined : { cause })
}

/** Read one exact tag from Git after a write; a prefix match never stands in for it. */
async function tagState(ctx: Context, root: string, ref: string, signal: AbortSignal): Promise<GitGraphAddTagResult | undefined> {
  const listed = await checkoutGit(ctx, root, ['for-each-ref',
    '--format=%(refname)%00%(objectname)%00%(objecttype)%00%(*objectname)%00%(*objecttype)', ref], signal)
  for (const line of listed.stdout.split(/\r?\n/u)) {
    const [actualRef = '', rawObjectHash = '', objectType = '', rawTargetHash = '', targetType = ''] =
      line.split('\u0000')
    if (actualRef !== ref) continue
    const name = tagNameFromRef(actualRef)
    const objectHash = rawObjectHash.trim()
    if (name === null || !COMMIT_HASH_PATTERN.test(objectHash)) return undefined
    const annotated = objectType.trim() === 'tag'
    if (!annotated && objectType.trim() !== 'commit') return undefined
    const targetHash = (rawTargetHash.trim() || objectHash).toLowerCase()
    if (!COMMIT_HASH_PATTERN.test(targetHash)) return undefined
    if (targetType.trim().length > 0 && targetType.trim() !== 'commit') return undefined
    return { ref: actualRef, name, objectHash: objectHash.toLowerCase(), targetHash, annotated }
  }
  return undefined
}

function tagNameFailure(reason: string, cause?: unknown): GitAddTagError {
  return addTagFailure('invalid-target', reason, cause)
}

async function generateTagObject(ctx: Context, root: string, args: string[], ref: string, temporaryGit: string,
  sign: boolean, signal: AbortSignal): Promise<string> {
  const [format, objects, identity] = await Promise.all([
    checkoutGit(ctx, root, ['rev-parse', '--show-object-format'], signal),
    checkoutGit(ctx, root, ['rev-parse', '--path-format=absolute', '--git-path', 'objects'], signal),
    checkoutGit(ctx, root, ['config', '--null', '--get-regexp', '^(user[.]|committer[.]|gpg[.])'], signal, [0, 1]),
  ])
  await runGit(ctx, root, ['init', '--bare', '--template=', '--object-format=' + format.stdout.trim(), temporaryGit], signal)
  const config = identity.stdout.split('\0').filter(Boolean).flatMap(record => {
    const split = record.indexOf('\n')
    return split < 0 ? [] : ['-c', record.slice(0, split) + '=' + record.slice(split + 1)]
  })
  const isolated = ['--git-dir=' + temporaryGit, ...config]
  const options = { allowSigning: sign, objectDirectory: objects.stdout.replace(/\r?\n$/u, '') }
  // The annotated object embeds the original tag name. Only its temporary ref is isolated.
  await runGitWithOptions(ctx, root, [...isolated, ...args], signal, [0], undefined, options)
  const result = await runGitWithOptions<string>(ctx, root, [...isolated, 'rev-parse', '--verify', ref], signal, [0], undefined, options)
  return result.stdout.trim()
}

// Build annotated objects away from live refs, then publish with compare-and-swap.
async function prepareAnnotation(ctx: Context, root: string, request: GitGraphAddTagRequest,
  ref: string, sign: boolean, signal: AbortSignal): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-git-tag-'))
  try {
    const file = join(directory, 'message')
    const text = request.message ?? ''
    await writeFile(file, sign && !text.endsWith('\n') ? text + '\n' : text, 'utf8')
    const flags = sign ? ['-s'] : ['-a', '--no-sign']
    const args = ['tag', ...flags, '--cleanup=verbatim', '-F', file, '--', request.tagName, request.commitHash]
    return await generateTagObject(ctx, root, args, ref, join(directory, 'git'), sign, signal)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export async function addTag(
  ctx: Context,
  root: string,
  request: GitGraphAddTagRequest,
  signal: AbortSignal,
): Promise<GitGraphAddTagResult> {
  const name = request.tagName
  const ref = tagRefFromName(name)
  if (ref === null || !COMMIT_HASH_PATTERN.test(request.commitHash)) {
    throw tagNameFailure('只能以合法 Tag 名和完整 40/64 位提交 Hash 创建 Tag')
  }
  const target = request.commitHash.toLowerCase()
  const checkedName = await checkoutGit(ctx, root, ['check-ref-format', ref], signal, [0, 1, 128])
  if (checkedName.exitCode !== 0) throw tagNameFailure(`Git 拒绝非法 Tag 名：${name}`)

  const objectType = await checkoutGit(ctx, root, ['cat-file', '-t', target], signal, [0, 1, 128])
  if (objectType.exitCode !== 0) throw addTagFailure('missing-commit', `所选提交对象不存在：${target}`)
  if (objectType.stdout.trim() !== 'commit') throw tagNameFailure(`所选对象不是提交：${target}`)

  const existing = await checkoutGit(ctx, root, ['show-ref', '--verify', '--quiet', ref], signal, [0, 1])
  let existingState: GitGraphAddTagResult | undefined
  if (existing.exitCode === 0) {
    existingState = await tagState(ctx, root, ref, signal).catch(() => undefined)
    const actual = existingState === undefined ? '' : `，当前指向 ${existingState.targetHash.slice(0, 12)}`
    if (request.force !== true) {
      throw addTagFailure('tag-exists', `Tag ${name} 已存在${actual}。未修改它的对象和指向，请确认覆盖或换一个名称`)
    }
    if (request.expectedObjectHash === undefined || !COMMIT_HASH_PATTERN.test(request.expectedObjectHash)) {
      throw addTagFailure('tag-moved', `Tag ${name} 的覆盖确认没有绑定旧对象，未修改它的对象和指向`)
    }
    if (existingState === undefined) {
      throw addTagFailure('tag-moved', `Tag ${name} 已不是可安全替换的 Tag 对象，未修改它的对象和指向`)
    }
    if (existingState.objectHash.toLowerCase() !== request.expectedObjectHash.toLowerCase()) {
      throw addTagFailure('tag-moved',
        `Tag ${name} 在确认后已变化（当前对象 ${existingState.objectHash.slice(0, 12)}），未覆盖`)
    }
  } else if (request.force === true) {
    throw addTagFailure('tag-moved', `Tag ${name} 已不存在，覆盖确认已陈旧，未创建或修改任何 Tag`)
  }

  const sign = request.annotated && (await loadTagConfig(ctx, root, signal)).signTags
  const previous = existingState?.objectHash ?? '0'.repeat(target.length)
  try {
    const object = request.annotated ? await prepareAnnotation(ctx, root, request, ref, sign, signal) : target
    await checkoutGit(ctx, root, ['update-ref', '--no-deref', '-m', 'tag: ' + name, ref, object, previous], signal)
  } catch (error: unknown) {
    if (error instanceof GitAddTagError) throw error
    const current = await tagState(ctx, root, ref, signal).catch(() => undefined)
    const message = error instanceof Error ? error.message : String(error)
    if (existingState && current?.objectHash !== previous) {
      throw addTagFailure('tag-moved', `Tag ${name} 在写入前发生变化，未覆盖`, error)
    }
    if (!existingState && (current || /already exists/iu.test(message))) {
      const actual = current === undefined ? '' : `，当前指向 ${current.targetHash.slice(0, 12)}`
      throw addTagFailure('tag-exists', `Tag ${name} 已存在${actual}。未修改它的对象和指向，请确认覆盖或换一个名称`, error)
    }
    if (/not a valid tag name|invalid ref|refusing to create|not a valid ref/iu.test(message)) {
      throw tagNameFailure(`Git 拒绝非法 Tag 名 ${name}：${message}`, error)
    }
    if (sign) {
      throw addTagFailure('failed', `签名并创建 Tag ${name} 失败，Git 未留下可用的新 Tag：${message}`, error)
    }
    const actual = current === undefined
      ? 'Git 未留下可读取的 Tag'
      : `实际 Tag 指向 ${current.targetHash.slice(0, 12)}`
    throw addTagFailure('failed', `创建 Tag ${name} 失败（${actual}）：${message}`, error)
  }

  const state = await tagState(ctx, root, ref, signal)
  if (state === undefined) throw addTagFailure('failed', `Git 报告成功但无法回读 Tag ${name}，请刷新核实`)
  if (state.targetHash !== target) {
    throw addTagFailure('failed',
      `部分成功：Tag ${name} 已存在，但实际指向 ${state.targetHash.slice(0, 12)}，不是请求的 ${target.slice(0, 12)}；请刷新核实`)
  }
  if (state.annotated !== request.annotated) {
    throw addTagFailure('failed',
      `部分成功：Tag ${name} 已创建，但实际类型为${state.annotated ? '附注' : '轻量'}；请刷新核实`)
  }
  return state
}

function pushTagFailure(category: GitPushTagFailure, reason: string, cause?: unknown): GitPushTagError {
  return new GitPushTagError(category, reason, cause === undefined ? undefined : { cause })
}

/** Remove ANSI controls and URL userinfo before a Git reason reaches the UI. */
export function sanitizePushReason(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error)
  const redacted = raw
    .replace(/\u001b\[[0-9;]*m/gu, '')
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/giu, '$1***@')
    .replace(/([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+:[^\s/@]+@/giu, '$1***@')
    .trim()
  return redacted.length > 2000 ? `${redacted.slice(0, 2000)}…` : redacted
}

/** Verify that a push target is one configured remote name, never a URL/option. */
function validatePushRemotes(requested: readonly string[], configured: readonly string[]): string[] {
  if (requested.length === 0 || requested.length > MAX_PUSH_TAG_REMOTES || new Set(requested).size !== requested.length) {
    throw pushTagFailure('invalid-remote', '请选择 1 到 32 个互不重复的已配置远端')
  }
  const remotes: string[] = []
  for (const remote of requested) {
    if (remote.length === 0 || remote.length > 256 || remote.startsWith('-')
      || /[\u0000-\u0020\u007f]/u.test(remote) || !configured.includes(remote)) {
      throw pushTagFailure('invalid-remote', '所选远端不是当前仓库已配置的远端，未执行推送')
    }
    remotes.push(remote)
  }
  return remotes
}

/** The settings widget shows configured URLs, including a distinct optional push URL. */
async function readRemoteSettings(ctx: Context, root: string, signal: AbortSignal): Promise<GitGraphRemoteSettings> {
  const [active, names, urls, preferences, pushConfig] = await Promise.all([
    readActiveIntegration(ctx, root, signal),
    checkoutGit(ctx, root, ['remote'], signal),
    checkoutGit(ctx, root, ['config', '--local', '--null', '--get-regexp', '^remote\\..*\\.(url|pushurl)$'], signal, [0, 1]),
    checkoutGit(ctx, root, ['config', '--null', '--type=bool', '--get-regexp', '^git-graph\\.(repository\\.fetchandprune(tags)?|dialog\\.([aA]pply|[pP]op)[Ss]tash\\.reinstateindex|dialog\\.[sS]tash[Uu]ncommitted[Cc]hanges\\.includeuntracked|dialog\\.[cC]herry[Pp]ick\\.(recordorigin|nocommit)|dialog\\.merge\\.(nofastforward|squashcommits|nocommit)|dialog\\.[pP]ull[Bb]ranch\\.(nofastforward|squashcommits)|dialog\\.[fF]etch[rR]emote\\.prune(tags)?|dialog\\.[fF]etch[Ii]nto[Ll]ocal[Bb]ranch\\.forcefetch|[cC]ontext[Mm]enu[Aa]ctions[Vv]isibility\\.(stash\\.(apply|drop|pop|createbranch|copyname|copyhash)|[uU]ncommitted[Cc]hanges\\.stash|[rR]emote[Bb]ranch\\.(fetch|pull|merge)|branch\\.(push|merge)|commit\\.(merge|cherrypick|revert)))$'], signal, [0, 1]),
    checkoutGit(ctx, root, ['config', '--null', '--includes', '--get-regexp', '^(branch\\..*\\.(pushremote|remote)|remote\\.pushdefault|extensions\\.refstorage|git-graph\\.dialog\\.general\\.referenceinputspacesubstitution)$'], signal, [0, 1]),
  ])
  const entries = (output: string) => new Map(output.split('\0').filter(Boolean).map(record => {
    const split = record.indexOf('\n')
    return [record.slice(0, split), record.slice(split + 1)] as const
  }))
  const config = entries(urls.stdout)
  const flags = new Map([...entries(preferences.stdout)].map(([key, value]) => [key.toLowerCase(), value === 'true']))
  const remoteNames = names.stdout.split(/\r?\n/u).filter(Boolean)
  const configured = entries(pushConfig.stdout)
  const stashCanDrop = ['', 'files'].includes(configured.get('extensions.refstorage') ?? '')
  const substitution = configured.get('git-graph.dialog.general.referenceinputspacesubstitution')
  const pushDefaults: { branch: string | null; remote: string }[] = []
  const defaultRemote = [configured.get('remote.pushdefault'), 'origin', remoteNames[0]].find(name => name && remoteNames.includes(name))
  if (defaultRemote) pushDefaults.push({ branch: null, remote: defaultRemote })
  const branches = new Set([...configured.keys()].filter(key => key.startsWith('branch.')).map(key => key.slice(7, key.lastIndexOf('.'))))
  for (const branch of branches) {
    const remote = [configured.get('branch.' + branch + '.pushremote'), configured.get('branch.' + branch + '.remote')]
      .find(name => name && remoteNames.includes(name))
    if (remote) pushDefaults.push({ branch, remote })
  }
  return {
    ...active,
    stash: {
      branchFromStash: stashCanDrop && (flags.get('git-graph.contextmenuactionsvisibility.stash.createbranch') ?? true),
      popStash: stashCanDrop && (flags.get('git-graph.contextmenuactionsvisibility.stash.pop') ?? true),
      spaceSubstitution: substitution === 'Hyphen' ? '-' : substitution === 'Underscore' ? '_' : null,
      dropStash: stashCanDrop && (flags.get('git-graph.contextmenuactionsvisibility.stash.drop') ?? true),
      applyStash: flags.get('git-graph.contextmenuactionsvisibility.stash.apply') ?? true,
      copyName: flags.get('git-graph.contextmenuactionsvisibility.stash.copyname') ?? true,
      copyHash: flags.get('git-graph.contextmenuactionsvisibility.stash.copyhash') ?? true,
      popIndex: flags.get('git-graph.dialog.popstash.reinstateindex') ?? false,
      applyIndex: flags.get('git-graph.dialog.applystash.reinstateindex') ?? false,
      save: flags.get('git-graph.contextmenuactionsvisibility.uncommittedchanges.stash') ?? true,
      includeUntracked: flags.get('git-graph.dialog.stashuncommittedchanges.includeuntracked') ?? true,
    },
    replay: { cherryPick: flags.get('git-graph.contextmenuactionsvisibility.commit.cherrypick') ?? true,
      revert: flags.get('git-graph.contextmenuactionsvisibility.commit.revert') ?? true,
      recordOrigin: flags.get('git-graph.dialog.cherrypick.recordorigin') ?? false,
      noCommit: flags.get('git-graph.dialog.cherrypick.nocommit') ?? false },
    merge: {
      noFastForward: flags.get('git-graph.dialog.merge.nofastforward') ?? false,
      squash: flags.get('git-graph.dialog.merge.squashcommits') ?? false,
      noCommit: flags.get('git-graph.dialog.merge.nocommit') ?? false,
      local: flags.get('git-graph.contextmenuactionsvisibility.branch.merge') ?? true,
      remote: flags.get('git-graph.contextmenuactionsvisibility.remotebranch.merge') ?? true,
      commit: flags.get('git-graph.contextmenuactionsvisibility.commit.merge') ?? true,
    },
    pullNoFastForward: flags.get('git-graph.dialog.pullbranch.nofastforward') ?? false,
    pullSquash: flags.get('git-graph.dialog.pullbranch.squashcommits') ?? false,
    showPullBranch: flags.get('git-graph.contextmenuactionsvisibility.remotebranch.pull') ?? true,
    pushDefaults, showPushBranch: flags.get('git-graph.contextmenuactionsvisibility.branch.push') ?? true,
    remotes: remoteNames.map(name => ({
      name, url: config.get('remote.' + name + '.url') ?? null, pushUrl: config.get('remote.' + name + '.pushurl') ?? null,
    })),
    forceFetch: flags.get('git-graph.dialog.fetchintolocalbranch.forcefetch') ?? false,
    showFetchIntoLocalBranch: flags.get('git-graph.contextmenuactionsvisibility.remotebranch.fetch') ?? true,
    fetchAndPrune: flags.get('git-graph.repository.fetchandprune') ?? false,
    fetchAndPruneTags: flags.get('git-graph.repository.fetchandprunetags') ?? false,
    prune: flags.get('git-graph.dialog.fetchremote.prune') ?? false,
    pruneTags: flags.get('git-graph.dialog.fetchremote.prunetags') ?? false,
  }
}

// These files live in the selected worktree's Git directory, including linked worktrees.
export async function readIntegrationState(ctx: Context, root: string, signal: AbortSignal) {
  const [branch, hash, gitDir, unmerged] = await Promise.all([
    checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]),
    checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal),
    checkoutGit(ctx, root, ['rev-parse', '--absolute-git-dir'], signal),
    checkoutGit(ctx, root, ['diff', '--quiet', '--diff-filter=U', '--'], signal, [0, 1]),
  ])
  const markers = ['rebase-apply', 'rebase-merge', 'sequencer', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'MERGE_HEAD']
  const active = await Promise.all(markers.map(async marker => {
    try { await lstat(join(gitDir.stdout.trim(), marker)); return marker }
    catch (error) { if (fsFailure(error) === 'missing') return null; throw error }
  }))
  return { ref: currentBranchRef(branch), head: hash.stdout.trim(), operation: active.find(Boolean), conflicts: unmerged.exitCode === 1 }
}

// Recovery is bound to the actual marker in this worktree. A no-commit conflict may leave no marker.
async function readActiveIntegration(ctx: Context, root: string, signal: AbortSignal): Promise<Pick<GitGraphRemoteSettings, 'activeMerge' | 'activeReplay'>> {
  const dir = (await checkoutGit(ctx, root, ['rev-parse', '--absolute-git-dir'], signal)).stdout.trim()
  for (const marker of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD']) {
    let hash: string
    try { hash = (await readFile(join(dir, marker), 'utf8')).trim() }
    catch (error) { if (fsFailure(error) === 'missing') continue; throw error }
    if (!COMMIT_HASH_PATTERN.test(hash)) return {}
    const state = await readIntegrationState(ctx, root, signal)
    if (state.operation !== marker) return {}
    const destination = { currentBranch: state.ref === null ? null : localBranchNameFromRef(state.ref), expectedHead: state.head, conflicts: state.conflicts }
    return marker === 'MERGE_HEAD' ? { activeMerge: { ...destination, mergeHead: hash } } :
      { activeReplay: { ...destination, commitHash: hash, kind: marker === 'CHERRY_PICK_HEAD' ? 'cherryPick' : 'revert' } }
  }
  // A single-commit range gives Git a sequencer even when --no-commit omits CHERRY_PICK_HEAD.
  // Only recover a single pending pick; another tool may own a multi-commit sequence.
  let todo: string
  try { todo = (await readFile(join(dir, 'sequencer', 'todo'), 'utf8')).trim() }
  catch (error) { if (fsFailure(error) === 'missing') return {}; throw error }
  const pending = /^pick ([a-f0-9]{4,64})(?: [^\r\n]*)?$/u.exec(todo)
  if (!pending) return {}
  const options = await checkoutGit(ctx, root, ['config', '--file', join(dir, 'sequencer', 'opts'), '--bool', '--get', 'options.no-commit'], signal, [0, 1])
  if (options.stdout.trim() !== 'true') return {}
  const state = await readIntegrationState(ctx, root, signal)
  if (state.operation !== 'sequencer') return {}
  const commit = await checkoutGit(ctx, root, ['rev-parse', '--verify', pending[1] + '^{commit}'], signal)
  return { activeReplay: { currentBranch: state.ref === null ? null : localBranchNameFromRef(state.ref),
    expectedHead: state.head, conflicts: state.conflicts, kind: 'cherryPick', commitHash: commit.stdout.trim() } }
}

async function signingArgs(ctx: Context, root: string, signal: AbortSignal) {
  const signed = await checkoutGit(ctx, root, ['config', '--bool', '--get', 'git-graph.repository.sign.commits'], signal, [0, 1])
  return signed.stdout.trim() === 'true' ? ['-S'] : []
}

async function commitSquash(ctx: Context, root: string, signal: AbortSignal, config: string, subject: string, sign: string[]) {
  const staged = await checkoutGit(ctx, root, ['diff', '--cached', '--quiet', '--'], signal, [0, 1])
  if (staged.exitCode === 0) return
  const format = await checkoutGit(ctx, root, ['config', '--get', config], signal, [0, 1])
  const message = format.stdout.trim() === 'Git SQUASH_MSG' ? ['--no-edit'] : ['-m', subject]
  await checkoutGit(ctx, root, ['commit', ...sign, ...message], signal, [0], { allowSigning: true })
}

async function mergeIntoCurrent(ctx: Context, root: string, input: Extract<GitGraphRemoteAction, { action: 'merge' }>, signal: AbortSignal) {
  const { source, sourceHash, currentBranch, expectedHead } = input
  const local = localBranchNameFromRef(source), remote = remoteTrackingNameFromRef(source)
  if (local !== null && local === currentBranch) throw new GitGraphError('所选分支已是当前分支')
  const checkDestination = async (s: AbortSignal) => {
    const state = await readIntegrationState(ctx, root, s)
    const ref = currentBranch === null ? null : localBranchRefFromName(currentBranch)
    if (state.ref !== ref || state.head !== expectedHead) throw new GitGraphError('当前分支或 HEAD 已改变，请重新确认')
    if (state.operation || state.conflicts) throw new GitGraphError('请先处理工作树中进行的操作或冲突')
  }
  const sign = await signingArgs(ctx, root, signal)
  await checkDestination(signal)
  if (local !== null || remote !== null) {
    if ((await branchByRef(ctx, root, source, signal))?.hash !== sourceHash) throw new GitGraphError('来源分支已改变，请重新确认')
  } else if (source !== sourceHash || !COMMIT_HASH_PATTERN.test(source)
    || (await checkoutGit(ctx, root, ['cat-file', '-t', source], signal)).stdout.trim() !== 'commit') throw new GitGraphError('所选提交无效')
  // Git decides whether --no-commit can pause: a fast-forward has no merge commit to stop before.
  const options = input.squash ? ['--squash'] : input.createNewCommit ? ['--no-ff'] : []
  if (input.noCommit) options.push('--no-commit')
  signal.throwIfAborted()
  const writing = AbortSignal.timeout(120000)
  await checkoutGit(ctx, root, ['merge', ...options, ...sign, '--', sourceHash + '^{commit}'], writing, [0], { allowSigning: true })
  if (input.squash && !input.noCommit) {
    await checkDestination(writing)
    const kind = local !== null ? 'branch' : remote !== null ? 'remote-tracking branch' : 'commit'
    await commitSquash(ctx, root, writing, 'git-graph.dialog.merge.squashMessageFormat', "Merge " + kind + " '" + (local ?? remote ?? source) + "'", sign)
  }
  const after = await readIntegrationState(ctx, root, writing)
  if (after.ref !== (currentBranch === null ? null : localBranchRefFromName(currentBranch))) throw new GitGraphError('当前分支已改变，请检查合并结果')
  if (after.head !== expectedHead) return 'merged' as const
  if (input.noCommit && (after.operation === 'MERGE_HEAD' || (input.squash &&
    (await checkoutGit(ctx, root, ['diff', '--cached', '--quiet', '--'], writing, [0, 1])).exitCode === 1))) return 'staged' as const
  return 'unchanged' as const
}

async function pullRemoteBranch(ctx: Context, root: string, input: Extract<GitGraphRemoteAction, { action: 'pullBranch' }>, signal: AbortSignal) {
  const localRef = input.currentBranch === null ? null : localBranchRefFromName(input.currentBranch)
  const source = localBranchRefFromName(input.branch), remoteName = input.name + '/' + input.branch
  const tracking = 'refs/remotes/' + remoteName
  if (!source || (input.currentBranch !== null && !localRef) || await remoteOfTrackingRef(ctx, root, remoteName, signal) !== input.name
    || !await branchByRef(ctx, root, tracking, signal)) throw new GitGraphError('远端分支已失效，请刷新')
  const ensureReady = async (checkSignal = signal) => {
    const state = await readIntegrationState(ctx, root, checkSignal)
    if (state.ref !== localRef || state.head !== input.expectedHead) throw new GitGraphError('当前分支或 HEAD 已改变，请重新确认')
    if (state.operation || state.conflicts) throw new GitGraphError('请先处理仓库中进行的操作或未解决的冲突')
  }
  await ensureReady()
  const incoming = 'refs/dsh-git-graph/pull/' + randomUUID()
  let fetched = false
  try {
    // Keep this fetch's exact result independent of another client's FETCH_HEAD.
    await checkoutGit(ctx, root, ['fetch', '--atomic', '--refmap=', '--', input.name, source + ':' + incoming, '+' + source + ':' + tracking],
      signal, [0], { allowTransport: true, fetchTransport: true, graceMs: 100 })
    fetched = true
    const tip = (await checkoutGit(ctx, root, ['rev-parse', '--verify', incoming + '^{commit}'], signal)).stdout.trim()
    await ensureReady()
    // Once Git starts writing the checked-out worktree, finish and read it back even if the view closes.
    signal.throwIfAborted()
    const integration = AbortSignal.timeout(120000)
    const sign = await signingArgs(ctx, root, integration)
    const mode = input.squash ? ['--squash'] : input.createNewCommit ? ['--no-ff'] : []
    // The network fetch above pins the result and lets us recheck the destination. Git pull itself
    // handles pull.ff, branch-specific rebase, merge conflicts and autostash for that exact commit.
    const options = { allowSigning: true, allowTransport: true, fetchTransport: true }
    await checkoutGit(ctx, root, ['pull', ...mode, ...sign, '--', '.', tip], integration, [0], options)
    if (input.squash) {
      await ensureReady(integration)
      await commitSquash(ctx, root, integration, 'git-graph.dialog.pullBranch.squashMessageFormat', "Merge branch '" + remoteName + "'", sign)
    }
    const after = await readIntegrationState(ctx, root, integration)
    if (after.ref !== localRef || after.operation || after.conflicts) throw new GitGraphError('请检查本次拉取后的仓库状态')
    return { before: input.expectedHead, after: after.head }
  } catch (error) {
    // Git may finish just as a request is cancelled. Read back before attributing any outcome.
    const probe = AbortSignal.timeout(10000)
    const acquired = fetched || (await checkoutGit(ctx, root, ['show-ref', '--verify', '--quiet', incoming], probe, [0, 1])).exitCode === 0
    const state = await readIntegrationState(ctx, root, probe)
    const phase = acquired ? '已获取远端提交' : '远端获取未完成'
    const result = state.ref === localRef && state.head === input.expectedHead ? '当前 HEAD 未改变' : '当前 HEAD 为 ' + state.head.slice(0, 8)
    const conflict = state.conflicts ? '存在未解决的文件冲突，请在当前工作树处理。' : ''
    throw new GitGraphError(phase + '；' + result + '。' + conflict + sanitizePushReason(error))
  } finally {
    await checkoutGit(ctx, root, ['update-ref', '-d', incoming], AbortSignal.timeout(10000))
  }
}

/** Take the same exclusive lock Git uses before changing a loose ref or reflog. */
async function lockGitFile(path: string) {
  const lock = path + '.lock'
  const handle = await open(lock, 'wx')
  let published = false
  return {
    async prepare(content: Buffer) {
      await handle.writeFile(content)
      await handle.sync()
    },
    async publish() {
      await handle.close()
      await rename(lock, path)
      published = true
    },
    async release() {
      await handle.close()
      // After a rename another process can acquire a new lock with the same name.
      if (!published) await unlink(lock).catch(missingPath)
    },
  }
}

async function stashReflogDirectory(ctx: Context, root: string, signal: AbortSignal): Promise<string> {
  const format = await checkoutGit(ctx, root, ['config', '--get', 'extensions.refStorage'], signal, [0, 1])
  if (!['', 'files'].includes(format.stdout.trim())) {
    throw new GitGraphError('此引用存储格式不支持按确认对象删除 Stash。可在图谱中应用，或在 Git 中管理 Stash。')
  }
  return resolveGitCommonDirectory(ctx, root, signal)
}

/** Match the expected entry while holding refs/stash.lock, then rewrite Git's files-format reflog. */
async function dropConfirmedStash(ctx: Context, root: string, directory: string,
  ordinal: number, hash: string, signal: AbortSignal): Promise<void> {
  const ref = join(directory, 'refs', 'stash')
  const log = join(directory, 'logs', 'refs', 'stash')
  const refLock = await lockGitFile(ref)
  try {
    const current = await checkoutGit(ctx, root, ['rev-parse', '--verify', '--quiet', 'refs/stash'], signal, [0, 1])
    const symbolic = await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'refs/stash'], signal, [0, 1])
    if (current.exitCode !== 0 || symbolic.exitCode === 0) throw new GitGraphError('Stash 引用已改变，请刷新')
    // Decode as bytes, so rewriting a neighbouring entry preserves Git's original metadata.
    const raw = await readFile(log, { signal })
    const entries = raw.toString('latin1').split('\n')
    if (entries.pop() !== '') throw new GitGraphError('Stash reflog 记录不完整')
    const index = entries.length - 1 - ordinal
    const object = (entry: string | undefined) => entry?.split(' ', 3)[1]
    const previousTip = current.stdout.trim()
    if (object(entries.at(-1)) !== previousTip || object(entries[index]) !== hash) {
      throw new GitGraphError('Stash 栈已变化，请刷新后重新选择条目')
    }
    const removed = entries[index]!
    const following = entries[index + 1]
    if (following !== undefined) entries[index + 1] = removed.slice(0, hash.length) + following.slice(hash.length)
    entries.splice(index, 1)
    const newTip = object(entries.at(-1))
    if (newTip !== undefined && !COMMIT_HASH_PATTERN.test(newTip)) throw new GitGraphError('Stash reflog 对象无效')
    if (newTip === undefined) {
      // Git may have packed refs/stash. Remove its exact packed entry under the packed-refs lock.
      const packed = join(directory, 'packed-refs')
      const packedLock = await lockGitFile(packed)
      try {
        const contents = await readFile(packed).catch(missingPath)
        const lines = contents?.toString('latin1').split('\n') ?? []
        const packedIndex = lines.findIndex(line => /^[a-f0-9]+ refs\/stash$/u.test(line))
        if (packedIndex !== -1) {
          const peeled = lines[packedIndex + 1]?.startsWith('^')
          lines.splice(packedIndex, peeled ? 2 : 1)
          await packedLock.prepare(Buffer.from(lines.join('\n'), 'latin1'))
        }
        signal.throwIfAborted()
        // Remove the loose copy while packed-refs is still locked, so pack-refs cannot copy it again.
        if (packedIndex !== -1) await refLock.prepare(Buffer.from(previousTip + '\n'))
        await unlink(ref).catch(missingPath)
        if (packedIndex !== -1) {
          try { await packedLock.publish() }
          catch (error) {
            await refLock.publish()
            throw error
          }
        }
        await unlink(log)
      } finally {
        await packedLock.release()
      }
    } else {
      const logLock = await lockGitFile(log)
      try {
        await logLock.prepare(Buffer.from(entries.join('\n') + '\n', 'latin1'))
        if (newTip !== previousTip) await refLock.prepare(Buffer.from(newTip + '\n'))
        signal.throwIfAborted()
        await logLock.publish()
        if (newTip !== previousTip) {
          try { await refLock.publish() }
          catch (error) {
            // Git still sees the old tip. Restore its original reflog while we own the ref lock.
            const restore = await lockGitFile(log)
            try { await restore.prepare(raw); await restore.publish() }
            finally { await restore.release() }
            throw error
          }
        }
      } finally {
        await logLock.release()
      }
    }
  } finally {
    await refLock.release()
  }
}

export async function runRemoteOperation(ctx: Context, root: string, input: GitGraphRemoteAction,
  signal: AbortSignal): Promise<GitGraphRemoteSettings> {
  const current = await readRemoteSettings(ctx, root, signal)
  if (input.action === 'list') return current
  if ('selector' in input) {
    const ordinal = stashOrdinalFromSelector(input.selector)
    if (ordinal === null) throw new GitGraphError('Stash 序号无效')
    // Reflog positions can be renumbered while the confirmation is open.
    const selected = await checkoutGit(ctx, root, ['rev-parse', '--verify', '--quiet', input.selector], signal, [0, 1])
    if (selected.stdout.trim() !== input.hash) throw new GitGraphError('Stash 栈已变化，请刷新后重新选择条目')
    signal.throwIfAborted()
    const writing = AbortSignal.timeout(120_000)
    const directory = input.action === 'applyStash' ? undefined : await stashReflogDirectory(ctx, root, writing)
    if (input.action === 'branchFromStash') {
      const branch = localBranchRefFromName(input.branch)
      if (branch === null) throw new GitGraphError('本地分支无效')
      await checkoutGit(ctx, root, ['switch', '--no-guess', '--no-overwrite-ignore', '--no-recurse-submodules',
        '--no-track', '-c', input.branch, input.hash + '^1'], writing)
    }
    if (input.action !== 'dropStash') {
      const restoreIndex = input.action === 'branchFromStash' || input.reinstateIndex
      const result = await checkoutGit(ctx, root, ['stash', 'apply', ...(restoreIndex ? ['--index'] : []), input.hash], writing, [0, 1])
      if (result.exitCode !== 0) throw new GitGraphError([result.stderr.trim(), result.stdout.trim()].filter(Boolean).join('\n') || 'Stash 操作失败')
    }
    if (directory !== undefined) {
      try { await dropConfirmedStash(ctx, root, directory, ordinal, input.hash, writing) }
      catch (error) {
        if (input.action === 'dropStash') throw error
        throw new GitGraphError('已应用确认的 Stash，删除条目未完成：' + sanitizePushReason(error))
      }
    }
    return readRemoteSettings(ctx, root, writing)
  }
  if (input.action === 'pushStash') {
    const args = ['stash', 'push']
    if (input.includeUntracked) args.push('--include-untracked')
    if (input.message !== '') args.push('--message', input.message)
    signal.throwIfAborted()
    const writing = AbortSignal.timeout(120_000)
    await checkoutGit(ctx, root, args, writing, [0], { nativePathspecs: input.includeUntracked })
    return readRemoteSettings(ctx, root, writing)
  }
  if (input.action === 'cherryPick' || input.action === 'revert') {
    const hash = input.commitHash
    if (!COMMIT_HASH_PATTERN.test(hash) || (await checkoutGit(ctx, root, ['cat-file', '-t', hash], signal)).stdout.trim() !== 'commit')
      throw new GitGraphError('所选对象不是提交')
    const parents = (await checkoutGit(ctx, root, ['cat-file', '-p', hash], signal)).stdout.split('\n\n', 1)[0]!.split('\n').filter(line => line.startsWith('parent '))
    if (!Number.isInteger(input.parentIndex) || (parents.length > 1 ? input.parentIndex < 1 || input.parentIndex > parents.length : input.parentIndex !== 0))
      throw new GitGraphError('主线父提交无效，请重新选择')
    const args = input.action === 'revert' ? ['revert', '--no-edit'] : ['cherry-pick', ...(input.noCommit ? ['--no-commit'] : []), ...(input.recordOrigin ? ['-x'] : [])]
    args.push(...await signingArgs(ctx, root, signal))
    if (input.parentIndex) args.push('-m', String(input.parentIndex))
    const state = await readIntegrationState(ctx, root, signal)
    if (state.head !== input.expectedHead || state.ref !== (input.currentBranch === null ? null : localBranchRefFromName(input.currentBranch)))
      throw new GitGraphError('当前分支或 HEAD 已改变，请重新确认')
    if (state.operation || state.conflicts) throw new GitGraphError('请先处理工作树中的操作或冲突')
    signal.throwIfAborted()
    const writing = AbortSignal.timeout(120000)
    const stagedPick = input.action === 'cherryPick' && input.noCommit
    const cleanIndex = stagedPick && (await checkoutGit(ctx, root, ['diff', '--cached', '--quiet', 'HEAD', '--'], signal, [0, 1])).exitCode === 0
    // Git abort restores HEAD. Preserve pre-existing index changes by using the ordinary single-pick path for a dirty index.
    try {
      await checkoutGit(ctx, root, [...args, cleanIndex ? hash + '^!' : hash], writing, [0], { allowSigning: true })
    } catch (error) {
      if (stagedPick && !cleanIndex && (await readIntegrationState(ctx, root, writing)).conflicts)
        throw new GitGraphError('暂不提交的拣选发生冲突。开始前已有暂存改动，请解决冲突文件并暂存，然后刷新图谱。' + String(error))
      throw error
    }
    return readRemoteSettings(ctx, root, writing)
  }
  if (input.action === 'recoverReplay') {
    const active = current.activeReplay
    if (!active || active.kind !== input.kind || active.commitHash !== input.commitHash || active.currentBranch !== input.currentBranch || active.expectedHead !== input.expectedHead)
      throw new GitGraphError('操作状态已改变，请刷新再试')
    if (input.step === 'continue' && active.conflicts) throw new GitGraphError('请先解决并暂存冲突文件')
    // After a staged-only conflict, quitting the sequencer keeps the user's resolution staged.
    const stagedOnly = active.kind === 'cherryPick' && (await readIntegrationState(ctx, root, signal)).operation === 'sequencer'
    const step = stagedOnly ? (input.step === 'continue' ? 'quit' : 'abort') : input.step
    const sign = step === 'continue' ? await signingArgs(ctx, root, signal) : []
    signal.throwIfAborted()
    const writing = AbortSignal.timeout(120000)
    await checkoutGit(ctx, root, ['-c', 'core.editor=true', ...(sign.length ? ['-c', 'commit.gpgSign=true'] : []),
      input.kind === 'cherryPick' ? 'cherry-pick' : 'revert', '--' + step], writing, [0], { allowSigning: true })
    return readRemoteSettings(ctx, root, writing)
  }
  if (input.action === 'merge') {
    const mergeResult = await mergeIntoCurrent(ctx, root, input, signal)
    return { ...await readRemoteSettings(ctx, root, signal), mergeResult }
  }
  if ('mergeHead' in input) {
    const active = current.activeMerge
    if (!active || active.currentBranch !== input.currentBranch || active.expectedHead !== input.expectedHead || active.mergeHead !== input.mergeHead)
      throw new GitGraphError('合并状态已改变，请刷新后重新确认')
    if (input.action === 'continueMerge' && active.conflicts) throw new GitGraphError('请先解决冲突并暂存文件')
    const sign = input.action === 'continueMerge' ? await signingArgs(ctx, root, signal) : []
    const config = sign.length ? ['-c', 'commit.gpgSign=true'] : []
    signal.throwIfAborted()
    const writing = AbortSignal.timeout(120000)
    await checkoutGit(ctx, root, [...config, '-c', 'core.editor=true', 'merge', input.action === 'continueMerge' ? '--continue' : '--abort'], writing, [0], { allowSigning: true })
    return readRemoteSettings(ctx, root, writing)
  }
  const run = (args: string[], network = false) => checkoutGit(ctx, root, args, signal, [0], {
    allowTransport: network, fetchTransport: network, graceMs: 100,
  })
  if (input.action === 'pushBranch') {
    const ref = localBranchRefFromName(input.branch)
    if (!ref) throw new GitGraphError('本地分支无效')
    const remotes = validatePushRemotes(input.remotes, current.remotes.map(remote => remote.name))
    const completed: string[] = []
    for (const remote of remotes) {
      try {
        if ((await branchByRef(ctx, root, ref, signal))?.hash !== input.expectedLocalHash) throw new GitGraphError('本地分支已改变，请重新确认')
        // Pin the source object and limit this action to the selected branch.
        await run(['-c', 'remote.' + remote + '.mirror=false', 'push', '--no-follow-tags', '--', remote, input.expectedLocalHash + ':' + ref], true)
        completed.push(remote)
        if (input.setUpstream) {
          // With an object ID as the source, push cannot infer the local branch.
          if ((await branchByRef(ctx, root, ref, signal))?.hash !== input.expectedLocalHash) {
            throw new GitGraphError('已推送确认的提交，但本地分支已改变，上游未设置')
          }
          await run(['branch', '--set-upstream-to=refs/remotes/' + remote + '/' + input.branch, '--', input.branch])
        }
      } catch (cause) {
        const previous = completed.length ? '已推送：' + completed.join('、') + '。' : ''
        throw new GitGraphError(previous + '推送 ' + remote + ' 未完成：' + sanitizePushReason(cause))
      }
    }
    return readRemoteSettings(ctx, root, signal)
  }
  // Lookup before passing a destination to Git: a fetch action selects a name, never a URL.
  const selectedName = input.action === 'edit' ? input.previous.name : input.action === 'add' ? null : input.name
  const selected = current.remotes.find(remote => remote.name === selectedName)
  if (selectedName !== null && (!selected || selectedName.startsWith('-'))) throw new GitGraphError('所选远端已失效，请刷新')
  if (input.action === 'pullBranch') {
    const pullResult = await pullRemoteBranch(ctx, root, input, signal)
    return { ...current, pullResult }
  }
  if (input.action === 'add' || input.action === 'edit') {
    const { name, url, pushUrl } = input.remote
    if (!name || name.startsWith('-') || /[\x00-\x20\x7f]/u.test(name)) throw new GitGraphError('远端名称无效')
    for (const value of [url, pushUrl]) {
      if (value !== null && (!value || value.startsWith('-') || /[\0\r\n]/u.test(value))) throw new GitGraphError('远端 URL 无效')
    }
    if (input.action === 'add') {
      if (url === null) throw new GitGraphError('请输入 Fetch URL')
      await run(['remote', 'add', name, url])
      if (pushUrl !== null) await run(['remote', 'set-url', name, '--push', pushUrl])
      if (input.fetch) await run(['fetch', name], true)
    } else {
      const old = input.previous
      if (selected?.url !== old.url || selected.pushUrl !== old.pushUrl) throw new GitGraphError('远端配置已改变，请重新打开编辑框')
      if (old.name !== name) await run(['remote', 'rename', old.name, name])
      const setUrl = async (previous: string | null, next: string | null, push: boolean) => {
        if (previous === next) return
        const args = ['remote', 'set-url', ...(push ? ['--push'] : []), name]
        // set-url takes a regular expression for the old URL. Match exactly the URL shown in the form.
        const exact = previous === null ? '' : '^' + previous.replace(/[.*+?^$(){}|[\]\\]/gu, '\\$&') + '$'
        if (next === null) args.push('--delete', exact)
        else if (previous === null) args.push('--add', next)
        else args.push(next, exact)
        await run(args)
      }
      await setUrl(old.url, url, false)
      await setUrl(old.pushUrl, pushUrl, true)
    }
  } else if (input.action === 'fetchBranch') {
    const localRef = localBranchRefFromName(input.branch)
    const trackingRef = 'refs/remotes/' + input.name + '/' + input.branch
    if (!localRef || input.branch === 'HEAD' || await remoteOfTrackingRef(ctx, root, input.name + '/' + input.branch, signal) !== input.name) {
      throw new GitGraphError('远端分支已失效，请刷新')
    }
    const ensureAvailable = async () => {
      const [head, occupied] = await Promise.all([
        checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]),
        worktreeBranchOccupant(ctx, root, localRef, signal),
      ])
      if (currentBranchRef(head) === localRef || occupied) throw new GitGraphError('本地分支已在工作树中检出，无法获取到此分支')
    }
    const [tracking, local] = await Promise.all([
      branchByRef(ctx, root, trackingRef, signal), branchByRef(ctx, root, localRef, signal), ensureAvailable(),
    ])
    if (!tracking || !local || local.hash !== input.expectedLocalHash) throw new GitGraphError('分支已改变，请刷新后重新确认')

    // Network negotiation can outlive the confirmation. Fetch a pinned object, then
    // let Git atomically update only the local tip the user actually confirmed.
    const incoming = 'refs/dsh-git-graph/fetch/' + randomUUID()
    try {
      await run(['fetch', ...(input.force ? ['-f'] : []), input.name, localRef + ':' + incoming], true)
      const next = (await run(['rev-parse', '--verify', incoming + '^{commit}'])).stdout.trim()
      if (!input.force && (await checkoutGit(ctx, root, ['merge-base', '--is-ancestor', local.hash, next], signal, [0, 1])).exitCode !== 0) {
        throw new GitGraphError('无法快进（non-fast-forward），本地分支与远端分支已分叉')
      }
      await ensureAvailable()
      // Let Git's receiver recheck linked-worktree occupancy and the exact old value.
      const receiver = 'git -c receive.denyCurrentBranch=refuse -c receive.denyNonFastForwards=false receive-pack'
      await run(['push', '--no-follow-tags', '--no-verify', '--receive-pack=' + receiver,
        '--force-with-lease=' + localRef + ':' + local.hash, '--', '.', next + ':' + localRef], true)
    } finally {
      // Cancellation must also release this operation's private ref.
      await checkoutGit(ctx, root, ['update-ref', '-d', incoming], AbortSignal.timeout(10000))
    }
  } else if (input.action === 'fetch') {
    if (input.pruneTags && !input.prune) throw new GitGraphError('获取时清理 Tag 需要同时启用 Prune')
    if (input.pruneTags) {
      const version = (await run(['--version'])).stdout.match(/git version (\d+)\.(\d+)/u)
      if (version && (Number(version[1]) < 2 || (Number(version[1]) === 2 && Number(version[2]) < 17))) {
        throw new GitGraphError('Prune Tags 需要 Git 2.17 或更高版本')
      }
    }
    await run(['fetch', input.name ?? '--all', ...(input.prune ? ['--prune'] : []), ...(input.pruneTags ? ['--prune-tags'] : [])], true)
  } else {
    await run(['remote', input.action, input.name], input.action === 'prune')
  }
  return readRemoteSettings(ctx, root, signal)
}

/** Recheck the tag object selected in the graph before acting on its name. */
async function confirmedTag(ctx: Context, root: string, request: { ref: string; objectHash: string }, signal: AbortSignal) {
  const name = tagNameFromRef(request.ref)
  if (name === null || !COMMIT_HASH_PATTERN.test(request.objectHash)) throw pushTagFailure('invalid-target', 'Tag 引用或对象无效')
  const tag = await tagState(ctx, root, request.ref, signal)
  if (!tag) throw pushTagFailure('tag-missing', `Tag ${name} 已不存在`)
  if (tag.objectHash !== request.objectHash.toLowerCase()) throw pushTagFailure('tag-moved', `Tag ${name} 在确认后已变化，请刷新`)
  return tag
}

async function configuredTagRemotes(ctx: Context, root: string, remotes: readonly string[], signal: AbortSignal) {
  const configured = await checkoutGit(ctx, root, ['remote'], signal)
  return validatePushRemotes(remotes, configured.stdout.split(/\r?\n/u))
}

export async function deleteTag(ctx: Context, root: string, request: GitGraphDeleteTagRequest,
  signal: AbortSignal): Promise<GitGraphDeleteTagResult> {
  const tag = await confirmedTag(ctx, root, request, signal)
  if (request.remote !== null) {
    await configuredTagRemotes(ctx, root, [request.remote], signal)
    // Only proceed to the local compare-and-delete after the remote acknowledges deletion.
    await checkoutGit(ctx, root, ['push', '--no-follow-tags',
      '--force-with-lease=' + tag.ref + ':' + tag.objectHash, '--', request.remote, ':' + tag.ref], signal, [0], { allowTransport: true })
  }
  await checkoutGit(ctx, root, ['update-ref', '--no-deref', '-d', tag.ref, tag.objectHash], signal)
  return { ref: tag.ref }
}

export async function archiveTag(ctx: Context, root: string, request: GitGraphArchiveTagRequest,
  signal: AbortSignal): Promise<GitGraphArchiveTagResult> {
  const tag = await confirmedTag(ctx, root, request, signal)
  const result = await runGit(ctx, root, ['archive', `--format=${request.format}`, tag.objectHash], signal, [0],
    handle => readGitBytes(handle, ARCHIVE_MAX_BYTES))
  return { base64: result.stdout.toString('base64') }
}

export async function pushTag(
  ctx: Context,
  root: string,
  request: GitGraphPushTagRequest,
  signal: AbortSignal,
): Promise<GitGraphPushTagResult> {
  const inspected = await confirmedTag(ctx, root, request, signal)
  const name = inspected.name
  const remotes = await configuredTagRemotes(ctx, root, request.remotes, signal)
  const results: GitGraphPushTagResult['remotes'][number][] = []
  for (let index = 0; index < remotes.length; index += 1) {
    signal.throwIfAborted()
    const latest = await tagState(ctx, root, request.ref, signal)
    if (latest === undefined || latest.objectHash !== inspected.objectHash) {
      const reason = `Tag ${name} 在推送前发生变化，未推送`
      results.push({ remote: remotes[index]!, ok: false, reason })
      break
    }
    const remote = remotes[index]!
    try {
      await checkoutGit(ctx, root, ['push', '--', remote, inspected.objectHash + ':' + inspected.ref], signal,
        [0], { allowTransport: true, graceMs: 100 })
      results.push({ remote, ok: true, reason: null })
    } catch (error: unknown) {
      if (signal.aborted) signal.throwIfAborted()
      results.push({ remote, ok: false, reason: sanitizePushReason(error) })
      break
    }
  }
  return { ref: request.ref, name, objectHash: inspected.objectHash, remotes: results }
}
function renameBranchFailure(category: GitRenameBranchFailure, reason: string,
  cause?: unknown): GitRenameBranchError {
  return new GitRenameBranchError(category, reason, cause === undefined ? undefined : { cause })
}

function sameWorktreePath(left: string, right: string): boolean {
  return process.platform === 'win32'
    ? left.replaceAll('\\', '/').toLowerCase() === right.replaceAll('\\', '/').toLowerCase()
    : left === right
}

/**
 * Ask Git which worktree currently has this branch. Renaming a branch checked
 * out elsewhere would update that other worktree's HEAD, so it is refused
 * before this process writes anything.
 */
export async function worktreeBranchOccupant(ctx: Context, root: string, ref: string,
  signal: AbortSignal): Promise<string | undefined> {
  const listed = await checkoutGit(ctx, root, ['worktree', 'list', '--porcelain', '-z'], signal)
  let worktree: string | undefined
  let branch: string | undefined
  const inspect = async (): Promise<string | undefined> => {
    const current = worktree
    if (branch !== ref || current === undefined) return undefined
    const actual = await realpath(current).catch(() => resolve(current))
    return sameWorktreePath(actual, root) ? undefined : current
  }
  for (const token of listed.stdout.split('\u0000')) {
    if (token.length === 0) {
      const occupant = await inspect()
      if (occupant !== undefined) return occupant
      worktree = undefined
      branch = undefined
      continue
    }
    if (token.startsWith('worktree ')) worktree = token.slice('worktree '.length)
    else if (token.startsWith('branch ')) branch = token.slice('branch '.length)
  }
  return inspect()
}

interface RenameBranchState {
  readonly oldBranch: GitGraphBranch | undefined
  readonly branch: GitGraphBranch | undefined
  readonly head: string | null
  readonly currentRef: string | null
  readonly upstream: string | null
}

async function renameBranchState(ctx: Context, root: string, oldRef: string, newRef: string,
  signal: AbortSignal): Promise<RenameBranchState> {
  const [oldBranch, branch, head, current, upstream] = await Promise.all([
    branchByRef(ctx, root, oldRef, signal),
    branchByRef(ctx, root, newRef, signal),
    checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal, [0, 1, 128]),
    checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]),
    upstreamOf(ctx, root, newRef, signal),
  ])
  return {
    oldBranch,
    branch,
    head: head.exitCode === 0 ? head.stdout.trim() : null,
    currentRef: currentBranchRef(current),
    upstream,
  }
}

function mapRenameBranchError(error: unknown, oldName: string, newName: string): GitRenameBranchError {
  if (error instanceof GitRenameBranchError) return error
  const message = error instanceof Error ? error.message : String(error)
  if (/already exists|a branch named .* already exists/iu.test(message)) {
    return renameBranchFailure('branch-exists',
      `本地分支 ${newName} 已存在。未修改旧分支 ${oldName}，请换一个名称后重试`, error)
  }
  if (/already used by worktree|is already checked out at|checked out at/iu.test(message)) {
    return renameBranchFailure('worktree-occupied',
      `本地分支 ${oldName} 已在另一个 Git worktree 中检出，未重命名`, error)
  }
  if (/no branch named|not found|cannot rename branch/iu.test(message)) {
    return renameBranchFailure('branch-missing', `本地分支 ${oldName} 已不存在，未重命名`, error)
  }
  if (/not a valid branch name|invalid reference/iu.test(message)) {
    return renameBranchFailure('invalid-target', `新分支名 ${newName} 无效：${message}`, error)
  }
  return renameBranchFailure('failed', `重命名分支 ${oldName} 为 ${newName} 失败：${message}`, error)
}

/**
 * Rename one direct local branch through Git's own non-force rename command.
 * The old ref and observed tip are bound to the confirmation, a branch checked
 * out in another worktree is refused, and Git remains responsible for HEAD,
 * reflog, branch configuration and upstream.
 */
export async function renameBranch(
  ctx: Context,
  root: string,
  request: GitGraphRenameBranchRequest,
  signal: AbortSignal,
): Promise<GitGraphRenameBranchResult> {
  const oldName = localBranchNameFromRef(request.ref)
  const newName = request.newBranchName
  const newRef = localBranchRefFromName(newName)
  if (oldName === null || newRef === null || !COMMIT_HASH_PATTERN.test(request.expectedHash)) {
    throw renameBranchFailure('invalid-target', '只能以完整本地分支 ref、已知 tip 和合法新分支名重命名')
  }
  if (oldName === newName) throw renameBranchFailure('invalid-target', '新分支名必须与旧分支不同')
  const expected = request.expectedHash.toLowerCase()
  const old = await branchByRef(ctx, root, request.ref, signal)
  if (old === undefined) {
    throw renameBranchFailure('branch-missing', `本地分支 ${oldName} 已不存在或不是直接引用，未重命名`)
  }
  if (old.hash.toLowerCase() !== expected) {
    throw renameBranchFailure('branch-moved',
      `本地分支 ${oldName} 的 tip 已从 ${expected.slice(0, 12)} 变为 ${old.hash.slice(0, 12)}，未重命名`)
  }

  const existing = await checkoutGit(ctx, root, ['show-ref', '--verify', '--quiet', newRef], signal, [0, 1])
  if (existing.exitCode === 0) {
    throw renameBranchFailure('branch-exists',
      `本地分支 ${newName} 已存在。未修改旧分支 ${oldName}，请换一个名称后重试`)
  }

  const currentBefore = currentBranchRef(await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]))
  const occupant = await worktreeBranchOccupant(ctx, root, request.ref, signal)
  if (occupant !== undefined) {
    throw renameBranchFailure('worktree-occupied',
      `本地分支 ${oldName} 已在另一个 Git worktree 中检出（${occupant}），未重命名`)
  }
  const upstreamBefore = await upstreamOf(ctx, root, request.ref, signal)

  try {
    await checkoutGit(ctx, root, ['branch', '-m', '--', oldName, newName], signal)
  } catch (error: unknown) {
    const state = await renameBranchState(ctx, root, request.ref, newRef, signal).catch(() => undefined)
    const mapped = mapRenameBranchError(error, oldName, newName)
    if (mapped.category !== 'failed' || state === undefined) throw mapped
    const reason = error instanceof Error ? error.message : String(error)
    throw renameBranchFailure('failed',
      `重命名 ${oldName} 的状态不完整：旧引用 ${state.oldBranch === undefined ? '不存在' : `tip ${state.oldBranch.hash.slice(0, 12)}`}，` +
      `新引用 ${state.branch === undefined ? '不存在' : `tip ${state.branch.hash.slice(0, 12)}`}，` +
      `HEAD ${state.head?.slice(0, 12) ?? '无'}；未删除或改写任何引用，请刷新核实。命令：${reason}`, error)
  }

  const state = await renameBranchState(ctx, root, request.ref, newRef, signal)
  if (state.branch === undefined || state.oldBranch !== undefined) {
    throw renameBranchFailure('failed',
      `Git 报告成功但引用状态不符合预期：旧引用${state.oldBranch === undefined ? '已消失' : '仍存在'}，` +
      `新引用${state.branch === undefined ? '不存在' : '已存在'}；请刷新核实`)
  }
  if (state.branch.hash.toLowerCase() !== expected) {
    throw renameBranchFailure('failed',
      `新分支 ${newName} 的实际 tip 为 ${state.branch.hash.slice(0, 12)}，不是已知的 ${expected.slice(0, 12)}；请刷新核实`)
  }
  const wasCurrent = currentBefore === request.ref
  if ((wasCurrent && state.currentRef !== newRef)
    || (!wasCurrent && state.currentRef !== currentBefore)) {
    throw renameBranchFailure('failed',
      `部分成功：本地分支已重命名为 ${newName}，但实际 HEAD 为 ${state.currentRef ?? '游离 HEAD'}；请刷新核实`)
  }
  if (state.upstream !== upstreamBefore) {
    throw renameBranchFailure('failed',
      `部分成功：本地分支已重命名为 ${newName}，但 upstream 从 ${upstreamBefore ?? '无'} 变为 ${state.upstream ?? '无'}；请刷新核实`)
  }
  return {
    oldRef: request.ref,
    ref: newRef,
    branch: newName,
    commitHash: state.branch.hash,
    head: state.head,
    wasCurrent,
    upstream: state.upstream,
  }
}

/** Read one exact local or remote-tracking branch from a pinned worktree. */
async function branchByRef(ctx: Context, root: string, ref: string, signal: AbortSignal): Promise<GitGraphBranch | undefined> {
  const listed = await checkoutGit(ctx, root, ['for-each-ref', `--format=${BRANCH_FORMAT}`, ref], signal)
  return parseBranches(listed.stdout, null).find(branch => branchRef(branch) === ref)
}

/** The short upstream Git reports for an exact local branch, never inferred here. */
async function upstreamOf(ctx: Context, root: string, localRef: string, signal: AbortSignal): Promise<string | null> {
  const listed = await checkoutGit(ctx, root, [
    'for-each-ref', '--format=%(refname)%00%(upstream:short)%00%(upstream)', localRef,
  ], signal)
  for (const line of listed.stdout.split(/\r?\n/u)) {
    const [actualRef = '', short = '', full = ''] = line.split('\u0000')
    if (actualRef !== localRef) continue
    return short.trim().length > 0 ? short.trim() : full.trim().length > 0 ? full.trim() : null
  }
  return null
}

/** The configured remote that owns an exact remote-tracking ref, longest first. */
async function remoteOfTrackingRef(ctx: Context, root: string, name: string, signal: AbortSignal): Promise<string | null> {
  const remotes = (await checkoutGit(ctx, root, ['remote'], signal)).stdout
    .split(/\r?\n/u).map(remote => remote.trim()).filter(remote => remote.length > 0)
    .sort((left, right) => right.length - left.length)
  return remotes.find(remote => name.startsWith(`${remote}/`)) ?? null
}

/** Read the actual branch, HEAD and upstream after a write attempt. */
async function trackingState(ctx: Context, root: string, localRef: string, signal: AbortSignal): Promise<{
  readonly branch: GitGraphBranch | undefined
  readonly head: string | null
  readonly upstream: string | null
}> {
  const [local, upstream] = await Promise.all([
    branchByRef(ctx, root, localRef, signal),
    upstreamOf(ctx, root, localRef, signal),
  ])
  const headResult = await checkoutGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal, [0, 1, 128])
  return {
    branch: local,
    head: headResult.exitCode === 0 ? headResult.stdout.trim() : null,
    upstream,
  }
}

function trackingFailure(category: GitTrackingCheckoutFailure, _branch: string, reason: string, cause?: unknown): GitTrackingCheckoutError {
  return new GitTrackingCheckoutError(category, reason, cause === undefined ? undefined : { cause })
}

/**
 * Create and check out a local branch from one exact remote-tracking ref, or
 * explicitly switch to an existing same-named branch without touching its
 * upstream. Both paths share the local checkout guard and fixed Git arguments.
 * A failed/partial create is re-read before reporting so a retry can recover
 * the branch Git actually made instead of creating another one.
 */
export async function checkoutRemoteTrackingBranch(
  ctx: Context,
  root: string,
  request: GitGraphTrackingCheckoutRequest,
  signal: AbortSignal,
): Promise<GitGraphTrackingCheckoutResult> {
  const remoteName = remoteTrackingNameFromRef(request.ref)
  const localRef = localBranchRefFromName(request.localBranch)
  if (remoteName === null || localRef === null || !COMMIT_HASH_PATTERN.test(request.expectedHash)) {
    throw trackingFailure('invalid-target', request.localBranch,
      '只能从完整的 refs/remotes/... 跟踪引用创建或检出合法本地分支')
  }
  if (request.mode !== 'create' && request.mode !== 'existing') {
    throw trackingFailure('invalid-target', request.localBranch, '跟踪分支检出模式无效')
  }
  const remote = await branchByRef(ctx, root, request.ref, signal)
  if (remote === undefined || remote.kind !== 'remote' || branchRef(remote) !== request.ref) {
    throw trackingFailure('remote-moved', request.localBranch,
      `远端跟踪引用不存在、是符号引用或已失效：${request.ref}`)
  }
  // A configured remote must own the ref; this also rejects a crafted ref that
  // merely lives under refs/remotes without a real source.
  if (await remoteOfTrackingRef(ctx, root, remote.name, signal) === null) {
    throw trackingFailure('invalid-target', request.localBranch, `无法确认远端跟踪引用的来源：${request.ref}`)
  }
  if (remote.hash.toLowerCase() !== request.expectedHash.toLowerCase()) {
    throw trackingFailure('remote-moved', request.localBranch,
      `远端跟踪引用已移动：确认时为 ${request.expectedHash.slice(0, 12)}，当前为 ${remote.hash.slice(0, 12)}。请刷新后重试`)
  }

  const existing = await branchByRef(ctx, root, localRef, signal)
  const branch = request.localBranch
  const currentBefore = currentBranchRef(await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]))

  if (request.mode === 'existing') {
    if (existing === undefined) {
      throw trackingFailure('invalid-target', branch, `要检出的本地分支不存在：${branch}`)
    }
    try {
      const checked = await checkoutLocalBranch(ctx, root, { ref: localRef }, signal)
      const upstream = await upstreamOf(ctx, root, localRef, signal)
      const verified = await trackingState(ctx, root, localRef, signal)
      if (verified.branch?.hash !== existing.hash || verified.head !== existing.hash) {
        throw trackingFailure('failed', branch, `检出后本地分支 ${branch} 与请求前的 tip 不一致，未修改其 upstream`)
      }
      return {
        ref: request.ref, remoteHash: remote.hash, branch, head: checked.head,
        upstream, alreadyCurrent: checked.alreadyCurrent, created: false,
      }
    } catch (error) {
      if (error instanceof GitTrackingCheckoutError) throw error
      throw mapTrackingCheckoutError(error, branch, '检出已存在分支')
    }
  }

  // A retry after a partial create must adopt only a branch that already points
  // at the confirmed remote tip and has exactly the expected upstream. Any other
  // same-name branch is user work and is never overwritten.
  if (existing !== undefined) {
    const upstream = await upstreamOf(ctx, root, localRef, signal)
    if (existing.hash.toLowerCase() === remote.hash.toLowerCase() && upstream === remoteName) {
      try {
        const checked = currentBefore === localRef
          ? { head: existing.hash, alreadyCurrent: true }
          : await checkoutLocalBranch(ctx, root, { ref: localRef }, signal)
        if (checked.head.toLowerCase() !== remote.hash.toLowerCase()) {
          throw trackingFailure('failed', branch, `恢复已有跟踪分支后 HEAD 与远端 tip 不一致：${branch}`)
        }
        return {
          ref: request.ref, remoteHash: remote.hash, branch, head: checked.head,
          upstream, alreadyCurrent: checked.alreadyCurrent, created: false,
        }
      } catch (error) {
        if (error instanceof GitTrackingCheckoutError) throw error
        throw mapTrackingCheckoutError(error, branch, '恢复已创建分支')
      }
    }
    throw trackingFailure('local-exists', branch,
      `本地分支 ${branch} 已存在。请换一个本地名称，或明确选择检出该已有分支（不会修改它的 upstream）`)
  }

  try {
    // Use the confirmed object for the worktree update. The tracking ref can
    // move between validation and Git launching the switch.
    await checkoutGit(ctx, root, [
      'switch', '--no-guess', '--no-recurse-submodules', '--no-overwrite-ignore',
      '-c', branch, '--no-track', remote.hash,
    ], signal)
  } catch (error: unknown) {
    // Inspect the real result before deciding whether Git left a branch behind.
    const state = await trackingState(ctx, root, localRef, signal).catch(() => undefined)
    const reason = error instanceof Error ? error.message : String(error)
    if (state?.branch !== undefined) {
      throw trackingFailure('failed', branch,
        `部分成功：本地分支 ${branch} 已创建（HEAD ${state.head?.slice(0, 12) ?? '未知'}，upstream ${state.upstream ?? '未设置'}），但检出命令失败：${reason}`, error)
    }
    throw mapTrackingCheckoutError(error, branch, '跟踪检出')
  }

  const sourceAfterSwitch = await branchByRef(ctx, root, request.ref, signal)
  if (sourceAfterSwitch?.hash.toLowerCase() !== remote.hash.toLowerCase()) {
    throw trackingFailure('remote-moved', branch,
      `部分成功：本地分支 ${branch} 已检出到确认的 ${remote.hash.slice(0, 12)}，远端跟踪引用已移动或消失，未设置 upstream。请刷新确认`)
  }
  try {
    await checkoutGit(ctx, root, ['branch', `--set-upstream-to=${request.ref}`, '--', branch], signal)
  } catch (error: unknown) {
    throw trackingFailure('upstream-failed', branch,
      `部分成功：本地分支 ${branch} 已创建并检出，但设置 upstream 失败。请刷新确认`, error)
  }

  const state = await trackingState(ctx, root, localRef, signal)
  const actualRef = currentBranchRef(await checkoutGit(ctx, root, ['symbolic-ref', '--quiet', 'HEAD'], signal, [0, 1]))
  if (actualRef !== localRef || state.branch === undefined || state.head?.toLowerCase() !== remote.hash.toLowerCase()) {
    throw trackingFailure('failed', branch,
      `部分成功：本地分支 ${branch} 的最终状态为 HEAD ${state.head?.slice(0, 12) ?? '未知'}、` +
      `当前引用 ${actualRef ?? '游离 HEAD'}；远端确认 tip 为 ${remote.hash.slice(0, 12)}。请刷新确认`)
  }
  if (state.branch.hash.toLowerCase() !== remote.hash.toLowerCase()) {
    throw trackingFailure('failed', branch,
      `部分成功：本地分支 ${branch} 指向 ${state.branch.hash.slice(0, 12)}，与确认时的远端 tip ${remote.hash.slice(0, 12)} 不一致`)
  }
  if (state.upstream !== remoteName) {
    throw trackingFailure('upstream-failed', branch,
      `部分成功：本地分支 ${branch} 已创建并检出到 ${remote.hash.slice(0, 12)}，但 upstream 为 ${state.upstream ?? '未设置'}，` +
      `期望 ${remoteName}。请刷新确认，勿重复创建分支`)
  }
  return {
    ref: request.ref, remoteHash: remote.hash, branch, head: state.head,
    upstream: state.upstream, alreadyCurrent: currentBefore === localRef, created: true,
  }
}

/** Preserve the local-checkout categories while adding tracking-specific ones. */
function mapTrackingCheckoutError(error: unknown, branch: string, action: string): GitTrackingCheckoutError {
  if (error instanceof GitTrackingCheckoutError) return error
  if (error instanceof GitCheckoutError) {
    const category: GitTrackingCheckoutFailure = error.category === 'not-repository' ? 'not-repository'
      : error.category === 'invalid-target' ? 'invalid-target'
        : error.category === 'worktree-occupied' ? 'worktree-occupied'
          : error.category === 'conflict' ? 'conflict' : 'failed'
    return trackingFailure(category, branch, `${action}失败：${error.message}`, error)
  }
  const message = error instanceof Error ? error.message : String(error)
  if (/already used by worktree|is already checked out at/iu.test(message)) {
    return trackingFailure('worktree-occupied', branch, `本地分支 ${branch} 已在另一个 worktree 中检出`, error)
  }
  if (/would be overwritten|untracked working tree files|Please commit your changes|Please move or remove/iu.test(message)) {
    return trackingFailure('conflict', branch, `Git 拒绝检出 ${branch}，以保护本地已跟踪或未跟踪改动：${message}`, error)
  }
  if (/already exists|a branch named .* already exists/iu.test(message)) {
    return trackingFailure('local-exists', branch, `本地分支 ${branch} 已存在，未覆盖它或它的 upstream`, error)
  }
  if (/not a valid branch name|invalid reference/iu.test(message)) {
    return trackingFailure('invalid-target', branch, `本地分支名或远端跟踪引用无效：${message}`, error)
  }
  return trackingFailure('failed', branch, `${action} ${branch} 失败：${message}`, error)
}

/**
 * Reject a malformed commit hash up front (defense-in-depth). The Typert wire
 * schema already enforces a full 40-hex hash; this guard also protects any
 * direct loader call and yields a stable GitGraphError instead of a git spell.
 */
function assertValidHash(hash: string): void {
  if (!COMMIT_HASH_PATTERN.test(hash)) throw new GitGraphError('提交 Hash 必须为 40 或 64 位十六进制')
}

/** Read one version of a repo-relative file at a full commit hash. */
export async function loadFile(
  ctx: Context,
  cwd: string,
  request: GitGraphFileRequest,
  signal: AbortSignal,
): Promise<GitGraphFileContent> {
  // The existing file endpoint also serves the actual working-tree side. This
  // keeps the host opener fallback on the already-registered read surface.
  if (request.hash === WORKTREE_HASH) {
    return loadWorkingTreeContent(ctx, cwd, { path: request.path }, signal)
  }
  // The Typert schema already enforces a full 40-char hash.
  assertValidHash(request.hash)
  const root = await repositoryRoot(ctx, cwd, signal)
  assertRepoRelativePath(request.path, root)
  const entry = (await runGit(ctx, root, ['ls-tree', '--full-tree', '-z', request.hash, '--', request.path], signal)).stdout.split('\u0000')[0]
  const object = /^(\d+) (\S+) ([a-f0-9]+)\t/u.exec(entry ?? '')
  const oid = object?.[3]
  if (object === null || oid === undefined) throw new GitGraphError('所选版本没有该文件')
  if (object[1] === '160000') {
    const text = `Subproject commit ${oid}\n`
    return { ...request, kind: 'text', text, size: Buffer.byteLength(text), truncated: false }
  }
  if (object[2] !== 'blob') throw new GitGraphError('所选路径不是文件')
  const sizeResult = await runGit(ctx, root, ['cat-file', '-s', oid], signal, [0, 128])
  if (sizeResult.exitCode !== 0) throw new GitObjectMissingError('本地缺少文件对象，无法读取原文')
  const size = Number.parseInt(sizeResult.stdout.trim(), 10)
  if (Number.isNaN(size) || size < 0) throw new GitGraphError('无法读取文件大小')
  if (size > FILE_MAX_BYTES) {
    return { hash: request.hash, path: request.path, kind: 'binary', text: null, size, truncated: true }
  }
  const content = await runGit(ctx, root, ['cat-file', 'blob', oid], signal, [0], handle => readGitBytes(handle, FILE_MAX_BYTES))
  let text: string | null = null
  if (!content.stdout.includes(0)) {
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content.stdout) } catch { /* Invalid UTF-8 is binary. */ }
  }
  return { ...request, kind: text === null ? 'binary' : 'text', text, size, truncated: false }
}

/** Git knows the empty tree for either object format without writing it. */
async function emptyTree(ctx: Context, root: string, signal: AbortSignal): Promise<string> {
  return (await runGit(ctx, root, ['hash-object', '-t', 'tree', '--stdin'], signal)).stdout.trim()
}

async function firstParentOrEmptyTree(ctx: Context, root: string, hash: string, signal: AbortSignal): Promise<string> {
  // %P hides the boundary parent in shallow clones. Read the actual object
  // headers before deciding that this is a root commit.
  const commit = (await runGit(ctx, root, ['cat-file', 'commit', hash], signal)).stdout
  const parent = /^parent ([a-f0-9]+)$/mu.exec(commit.split('\n\n', 1)[0] ?? '')?.[1]
  if (parent === undefined) return emptyTree(ctx, root, signal)
  const present = await runGit(ctx, root, ['cat-file', '-e', `${parent}^{commit}`], signal, [0, 1, 128])
  if (present.exitCode !== 0) throw new GitObjectMissingError('本地缺少父提交，无法读取首父 Diff')
  return parent
}

const INVENTORY_ARGS = ['diff', ...DIFF_OPTIONS, '--diff-filter=AMDRTU', '-z'] as const

async function loadChangeInventory(ctx: Context, root: string, revisions: readonly string[], signal: AbortSignal): Promise<GitGraphFileChange[]> {
  // Both sections use a single Git diff queue, even if an editor changes a file during the read.
  const { stdout } = await runGit(ctx, root, [...INVENTORY_ARGS, '--raw', '--numstat', ...revisions, '--'], signal)
  const fields = stdout.split('\u0000')
  const names: string[] = []
  let index = 0
  while (fields[index]?.startsWith(':')) {
    const record = fields[index++]!
    const type = / ([AMDRTU]\d*)$/u.exec(record)?.[1]
    if (type === undefined) throw new GitGraphError('Git diff raw 记录格式不完整')
    const width = type.startsWith('R') ? 2 : 1
    names.push(type, ...fields.slice(index, index + width))
    index += width
  }
  return mergeFileChanges(parseDiffNameStatus(names.join('\u0000')), parseDiffNumStat(fields.slice(index).join('\u0000')))
}

function exactDiffPaths(oldPath: string, path: string): string[] {
  const paths = [...new Set([oldPath, path])]
  // Literal pathspecs still match descendants. Exclude them explicitly when
  // one side of a rename also exists as a directory on the other side.
  return paths.flatMap(file => [`:(literal)${file}`, `:(exclude,literal)${file}/`])
}

function patchArgs(revisions: readonly string[], oldPath: string, path: string, contextLines: number | undefined, whitespace?:SpaceMode, gitlink = false): string[] {
  // Git considers a gitlink a directory for pathspec matching. Excluding its descendants would also exclude the link.
  const paths = gitlink ? [...new Set([oldPath, path])].map(file => ':(literal)' + file) : exactDiffPaths(oldPath, path)
  return ['--no-literal-pathspecs', 'diff', ...DIFF_OPTIONS, ...patchOptions(contextLines, whitespace), '--submodule=short', ...revisions, '--', ...paths]
}

const HUNK_HEAD_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/u

/** Parse a `git diff` hunk header like `@@ -a,b +c,d @@` into base/new heads. */
export function parseHunkHeader(line: string): { oldStart: number; newStart: number } | null {
  const match = HUNK_HEAD_RE.exec(line)
  if (match === null) return null
  return {
    oldStart: Number.parseInt(match[1] ?? '1', 10),
    newStart: Number.parseInt(match[3] ?? '1', 10),
  }
}

/**
 * Parse the unified text of ONE file diff (`git diff --unified=<n> <base> <new>
 * -- <path>`, where the output is guaranteed to describe a single file) into
 * line records. Old/new line numbers track the two heads so the renderer can
 * show line numbers exactly like vscode-git-graph.
 */
export function parseFileDiff(text: string): GitGraphDiffHunk[] {
  const hunks: GitGraphDiffHunk[] = []
  let oldNo = 0
  let newNo = 0
  let lines: GitGraphDiffLine[] | undefined
  // Git separates patch records with LF. A CR before that LF belongs to file content.
  for (const rawLine of text.split('\n')) {
    if (rawLine.length === 0) continue
    const head = parseHunkHeader(rawLine)
    if (head !== null) {
      lines = []
      hunks.push({ header: rawLine, lines })
      oldNo = head.oldStart
      newNo = head.newStart
      continue
    }
    if (rawLine.startsWith('diff --git ')) lines = undefined
    if (lines === undefined) continue
    const marker = rawLine[0]
    if (marker === '+') {
      lines.push({ type: 'added', content: rawLine.slice(1), oldLine: null, newLine: newNo })
      newNo += 1
    } else if (marker === '-') {
      lines.push({ type: 'removed', content: rawLine.slice(1), oldLine: oldNo, newLine: null })
      oldNo += 1
    } else if (marker === ' ') {
      lines.push({ type: 'context', content: rawLine.slice(1), oldLine: oldNo, newLine: newNo })
      oldNo += 1
      newNo += 1
    }
    // Any other line (`diff --git`, `index`, `old mode`, `\ No newline`, …)
    // is a patch header and is skipped, never treated as context content.
  }
  return hunks
}

function diffContent(patch: string): Pick<GitGraphFileDiff, 'hunks' | 'additions' | 'deletions' | 'binary'> {
  const hunks = parseFileDiff(patch)
  const lines = hunks.flatMap(hunk => hunk.lines)
  return { hunks, binary: /^Binary files /mu.test(patch),
    additions: lines.filter(line => line.type === 'added').length,
    deletions: lines.filter(line => line.type === 'removed').length }
}

/**
 * Load one file's diff using the same range as its enclosing file list. An
 * explicit base compares both selected commits; otherwise use the target's
 * first parent (empty tree for a root commit).
 */
export async function loadFileDiff(
  ctx: Context,
  cwd: string,
  request: GitGraphFileDiffRequest,
  signal: AbortSignal,
): Promise<GitGraphFileDiff> {
  assertValidHash(request.hash)
  // Paths in the file list are repository-root-relative, so they are resolved
  // (and read) at the top level rather than at the session working directory.
  const root = await repositoryRoot(ctx, cwd, signal)
  assertRepoRelativePath(request.path, root)
  if (request.baseHash !== undefined) assertValidHash(request.baseHash)
  const base = request.baseHash ?? await firstParentOrEmptyTree(ctx, root, request.hash, signal)
  const names = await runGit(ctx, root, [...INVENTORY_ARGS, '--name-status', base, request.hash, '--'], signal)
  const changes = parseDiffNameStatus(names.stdout)
  const change = changes.find(file => file.newPath === request.path) ?? changes.find(file => file.oldPath === request.path)
  if (change === undefined) throw new GitGraphError(`文件在所选比较范围内不存在或没有变更：${request.path}`)
  const diff = await runGit(ctx, root, patchArgs([base, request.hash], change.oldPath, change.newPath, request.contextLines, request.whitespace), signal)
  return {
    hash: request.hash,
    path: change.newPath,
    oldPath: change.oldPath,
    status: change.type,
    ...diffContent(diff.stdout),
  }
}

/** The sentinel hash used for the non-committed working-tree side of a diff. */

/** Read the comparison base and status once for the inventory and each file read. */
async function workingTreeInventory(ctx: Context, root: string, signal: AbortSignal, countLines: boolean,
  baseOverride?: string) {
  const [head, porcelain] = await Promise.all([
    baseOverride === undefined
      ? runGit(ctx, root, ['rev-parse', '--verify', 'HEAD'], signal, [0, 1, 128])
      : Promise.resolve(undefined),
    runGit(ctx, root, ['status', '--porcelain=v1', '--untracked-files=all', '-z'], signal),
  ])
  if (baseOverride !== undefined) assertValidHash(baseOverride)
  const base = baseOverride ?? (head?.exitCode === 0 ? head.stdout.trim() : await emptyTree(ctx, root, signal))
  if (baseOverride !== undefined) {
    const present = await runGit(ctx, root, ['cat-file', '-e', `${baseOverride}^{commit}`], signal, [0, 1, 128])
    if (present.exitCode !== 0) throw new GitObjectMissingError('比较基准提交在本地不存在（可能已被回收或属于浅克隆边界）')
  }
  const status = parseWorkingTreeStatus(porcelain.stdout)
  const tracked = countLines
    ? await loadChangeInventory(ctx, root, [base], signal)
    : parseDiffNameStatus((await runGit(ctx, root, [...INVENTORY_ARGS, '--name-status', base, '--'], signal)).stdout)
      .map(change => ({ ...change, additions: null, deletions: null }))
  const changes = new Map(tracked.map(change => [change.newPath, change]))
  const recreated = new Set<string>()
  for (const path of status.untracked) {
    if (changes.get(path)?.type === 'D') recreated.add(path)
    changes.set(path, { type: recreated.has(path) ? 'M' : 'A', oldPath: path, newPath: path, additions: null, deletions: null })
  }
  for (const path of status.conflicts) {
    const change = changes.get(path)
    changes.set(path, { oldPath: path, newPath: path, additions: null, deletions: null, ...change, type: 'U' })
  }
  return { base, changes, untracked: new Set(status.untracked), recreated, conflicts: new Set(status.conflicts) }
}

export async function loadWorkingTreeChanges(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphWorkingTreeChanges> {
  const root = await repositoryRoot(ctx, cwd, signal)
  const { changes } = await workingTreeInventory(ctx, root, signal, true)
  return { changes: [...changes.values()] }
}

async function diffUntracked(ctx: Context, root: string, path: string, base: string | undefined, signal: AbortSignal,
  oldPath = path, contextLines?: number, whitespace?:SpaceMode): Promise<string> {
  const args = ['diff', '--no-index', ...DIFF_OPTIONS, ...patchOptions(contextLines, whitespace), '--']
  const target = resolve(root, path)
  if (base === undefined) return (await runGit(ctx, root, [...args, '/dev/null', target], signal, [0, 1])).stdout
  // The recreated file is outside the index. Compare it with the previous
  // blob using a temporary file, leaving the working tree and index untouched.
  const baseObject = await runGit(ctx, root, ['cat-file', '-e', `${base}:${oldPath}`], signal, [0, 1, 128])
  if (baseObject.exitCode !== 0) return (await runGit(ctx, root, [...args, '/dev/null', target], signal, [0, 1])).stdout
  const old = (await runGit(ctx, root, ['cat-file', 'blob', `${base}:${oldPath}`], signal, [0], handle => readGitBytes(handle, OUTPUT_MAX_BYTES))).stdout
  const dir = await mkdtemp(resolve(tmpdir(), 'dsh-git-diff-'))
  const file = resolve(dir, 'base')
  try {
    await writeFile(file, old)
    return (await runGit(ctx, root, [...args, file, target], signal, [0, 1])).stdout
  } finally {
    await unlink(file).catch(error => { missingPath(error) })
    await rmdir(dir)
  }
}

/**
 * Diff one file in the working tree against HEAD (or the empty tree for an
 * untracked file). This is the working-tree counterpart of `loadFileDiff` and
 * drives the per-file diff view for uncommitted changes.
 */
export async function loadWorkingTreeFile(
  ctx: Context,
  cwd: string,
  request: GitGraphWorkingTreeFileRequest,
  signal: AbortSignal,
): Promise<GitGraphFileDiff> {
  // The path came from the change inventory, which Git reports relative to the
  // repository root; a pathspec, by contrast, is resolved against the process
  // working directory. Resolve both at the root so a session that runs in a
  // subdirectory still matches its own files.
  const root = await repositoryRoot(ctx, cwd, signal)
  assertRepoRelativePath(request.path, root)
  const { base, changes, untracked, recreated, conflicts } = await workingTreeInventory(ctx, root, signal, false,
    request.baseHash)
  const change = changes.get(request.path) ?? [...changes.values()].find(file => file.oldPath === request.path)
  if (change === undefined) throw new GitGraphError(`文件在工作区不存在或没有变更：${request.path}`)
  let gitlink = false
  if (change.type === 'D') {
    const tree = await runGit(ctx, root, ['ls-tree', '--full-tree', '-z', base, '--', change.oldPath], signal)
    gitlink = tree.stdout.startsWith('160000 commit ')
  } else {
    const actual = await lstat(resolve(root, change.newPath)).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
        throw new GitGraphError(`工作区文件缺失，无法读取实际内容：${change.newPath}`)
      }
      throw new GitGraphError(`无法读取工作区文件 ${change.newPath}：${error.code ?? '未知错误'}`)
    })
    gitlink = actual.isDirectory()
      && (await indexedGitlinks(ctx, root, signal, change.newPath)).includes(change.newPath)
    if (!actual.isFile() && !actual.isSymbolicLink() && !gitlink) {
      throw new GitGraphError(`工作区路径不是普通文件，未按空文件处理：${change.newPath}`)
    }
  }
  let patch: string
  if (untracked.has(change.newPath)) {
    // A file recreated after a staged deletion diffs against its old baseline
    // content; other untracked files diff against empty content.
    patch = await diffUntracked(ctx, root, change.newPath, recreated.has(change.newPath) ? base : undefined, signal,
      change.oldPath, request.contextLines, request.whitespace)
  } else if (conflicts.has(change.newPath)) {
    // An unmerged index has no single reliable side. Read the actual conflict
    // markers on disk against the chosen base instead of presenting an empty
    // or index-only result as the working tree.
    patch = await diffUntracked(ctx, root, change.newPath, base, signal, change.oldPath, request.contextLines, request.whitespace)
  } else {
    patch = (await runGit(ctx, root, patchArgs([base], change.oldPath, change.newPath, request.contextLines, request.whitespace, gitlink), signal)).stdout
  }
  return {
    hash: WORKTREE_HASH,
    path: change.newPath,
    oldPath: change.oldPath,
    status: change.type,
    ...diffContent(patch),
  }
}

/**
 * Read the actual on-disk bytes of one repository-relative file. The graph
 * keeps this internal fallback alongside the optional Host desktop action.
 */
async function loadWorkingTreeContent(
  ctx: Context,
  cwd: string,
  request: GitGraphWorkingTreeFileRequest,
  signal: AbortSignal,
): Promise<GitGraphFileContent> {
  const root = await repositoryRoot(ctx, cwd, signal)
  assertRepoRelativePath(request.path, root)
  signal.throwIfAborted()
  const target = resolve(root, request.path)
  const actual = await realpath(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw new GitGraphError(`当前工作文件缺失：${request.path}`)
    throw new GitGraphError(`无法读取当前工作文件 ${request.path}：${error.code ?? '未知错误'}`)
  })
  const within = relative(resolve(root), actual)
  if (within === '..' || within.startsWith(`..${sep}`) || isAbsolute(within)) {
    throw new GitGraphError('当前工作文件经符号链接指向仓库外，已拒绝读取')
  }
  if (within.split(sep).some(part => part.toLowerCase() === '.git')) {
    throw new GitGraphError('当前工作文件预览不读取 .git 元数据')
  }
  const info = await lstat(actual)
  if (!info.isFile()) throw new GitGraphError(`当前工作路径不是普通文件：${request.path}`)
  if (info.size > FILE_MAX_BYTES) {
    return { hash: WORKTREE_HASH, path: request.path, kind: 'binary', text: null, size: info.size, truncated: true }
  }
  const bytes = await readFile(actual).catch((error: unknown) => {
    throw new GitGraphError(`无法读取当前工作文件 ${request.path}：${error instanceof Error ? error.message : String(error)}`)
  })
  let text: string | null = null
  if (!bytes.includes(0)) {
    try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) } catch { /* invalid UTF-8 */ }
  }
  return {
    hash: WORKTREE_HASH,
    path: request.path,
    kind: text === null ? 'binary' : 'text',
    text,
    size: bytes.length,
    truncated: false,
  }
}

/** Compare two commits (left → right) and return file status/line counts. */
export async function loadCompare(
  ctx: Context,
  cwd: string,
  request: GitGraphCompareRequest,
  signal: AbortSignal,
): Promise<GitGraphCompareResult> {
  assertValidHash(request.baseHash)
  if (request.targetHash === WORKTREE_HASH) {
    const root = await repositoryRoot(ctx, cwd, signal)
    const { changes } = await workingTreeInventory(ctx, root, signal, true, request.baseHash)
    return { baseHash: request.baseHash, targetHash: WORKTREE_HASH, changes: [...changes.values()] }
  }
  assertValidHash(request.targetHash)
  return {
    baseHash: request.baseHash,
    targetHash: request.targetHash,
    changes: await loadChangeInventory(ctx, cwd, [request.baseHash, request.targetHash], signal),
  }
}

/** Read only the repository-bound Tag dialog settings; private key material is never read. */
export async function loadTagConfig(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphTagConfig> {
  const result = await runGit(ctx, cwd, ['config', '--null', '--get-regexp', '^(gitgraph\\..*|remote\\.pushdefault)$'], signal, [0, 1])
  let pushToRemote = false
  let type: 'annotated' | 'lightweight' = 'annotated'
  let signTags = false
  let pushDefault: string | null = null
  for (const record of result.stdout.split('\u0000')) {
    if (record.length === 0) continue
    const split = record.indexOf('\n')
    if (split < 0) continue
    const key = record.slice(0, split).toLowerCase()
    const value = record.slice(split + 1).trim()
    if (key === 'gitgraph.dialogaddtagpushtoremote') pushToRemote = /^(?:true|yes|on|1)$/iu.test(value)
    else if (key === 'gitgraph.dialogaddtagtype') {
      if (/^lightweight$/iu.test(value)) type = 'lightweight'
      else if (/^annotated$/iu.test(value)) type = 'annotated'
    } else if (key === 'gitgraph.signtags') signTags = /^(?:true|yes|on|1)$/iu.test(value)
    else if (key === 'remote.pushdefault') pushDefault = value.length > 0 ? value : null
  }
  return { dialogAddTagPushToRemote: pushToRemote, dialogAddTagType: type, signTags, pushDefault }
}

/** Load repository-level metadata (tags + stashes) for the on-demand view. */
export async function loadMetadata(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphMetadata> {
  const [tags, stashes, config] = await Promise.all([
    loadTags(ctx, cwd, signal),
    loadStashes(ctx, cwd, signal),
    loadTagConfig(ctx, cwd, signal),
  ])
  return { tags, stashes, config }
}

/** Resolve identity from Git, never from an email or URL supplied by the browser. */
export async function loadAvatarAuthors(ctx: Context, cwd: string, hashes: readonly string[], signal: AbortSignal): Promise<{ authors: AvatarAuthor[]; remote: string | null }> {
  if (hashes.length === 0 || hashes.length > MAX_AVATAR_BATCH) throw new GitGraphError('头像请求数量超出范围')
  for (const hash of hashes) assertValidHash(hash)
  const [log, remote] = await Promise.all([
    runGit(ctx, cwd, ['log', '-z', '--no-walk=unsorted', '--format=%aE%x00%ae', ...hashes, '--'], signal),
    runGit(ctx, cwd, ['config', '--null', '--get-regexp', '^remote\\..*\\.url$'], signal, [0, 1]),
  ])
  const authors = [...gitRecords(log.stdout, 2)].map(([email, sourceEmail]) => {
    if (email === undefined || sourceEmail === undefined) throw new GitGraphError('Git 头像作者字段不完整')
    return { email: email.trim(), sourceEmail: sourceEmail.trim() }
  })
  const remotes = remote.stdout.split('\u0000').filter(Boolean)
  const preferred = remotes.find(record => record.startsWith('remote.origin.url\n')) ?? (remotes.length === 1 ? remotes[0] : undefined)
  return { authors, remote: preferred?.slice(preferred.indexOf('\n') + 1).trim() ?? null }
}
