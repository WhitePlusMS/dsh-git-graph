import type { WorkspaceRequest, WorkspaceResult } from './workspace-contract.ts'
import { runWorkspace } from './workspace.ts'
import { additionalDirectories } from './session-directories.ts'
import { RepositoryWatches } from './watch.ts'
import type { GitGraphRemoteAction, GitGraphRemoteSettings } from './domain.ts'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type {
  GitGraphAddTagRequest,
  GitGraphAddTagResult,
  GitGraphAvatarRequest,
  GitGraphAvatarResult,
  GitGraphCommitTarget,
  GitGraphCheckoutRequest,
  GitGraphCheckoutResult,
  GitGraphCommitDetails,
  GitGraphCommitRequest,
  GitGraphCompareRequest,
  GitGraphCompareResult,
  GitGraphCreateBranchRequest,
  GitGraphCreateBranchResult,
  GitGraphFileContent,
  GitGraphFileDiff,
  GitGraphFileDiffRequest,
  GitGraphFileRequest,
  GitGraphQuery,
  GitGraphMetadata,
  GitGraphDeleteTagRequest,
  GitGraphArchiveTagRequest,
  GitGraphPushTagRequest,
  GitGraphDeleteTagResult,
  GitGraphArchiveTagResult,
  GitGraphPushTagResult,
  GitGraphSnapshot,
  GitGraphWorkingTreeChanges,
  GitGraphWorkingTreeFileRequest,
  GitGraphAddRepositoryRequest,
  GitGraphAddRepositoryResult,
  GitGraphRepositories,
  GitGraphRepositoriesRequest,
  GitGraphRenameBranchRequest,
  GitGraphRenameBranchResult,
  GitGraphRepositoryRequest,
  GitGraphRepositoryScope,
  GitGraphTrackingCheckoutRequest,
  GitGraphTrackingCheckoutResult,
} from './domain.ts'
import { runRemoteOperation, archiveTag, deleteTag, sanitizePushReason, addRepository, addTag as addTagAtCommit, checkoutCommit as detachAtCommit, checkoutLocalBranch, checkoutRemoteTrackingBranch, createBranch as createBranchAtCommit, GitAddTagError, GitCheckoutError, GitCreateBranchError, GitGraphError, GitObjectMissingError, GitOutputLimitError, GitPushTagError, GitRenameBranchError, GitRepositoryAddError, GitSubmoduleUnavailableError, GitTrackingCheckoutError, loadAvatarAuthors, loadCommitDetails, loadCompare, loadFile, loadFileDiff, loadGitGraph, loadMetadata, loadRepositories, loadWorkingTreeChanges, loadWorkingTreeFile, pushTag as pushTagRef, renameBranch as renameLocalBranch, resolveCheckoutRoot, resolveGitCommonDirectory, resolveRepository } from './git.ts'
import { AvatarStore } from './avatars.ts'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'gitGraph/missing-object': Record<string, never>
    'gitGraph/output-limit': Record<string, never>
    'gitGraph/submodule-unavailable': Record<string, never>
    'gitGraph/invalid-repository-path': Record<string, never>
    'gitGraph/repository-outside-workspace': Record<string, never>
    'gitGraph/repository-not-root': Record<string, never>
    'gitGraph/repository-permission': Record<string, never>
    'gitGraph/repository-unavailable': Record<string, never>
    'gitGraph/timeout': Record<string, never>
    'gitGraph/workspace-unavailable': Record<string, never>
    'gitGraph/not-repository': Record<string, never>
    'gitGraph/invalid-checkout-target': Record<string, never>
    'gitGraph/checkout-conflict': Record<string, never>
    'gitGraph/worktree-occupied': Record<string, never>
    'gitGraph/checkout-busy': Record<string, never>
    'gitGraph/checkout-failed': Record<string, never>
    'gitGraph/invalid-tracking-target': Record<string, never>
    'gitGraph/tracking-remote-moved': Record<string, never>
    'gitGraph/tracking-local-exists': Record<string, never>
    'gitGraph/tracking-upstream-failed': Record<string, never>
    'gitGraph/tracking-failed': Record<string, never>
    'gitGraph/invalid-create-branch-target': Record<string, never>
    'gitGraph/create-branch-exists': Record<string, never>
    'gitGraph/create-branch-failed': Record<string, never>
    'gitGraph/invalid-tag-target': Record<string, never>
    'gitGraph/tag-exists': Record<string, never>
    'gitGraph/tag-moved': Record<string, never>
    'gitGraph/tag-failed': Record<string, never>
    'gitGraph/invalid-push-target': Record<string, never>
    'gitGraph/push-tag-missing': Record<string, never>
    'gitGraph/push-tag-moved': Record<string, never>
    'gitGraph/invalid-push-remote': Record<string, never>
    'gitGraph/remote-operation-failed': Record<string, never>
    'gitGraph/delete-tag-failed': Record<string, never>
    'gitGraph/push-tag-failed': Record<string, never>
    'gitGraph/invalid-rename-target': Record<string, never>
    'gitGraph/branch-missing': Record<string, never>
    'gitGraph/branch-moved': Record<string, never>
    'gitGraph/rename-branch-exists': Record<string, never>
    'gitGraph/rename-branch-failed': Record<string, never>
  }
}

