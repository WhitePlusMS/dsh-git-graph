import type { WorkspaceRequest, WorkspaceResult } from './workspace-contract.js';
import type { GitGraphRemoteAction, GitGraphRemoteSettings } from './domain.js';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import type { GitGraphAddTagRequest, GitGraphAddTagResult, GitGraphAvatarRequest, GitGraphAvatarResult, GitGraphCommitTarget, GitGraphCheckoutRequest, GitGraphCheckoutResult, GitGraphCommitDetails, GitGraphCommitRequest, GitGraphCompareRequest, GitGraphCompareResult, GitGraphCreateBranchRequest, GitGraphCreateBranchResult, GitGraphFileContent, GitGraphFileDiff, GitGraphFileDiffRequest, GitGraphFileRequest, GitGraphQuery, GitGraphMetadata, GitGraphDeleteTagRequest, GitGraphArchiveTagRequest, GitGraphPushTagRequest, GitGraphDeleteTagResult, GitGraphArchiveTagResult, GitGraphPushTagResult, GitGraphSnapshot, GitGraphWorkingTreeChanges, GitGraphWorkingTreeFileRequest, GitGraphAddRepositoryRequest, GitGraphAddRepositoryResult, GitGraphRepositories, GitGraphRepositoriesRequest, GitGraphRenameBranchRequest, GitGraphRenameBranchResult, GitGraphRepositoryRequest, GitGraphRepositoryScope, GitGraphTrackingCheckoutRequest, GitGraphTrackingCheckoutResult } from './domain.js';
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface RemoteErrorDetailsMap {
        'gitGraph/missing-object': Record<string, never>;
        'gitGraph/output-limit': Record<string, never>;
        'gitGraph/submodule-unavailable': Record<string, never>;
        'gitGraph/invalid-repository-path': Record<string, never>;
        'gitGraph/repository-outside-workspace': Record<string, never>;
        'gitGraph/repository-not-root': Record<string, never>;
        'gitGraph/repository-permission': Record<string, never>;
        'gitGraph/repository-unavailable': Record<string, never>;
        'gitGraph/timeout': Record<string, never>;
        'gitGraph/workspace-unavailable': Record<string, never>;
        'gitGraph/not-repository': Record<string, never>;
        'gitGraph/invalid-checkout-target': Record<string, never>;
        'gitGraph/checkout-conflict': Record<string, never>;
        'gitGraph/worktree-occupied': Record<string, never>;
        'gitGraph/checkout-busy': Record<string, never>;
        'gitGraph/checkout-failed': Record<string, never>;
        'gitGraph/invalid-tracking-target': Record<string, never>;
        'gitGraph/tracking-remote-moved': Record<string, never>;
        'gitGraph/tracking-local-exists': Record<string, never>;
        'gitGraph/tracking-upstream-failed': Record<string, never>;
        'gitGraph/tracking-failed': Record<string, never>;
        'gitGraph/invalid-create-branch-target': Record<string, never>;
        'gitGraph/create-branch-exists': Record<string, never>;
        'gitGraph/create-branch-failed': Record<string, never>;
        'gitGraph/invalid-tag-target': Record<string, never>;
        'gitGraph/tag-exists': Record<string, never>;
        'gitGraph/tag-moved': Record<string, never>;
        'gitGraph/tag-failed': Record<string, never>;
        'gitGraph/invalid-push-target': Record<string, never>;
        'gitGraph/push-tag-missing': Record<string, never>;
        'gitGraph/push-tag-moved': Record<string, never>;
        'gitGraph/invalid-push-remote': Record<string, never>;
        'gitGraph/remote-operation-failed': Record<string, never>;
        'gitGraph/delete-tag-failed': Record<string, never>;
        'gitGraph/push-tag-failed': Record<string, never>;
        'gitGraph/invalid-rename-target': Record<string, never>;
        'gitGraph/branch-missing': Record<string, never>;
        'gitGraph/branch-moved': Record<string, never>;
        'gitGraph/rename-branch-exists': Record<string, never>;
        'gitGraph/rename-branch-failed': Record<string, never>;
    }
}
/** Host service for the session-bound graph reads and explicit local checkout. */
export declare class GitGraphRemoteService extends TypertRemoteService {
    private readonly hostContext;
    private readonly watches;
    private readonly avatarStore;
    private readonly log;
    /** The common Git directory owns shared refs. A join also requires the same worktree. */
    private readonly writes;
    private activeArchives;
    constructor(ctx: Context);
    private target;
    /** Map one add refusal without exposing filesystem internals to the Client. */
    private addFailure;
    private git;
    repositories(agent: Agent, request: GitGraphRepositoriesRequest, signal: AbortSignal): Promise<GitGraphRepositories>;
    /** Validate one explicit workspace repository without registering Host state. */
    addRepository(agent: Agent, request: GitGraphAddRepositoryRequest, signal: AbortSignal): Promise<GitGraphAddRepositoryResult>;
    read(agent: Agent, request: GitGraphRepositoryRequest<GitGraphQuery>, signal: AbortSignal): Promise<GitGraphSnapshot>;
    avatars(agent: Agent, request: GitGraphRepositoryRequest<GitGraphAvatarRequest>, signal: AbortSignal): Promise<GitGraphAvatarResult>;
    readCommit(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCommitRequest>, signal: AbortSignal): Promise<GitGraphCommitDetails>;
    readFile(agent: Agent, request: GitGraphRepositoryRequest<GitGraphFileRequest>, signal: AbortSignal): Promise<GitGraphFileContent>;
    readFileDiff(agent: Agent, request: GitGraphRepositoryRequest<GitGraphFileDiffRequest>, signal: AbortSignal): Promise<GitGraphFileDiff>;
    watchRepository(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<number>;
    readWorkingTree(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<GitGraphWorkingTreeChanges>;
    readWorkingTreeFile(agent: Agent, request: GitGraphRepositoryRequest<GitGraphWorkingTreeFileRequest>, signal: AbortSignal): Promise<GitGraphFileDiff>;
    compare(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCompareRequest>, signal: AbortSignal): Promise<GitGraphCompareResult>;
    metadata(agent: Agent, request: GitGraphRepositoryScope, signal: AbortSignal): Promise<GitGraphMetadata>;
    private write;
    /** Map one write failure without parsing raw paths, stderr or environment. */
    private checkoutFailure;
    /** Map a tracking rejection; partial success stays explicit in its message. */
    private trackingCheckoutFailure;
    /** Map a create-branch refusal without parsing stderr or exposing paths. */
    private createBranchFailure;
    /** Map a tag refusal without parsing stderr or exposing paths. */
    private addTagFailure;
    /** Map a push-tag refusal without logging remote URLs or credential text. */
    private pushTagFailure;
    /** Map a branch-rename refusal while keeping the actual Git result visible. */
    private renameBranchFailure;
    /**
     * Check out one exact local branch. Root resolution is repeated per request
     * so the guard and the Git command refer to the same real worktree.
     */
    checkout(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCheckoutRequest>, signal: AbortSignal): Promise<GitGraphCheckoutResult>;
    checkoutCommit(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCommitTarget>, signal: AbortSignal): Promise<GitGraphCommitTarget>;
    private performCheckout;
    /**
     * Create or select a local branch from one confirmed remote-tracking ref.
     * Resolution, session scope, submodule boundary and the per-worktree write
     * guard are shared with local checkout; the request is repeated only after
     * the user confirms in the dialog.
     */
    trackingCheckout(agent: Agent, request: GitGraphRepositoryRequest<GitGraphTrackingCheckoutRequest>, signal: AbortSignal): Promise<GitGraphTrackingCheckoutResult>;
    /**
     * Create one local branch at a confirmed commit. The session repository is
     * resolved again for this write, and the same per-worktree guard used by
     * local and tracking checkout prevents create from racing either of them.
     */
    createBranch(agent: Agent, request: GitGraphRepositoryRequest<GitGraphCreateBranchRequest>, signal: AbortSignal): Promise<GitGraphCreateBranchResult>;
    /**
     * Create one local tag at a confirmed commit. Resolution, session scope,
     * submodule boundary and the per-worktree write guard are shared with the
     * branch writes, so a tag cannot race a checkout in the same worktree.
     */
    addTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphAddTagRequest>, signal: AbortSignal): Promise<GitGraphAddTagResult>;
    /** Resolve the chosen worktree again before each operation, including nested repositories. */
    private operationRoot;
    workspace(agent: Agent, request: GitGraphRepositoryRequest<WorkspaceRequest>, signal: AbortSignal): Promise<WorkspaceResult>;
    remoteOperation(agent: Agent, request: GitGraphRepositoryRequest<GitGraphRemoteAction>, signal: AbortSignal): Promise<GitGraphRemoteSettings>;
    deleteTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphDeleteTagRequest>, signal: AbortSignal): Promise<GitGraphDeleteTagResult>;
    archiveTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphArchiveTagRequest>, signal: AbortSignal): Promise<GitGraphArchiveTagResult>;
    pushTag(agent: Agent, request: GitGraphRepositoryRequest<GitGraphPushTagRequest>, signal: AbortSignal): Promise<GitGraphPushTagResult>;
    /**
     * Rename one confirmed local branch through Git's own non-force rename.
     * The same per-worktree guard serializes it with branch checkout and create.
     */
    renameBranch(agent: Agent, request: GitGraphRepositoryRequest<GitGraphRenameBranchRequest>, signal: AbortSignal): Promise<GitGraphRenameBranchResult>;
}