/** Resolve the current session working directory for on-demand reads. */
function workspaceOf(agent: Agent): string {
  return agent.session.header.cwd || process.cwd()
}

/** The write path never substitutes the Host process directory for a session. */
function checkoutWorkspaceOf(agent: Agent): string {
  const cwd = agent.session.header.cwd
  if (typeof cwd !== 'string' || cwd.trim().length === 0) {
    throw new RemoteError('gitGraph/workspace-unavailable', '当前会话没有工作目录，无法检出分支', {})
  }
  return cwd
}

interface ActiveWrite {
  readonly root: string
  readonly key: string | null
  readonly controller: AbortController
  readonly work: Promise<unknown>
  waiters: number
}

const CHECKOUT_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-checkout-target',
  'worktree-occupied': 'gitGraph/worktree-occupied',
  'conflict': 'gitGraph/checkout-conflict',
  'failed': 'gitGraph/checkout-failed',
} as const

const TRACKING_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-tracking-target',
  'remote-moved': 'gitGraph/tracking-remote-moved',
  'local-exists': 'gitGraph/tracking-local-exists',
  'worktree-occupied': 'gitGraph/worktree-occupied',
  'conflict': 'gitGraph/checkout-conflict',
  'upstream-failed': 'gitGraph/tracking-upstream-failed',
  'failed': 'gitGraph/tracking-failed',
} as const

const CREATE_BRANCH_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-create-branch-target',
  'missing-commit': 'gitGraph/missing-object',
  'branch-exists': 'gitGraph/create-branch-exists',
  'worktree-occupied': 'gitGraph/worktree-occupied',
  'conflict': 'gitGraph/checkout-conflict',
  'failed': 'gitGraph/create-branch-failed',
} as const

const ADD_TAG_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-tag-target',
  'missing-commit': 'gitGraph/missing-object',
  'tag-exists': 'gitGraph/tag-exists',
  'tag-moved': 'gitGraph/tag-moved',
  'failed': 'gitGraph/tag-failed',
} as const

const PUSH_TAG_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-push-target',
  'tag-missing': 'gitGraph/push-tag-missing',
  'tag-moved': 'gitGraph/push-tag-moved',
  'invalid-remote': 'gitGraph/invalid-push-remote',
  'failed': 'gitGraph/push-tag-failed',
} as const

const RENAME_BRANCH_ERROR_CODES = {
  'not-repository': 'gitGraph/not-repository',
  'invalid-target': 'gitGraph/invalid-rename-target',
  'branch-missing': 'gitGraph/branch-missing',
  'branch-moved': 'gitGraph/branch-moved',
  'branch-exists': 'gitGraph/rename-branch-exists',
  'worktree-occupied': 'gitGraph/worktree-occupied',
  'failed': 'gitGraph/rename-branch-failed',
} as const

/** Host service for the session-bound graph reads and explicit local checkout. */
export class GitGraphRemoteService extends TypertRemoteService {
  private readonly hostContext: Context
  private readonly watches = new RepositoryWatches()
  private readonly avatarStore = new AvatarStore()
  private readonly log: ReturnType<Context['logger']>
  /** The common Git directory owns shared refs. A join also requires the same worktree. */
  private readonly writes = new Map<string, ActiveWrite>()
  private activeArchives = 0

  constructor(ctx: Context) {
    super(ctx, 'gitGraph')
    this.hostContext = ctx
    ctx.effect(() => () => this.watches.dispose(), 'git-graph repository watchers')
    this.log = ctx.logger('git-graph')
  }

  private target(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): string | Promise<string> {
    return resolveRepository(this.hostContext, workspaceOf(agent), request.repository, signal, additionalDirectories(this.hostContext, agent.session))
  }

  /** Map one add refusal without exposing filesystem internals to the Client. */
  private addFailure(error: unknown): never {
    if (error instanceof GitRepositoryAddError) {
      const code = error.category === 'invalid' ? 'gitGraph/invalid-repository-path'
        : error.category === 'outside-workspace' ? 'gitGraph/repository-outside-workspace'
          : error.category === 'not-worktree-root' ? 'gitGraph/repository-not-root'
            : error.category === 'permission' ? 'gitGraph/repository-permission'
              : error.category === 'not-repository' ? 'gitGraph/not-repository'
                : 'gitGraph/repository-unavailable'
      throw new RemoteError(code, error.message, {}, { cause: error })
    }
    if (error instanceof GitGraphError) {
      throw new RemoteError('gitGraph/repository-unavailable', error.message, {}, { cause: error })
    }
    throw error
  }

  private async git<T>(signal: AbortSignal, read: (operation: AbortSignal) => Promise<T>): Promise<T> {
    const timeout = AbortSignal.timeout(30_000)
    try {
      return await read(AbortSignal.any([signal, timeout]))
    } catch (error) {
      signal.throwIfAborted()
      if (timeout.aborted) throw new RemoteError('gitGraph/timeout', 'Git 读取超时，请重试', {}, { cause: error })
      if (error instanceof GitObjectMissingError) throw new RemoteError('gitGraph/missing-object', error.message, {}, { cause: error })
      if (error instanceof GitOutputLimitError) throw new RemoteError('gitGraph/output-limit', error.message, {}, { cause: error })
      if (error instanceof GitSubmoduleUnavailableError) throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
      throw error
    }
  }

  async repositories(agent: Agent, request: GitGraphRepositoriesRequest, signal: AbortSignal): Promise<GitGraphRepositories> {
    return this.git(signal, operation => loadRepositories(this.hostContext, workspaceOf(agent), request, operation, additionalDirectories(this.hostContext, agent.session)))
  }

  /** Validate one explicit workspace repository without registering Host state. */
  async addRepository(agent: Agent, request: GitGraphAddRepositoryRequest, signal: AbortSignal): Promise<GitGraphAddRepositoryResult> {
    try {
      return {
        repository: await this.git(signal, operation =>
          addRepository(this.hostContext, workspaceOf(agent), request.path, operation)),
      }
    } catch (error: unknown) {
      this.addFailure(error)
    }
  }

  async read(agent: Agent, request: GitGraphRepositoryRequest<GitGraphQuery>, signal: AbortSignal): Promise<GitGraphSnapshot> {
    return this.git(signal, async operation => loadGitGraph(this.hostContext, { ...request.input, path: await this.target(agent, request, operation) }, { signal: operation }))
  }

  async avatars(agent: Agent, request: GitGraphRepositoryRequest<GitGraphAvatarRequest>, signal: AbortSignal): Promise<GitGraphAvatarResult> {
    const { authors, remote } = await this.git(signal, async operation => loadAvatarAuthors(this.hostContext, await this.target(agent, request, operation), request.input.hashes, operation))
    return { avatars: await this.avatarStore.read(authors, remote, request.input.source, signal) }
  }

  async readCommit(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCommitRequest>, signal: AbortSignal): Promise<GitGraphCommitDetails> {
    return this.git(signal, async operation => loadCommitDetails(this.hostContext, await this.target(agent, request, operation),
      request.input.hash, operation, request.input.relationsOnly === true))
  }

  async readFile(agent: Agent, request: GitGraphRepositoryRequest<GitGraphFileRequest>, signal: AbortSignal): Promise<GitGraphFileContent> {
    return this.git(signal, async operation => loadFile(this.hostContext, await this.target(agent, request, operation), request.input, operation))
  }

  async readFileDiff(agent: Agent, request: GitGraphRepositoryRequest<GitGraphFileDiffRequest>, signal: AbortSignal): Promise<GitGraphFileDiff> {
    return this.git(signal, async operation => loadFileDiff(this.hostContext, await this.target(agent, request, operation), request.input, operation))
  }

  async watchRepository(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<number> {
    const key = JSON.stringify([workspaceOf(agent), request.repository])
    return this.watches.revision(key, () => this.git(signal, async operation => {
      const root = await resolveCheckoutRoot(this.hostContext, await this.target(agent, request, operation), operation)
      return { root, common: await resolveGitCommonDirectory(this.hostContext, root, operation) }
    }))
  }

  async readWorkingTree(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<GitGraphWorkingTreeChanges> {
    return this.git(signal, async operation => loadWorkingTreeChanges(this.hostContext, await this.target(agent, request, operation), operation))
  }

  async readWorkingTreeFile(agent: Agent, request: GitGraphRepositoryRequest<GitGraphWorkingTreeFileRequest>, signal: AbortSignal): Promise<GitGraphFileDiff> {
    return this.git(signal, async operation => loadWorkingTreeFile(this.hostContext, await this.target(agent, request, operation), request.input, operation))
  }

  async compare(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCompareRequest>, signal: AbortSignal): Promise<GitGraphCompareResult> {
    return this.git(signal, async operation => loadCompare(this.hostContext, await this.target(agent, request, operation), request.input, operation))
  }

  async metadata(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<GitGraphMetadata> {
    return this.git(signal, async operation => loadMetadata(this.hostContext, await this.target(agent, request, operation), operation))
  }

  private async write<T>(root: string, key: string | null, caller: AbortSignal, duration: number,
    execute: (operation: AbortSignal) => Promise<T>): Promise<T> {
    const directory = await resolveGitCommonDirectory(this.hostContext, root, caller)
    caller.throwIfAborted()
    let active = this.writes.get(directory)
    if (active !== undefined) {
      if (key === null || active.key !== key || active.root !== root || active.controller.signal.aborted) {
        throw new RemoteError('gitGraph/checkout-busy', '该仓库已有另一个写入操作正在进行，请稍后重试', {})
      }
    } else {
      const controller = new AbortController()
      const operation = AbortSignal.any([controller.signal, AbortSignal.timeout(duration)])
      const entry: ActiveWrite = {
        root, key, controller, waiters: 0,
        work: Promise.resolve().then(() => execute(operation)).finally(() => {
          if (this.writes.get(directory) === entry) this.writes.delete(directory)
        }),
      }
      this.writes.set(directory, entry)
      active = entry
    }
    active.waiters += 1
    let cancel!: () => void
    const cancelled = new Promise<never>((_, reject) => {
      cancel = () => reject(caller.reason)
      caller.addEventListener('abort', cancel, { once: true })
      if (caller.aborted) cancel()
    })
    try {
      return await Promise.race([active.work as Promise<T>, cancelled])
    } finally {
      caller.removeEventListener('abort', cancel)
      active.waiters -= 1
      if (active.waiters === 0 && this.writes.get(directory) === active) active.controller.abort()
    }
  }

  /** Map one write failure without parsing raw paths, stderr or environment. */
  private checkoutFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('checkout cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('checkout rejected: timeout')
      throw new RemoteError('gitGraph/timeout', 'Git 检出超时，最终状态未知，请刷新确认', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('checkout rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('checkout rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('checkout rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    this.log.warn('checkout rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/checkout-failed', message, {}, { cause: error })
  }

  /** Map a tracking rejection; partial success stays explicit in its message. */
  private trackingCheckoutFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('tracking checkout cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('tracking checkout rejected: timeout')
      throw new RemoteError('gitGraph/timeout', 'Git 跟踪分支检出超时，最终状态未知，请刷新确认', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('tracking checkout rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitTrackingCheckoutError) {
      this.log.warn('tracking checkout rejected: %s', error.category)
      throw new RemoteError(TRACKING_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('tracking checkout rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('tracking checkout rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    this.log.warn('tracking checkout rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/tracking-failed', message, {}, { cause: error })
  }

  /** Map a create-branch refusal without parsing stderr or exposing paths. */
  private createBranchFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('create branch cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('create branch rejected: timeout')
      throw new RemoteError('gitGraph/timeout', '创建分支超时，最终状态未知，请刷新确认', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('create branch rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitCreateBranchError) {
      this.log.warn('create branch rejected: %s', error.category)
      throw new RemoteError(CREATE_BRANCH_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('create branch rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('create branch rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    this.log.warn('create branch rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/create-branch-failed', message, {}, { cause: error })
  }

  /** Map a tag refusal without parsing stderr or exposing paths. */
  private addTagFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('add tag cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('add tag rejected: timeout')
      throw new RemoteError('gitGraph/timeout', '创建 Tag 超时，最终状态未知，请刷新确认', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('add tag rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitAddTagError) {
      this.log.warn('add tag rejected: %s', error.category)
      throw new RemoteError(ADD_TAG_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('add tag rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('add tag rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    this.log.warn('add tag rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/tag-failed', message, {}, { cause: error })
  }

  /** Map a push-tag refusal without logging remote URLs or credential text. */
  private pushTagFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('push tag cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('push tag rejected: timeout')
      throw new RemoteError('gitGraph/timeout', '推送 Tag 超时，远端最终状态未知，请刷新或重试', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('push tag rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitPushTagError) {
      this.log.warn('push tag rejected: %s', error.category)
      throw new RemoteError(PUSH_TAG_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitAddTagError) {
      this.log.warn('push tag rejected: tag-%s', error.category)
      throw new RemoteError(ADD_TAG_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('push tag rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('push tag rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    this.log.warn('push tag rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/push-tag-failed', message, {}, { cause: error })
  }
  /** Map a branch-rename refusal while keeping the actual Git result visible. */
  private renameBranchFailure(error: unknown, signal: AbortSignal, timeout: AbortSignal): never {
    if (signal.aborted) {
      this.log.info('rename branch cancelled')
      signal.throwIfAborted()
      throw signal.reason
    }
    if (timeout.aborted) {
      this.log.warn('rename branch rejected: timeout')
      throw new RemoteError('gitGraph/timeout', '重命名分支超时，最终状态未知，请刷新确认', {}, { cause: error })
    }
    if (error instanceof RemoteError) {
      this.log.warn('rename branch rejected: %s', error.code)
      throw error
    }
    if (error instanceof GitRenameBranchError) {
      this.log.warn('rename branch rejected: %s', error.category)
      throw new RemoteError(RENAME_BRANCH_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    if (error instanceof GitSubmoduleUnavailableError) {
      this.log.warn('rename branch rejected: submodule-unavailable')
      throw new RemoteError('gitGraph/submodule-unavailable', error.message, {}, { cause: error })
    }
    if (error instanceof GitCheckoutError) {
      this.log.warn('rename branch rejected: %s', error.category)
      throw new RemoteError(CHECKOUT_ERROR_CODES[error.category], error.message, {}, { cause: error })
    }
    this.log.warn('rename branch rejected: failed')
    const message = error instanceof Error ? error.message : String(error)
    throw new RemoteError('gitGraph/rename-branch-failed', message, {}, { cause: error })
  }

  /**
   * Check out one exact local branch. Root resolution is repeated per request
   * so the guard and the Git command refer to the same real worktree.
   */
  async checkout(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCheckoutRequest>, signal: AbortSignal): Promise<GitGraphCheckoutResult> {
    return this.performCheckout(agent, request.repository, 'local:' + request.input.ref, signal,
      (root, operation) => checkoutLocalBranch(this.hostContext, root, request.input, operation))
  }

  async checkoutCommit(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCommitTarget>, signal: AbortSignal): Promise<GitGraphCommitTarget> {
    return this.performCheckout(agent, request.repository, 'commit:' + request.input.hash, signal,
      (root, operation) => detachAtCommit(this.hostContext, root, request.input, operation))
  }

  private async performCheckout<T extends GitGraphCheckoutResult | GitGraphCommitTarget>(agent: Agent,
    repository: GitGraphRepositoryRequest<unknown>['repository'], key: string, signal: AbortSignal,
    perform: (root: string, operation: AbortSignal) => Promise<T>): Promise<T> {
    const timeout = AbortSignal.timeout(30_000)
    const operation = AbortSignal.any([signal, timeout])
    this.log.info('checkout requested: %s', key)
    try {
      const root = await this.operationRoot(agent, repository, operation)
      return await this.write(root, key, operation, 30_000, async writing => {
        const result = await perform(root, writing)
        this.log.info('checkout completed: %s', key)
        return result
      })
    } catch (error) {
      this.checkoutFailure(error, signal, timeout)
    }
  }

  /**
   * Create or select a local branch from one confirmed remote-tracking ref.
   * Resolution, session scope, submodule boundary and the per-worktree write
   * guard are shared with local checkout; the request is repeated only after
   * the user confirms in the dialog.
   */
  async trackingCheckout(agent: Agent, request: GitGraphRepositoryRequest<GitGraphTrackingCheckoutRequest>, signal: AbortSignal): Promise<GitGraphTrackingCheckoutResult> {
    const timeout = AbortSignal.timeout(30_000)
    const operation = AbortSignal.any([signal, timeout])
    const input = request.input
    this.log.info('tracking checkout requested: %s -> %s (%s)', input.ref, input.localBranch, input.mode)
    try {
      const root = await this.operationRoot(agent, request.repository, operation)
      const key = `tracking:${input.ref}:${input.mode}:${input.localBranch}:${input.expectedHash}`
      return await this.write(root, key, operation, 30_000, async writing => {
        const result = await checkoutRemoteTrackingBranch(this.hostContext, root, input, writing)
        this.log.info('tracking checkout result: %s -> %s (%s, upstream=%s)',
          result.ref, result.branch, result.created ? 'created' : result.alreadyCurrent ? 'already-current' : 'selected',
          result.upstream ?? 'none')
        return result
      })
    } catch (error: unknown) {
      this.trackingCheckoutFailure(error, signal, timeout)
    }
  }

  /**
   * Create one local branch at a confirmed commit. The session repository is
   * resolved again for this write, and the same per-worktree guard used by
   * local and tracking checkout prevents create from racing either of them.
   */
  async createBranch(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCreateBranchRequest>, signal: AbortSignal): Promise<GitGraphCreateBranchResult> {
    const timeout = AbortSignal.timeout(30_000)
    const operation = AbortSignal.any([signal, timeout])
    const input = request.input
    this.log.info('create branch requested: %s at %s (checkout=%s)',
      input.branchName, input.commitHash.slice(0, 12), input.checkout)
    try {
      const root = await this.operationRoot(agent, request.repository, operation)
      const key = `create:${input.branchName}:${input.commitHash}:${input.checkout}`
      return await this.write(root, key, operation, 30_000, async writing => {
        const result = await createBranchAtCommit(this.hostContext, root, input, writing)
        this.log.info('create branch result: %s at %s (checkedOut=%s)',
          result.ref, result.commitHash, result.checkedOut)
        return result
      })
    } catch (error: unknown) {
      this.createBranchFailure(error, signal, timeout)
    }
  }

  /**
   * Create one local tag at a confirmed commit. Resolution, session scope,
   * submodule boundary and the per-worktree write guard are shared with the
   * branch writes, so a tag cannot race a checkout in the same worktree.
   */
  async addTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphAddTagRequest>, signal: AbortSignal): Promise<GitGraphAddTagResult> {
    const timeout = AbortSignal.timeout(30_000)
    const operation = AbortSignal.any([signal, timeout])
    const input = request.input
    this.log.info('add tag requested: %s at %s (annotated=%s)',
      input.tagName, input.commitHash.slice(0, 12), input.annotated)
    try {
      const root = await this.operationRoot(agent, request.repository, operation)
      // Joining a write also shares its result, so both overwrite confirmations must match.
      const force = input.force === true
      const key = JSON.stringify(['tag', input.tagName, input.commitHash, input.annotated, input.message ?? '',
        force, force ? input.expectedObjectHash?.toLowerCase() : null])
      return await this.write(root, key, operation, 30_000, async writing => {
        const result = await addTagAtCommit(this.hostContext, root, input, writing)
        this.log.info('add tag result: %s at %s (annotated=%s)', result.ref, result.targetHash, result.annotated)
        return result
      })
    } catch (error: unknown) {
      this.addTagFailure(error, signal, timeout)
    }
  }

  /** Resolve the chosen worktree again before each operation, including nested repositories. */
  private async operationRoot(agent: Agent, repository: GitGraphRepositoryRequest<unknown>['repository'], signal: AbortSignal) {
    const target = await resolveRepository(this.hostContext, checkoutWorkspaceOf(agent), repository, signal, additionalDirectories(this.hostContext, agent.session))
    const root = await resolveCheckoutRoot(this.hostContext, target, signal)
    if (repository !== null && root !== target) throw new GitSubmoduleUnavailableError('所选仓库已不可用，请刷新')
    return root
  }

  async workspace(agent: Agent, request: GitGraphRepositoryRequest<WorkspaceRequest>, signal: AbortSignal): Promise<WorkspaceResult> {
    const operation = AbortSignal.any([signal, AbortSignal.timeout(120_000)])
    const root = await this.operationRoot(agent, request.repository, operation)
    const run = (s:AbortSignal) => runWorkspace(this.hostContext, root, request.input, s)
    try {
      return await (['stage','commit','delete','restore','undo'].includes(request.input.action)
        ? this.write(root,null,operation,120_000,run) : run(operation))
    } catch (error) {
      throw new RemoteError('gitGraph/remote-operation-failed', sanitizePushReason(error), {})
    }
  }

  async remoteOperation(agent: Agent, request: GitGraphRepositoryRequest<GitGraphRemoteAction>, signal: AbortSignal): Promise<GitGraphRemoteSettings> {
    const operation = AbortSignal.any([signal, AbortSignal.timeout(120_000)])
    const root = await this.operationRoot(agent, request.repository, operation)
    const { input } = request
    if (input.action === 'list') return runRemoteOperation(this.hostContext, root, input, operation)
    return this.write(root, null, operation, 120_000, async writing => {
      this.log.info('remote operation requested: %s', input.action)
      try {
        return await runRemoteOperation(this.hostContext, root, input, writing)
      } catch (error) {
        throw new RemoteError('gitGraph/remote-operation-failed', sanitizePushReason(error), {})
      }
    })
  }

  async deleteTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphDeleteTagRequest>, signal: AbortSignal): Promise<GitGraphDeleteTagResult> {
    const operation = AbortSignal.any([signal, AbortSignal.timeout(60_000)])
    const root = await this.operationRoot(agent, request.repository, operation)
    return this.write(root, null, operation, 60_000, async writing => {
      this.log.info('delete tag requested: %s', request.input.ref)
      try {
        return await deleteTag(this.hostContext, root, request.input, writing)
      } catch (error) {
        throw new RemoteError('gitGraph/delete-tag-failed', sanitizePushReason(error), {})
      }
    })
  }

  async archiveTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphArchiveTagRequest>, signal: AbortSignal): Promise<GitGraphArchiveTagResult> {
    const operation = AbortSignal.any([signal, AbortSignal.timeout(60_000)])
    const root = await this.operationRoot(agent, request.repository, operation)
    if (this.activeArchives >= 2) throw new RemoteError('gitGraph/output-limit', '已有两个 Tag 归档正在生成，请稍后重试', {})
    this.activeArchives += 1
    try {
      return await archiveTag(this.hostContext, root, request.input, operation)
    } catch (error) {
      if (error instanceof GitOutputLimitError) throw new RemoteError('gitGraph/output-limit', error.message, {}, { cause: error })
      throw error
    } finally {
      this.activeArchives -= 1
    }
  }

  async pushTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphPushTagRequest>, signal: AbortSignal): Promise<GitGraphPushTagResult> {
    const timeout = AbortSignal.timeout(60_000)
    const operation = AbortSignal.any([signal, timeout])
    const input = request.input
    this.log.info('push tag requested: %s to %d remote(s)', input.ref, input.remotes.length)
    try {
      const root = await this.operationRoot(agent, request.repository, operation)
      const key = `push-tag:${input.ref}:${input.objectHash}:${input.remotes.join('\u0000')}`
      return await this.write(root, key, operation, 60_000, async writing => {
        const result = await pushTagRef(this.hostContext, root, input, writing)
        this.log.info('push tag result: %s (%s)', result.ref,
          result.remotes.map(remote => `${remote.remote}:${remote.ok ? 'ok' : 'failed'}`).join(','))
        return result
      })
    } catch (error: unknown) {
      this.pushTagFailure(error, signal, timeout)
    }
  }

  /**
   * Rename one confirmed local branch through Git's own non-force rename.
   * The same per-worktree guard serializes it with branch checkout and create.
   */
  async renameBranch(agent: Agent, request: GitGraphRepositoryRequest<GitGraphRenameBranchRequest>, signal: AbortSignal): Promise<GitGraphRenameBranchResult> {
    const timeout = AbortSignal.timeout(30_000)
    const operation = AbortSignal.any([signal, timeout])
    const input = request.input
    this.log.info('rename branch requested: %s -> %s at %s',
      input.ref, input.newBranchName, input.expectedHash.slice(0, 12))
    try {
      const root = await this.operationRoot(agent, request.repository, operation)
      const key = `rename:${input.ref}:${input.expectedHash}:${input.newBranchName}`
      return await this.write(root, key, operation, 30_000, async writing => {
        const result = await renameLocalBranch(this.hostContext, root, input, writing)
        this.log.info('rename branch result: %s -> %s (%s, upstream=%s)',
          result.oldRef, result.ref, result.wasCurrent ? 'current' : 'other', result.upstream ?? 'none')
        return result
      })
    } catch (error: unknown) {
      this.renameBranchFailure(error, signal, timeout)
    }
  }
}
