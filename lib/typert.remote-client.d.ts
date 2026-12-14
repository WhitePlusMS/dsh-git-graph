import type { WorkspaceRequest, WorkspaceResult } from './workspace-contract.js';
import type { GitGraphRemoteAction, GitGraphRemoteSettings } from './domain.js';
import type { SessionId } from '@deepseek-ai/dsh-session/types';
import type { RemoteResult, TypertRemoteContribution } from '@deepseek-ai/dsh-typert-protocol';
import type { GitGraphAddTagRequest, GitGraphAddTagResult, GitGraphAvatarRequest, GitGraphAvatarResult, GitGraphCommitTarget, GitGraphCheckoutRequest, GitGraphCheckoutResult, GitGraphCompareRequest, GitGraphCompareResult, GitGraphCommitDetails, GitGraphCommitRequest, GitGraphCreateBranchRequest, GitGraphCreateBranchResult, GitGraphFileContent, GitGraphFileDiff, GitGraphFileDiffRequest, GitGraphFileRequest, GitGraphDeleteTagRequest, GitGraphArchiveTagRequest, GitGraphPushTagRequest, GitGraphDeleteTagResult, GitGraphArchiveTagResult, GitGraphPushTagResult, GitGraphQuery, GitGraphMetadata, GitGraphRenameBranchRequest, GitGraphRenameBranchResult, GitGraphSnapshot, GitGraphWorkingTreeChanges, GitGraphWorkingTreeFileRequest, GitGraphAddRepositoryRequest, GitGraphAddRepositoryResult, GitGraphRepositories, GitGraphRepositoriesRequest, GitGraphRepositoryRequest, GitGraphRepositoryScope, GitGraphTrackingCheckoutRequest, GitGraphTrackingCheckoutResult } from './domain.js';
import { gitGraphAddRepositoryInvocation, gitGraphAddTagInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphWorkspaceInvocation, gitGraphCompareInvocation, gitGraphCreateBranchInvocation, gitGraphFileDiffInvocation, gitGraphFileInvocation, gitGraphMetadataInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphReadCommitInvocation, gitGraphRenameBranchInvocation, gitGraphTrackingCheckoutInvocation, gitGraphWorkingTreeFileInvocation, gitGraphWatchInvocation, gitGraphWorkingTreeInvocation } from './typert.shared.js';
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface TypertRemoteNamespace$6769744772617068 {
        repositories: (agentId: SessionId, request: GitGraphRepositoriesRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRepositories>>;
        addRepository: (agentId: SessionId, request: GitGraphAddRepositoryRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddRepositoryResult>>;
        avatars: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphAvatarRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAvatarResult>>;
        read: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphQuery>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphSnapshot>>;
        readCommit: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCommitRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitDetails>>;
        readFile: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileContent>>;
        readFileDiff: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphFileDiffRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        watchRepository: (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<number>>;
        readWorkingTree: (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphWorkingTreeChanges>>;
        readWorkingTreeFile: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphWorkingTreeFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        compare: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCompareRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCompareResult>>;
        metadata: (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphMetadata>>;
        checkout: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCheckoutResult>>;
        checkoutCommit: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCommitTarget>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitTarget>>;
        remoteOperation: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphRemoteAction>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>;
        workspace: (agentId: SessionId, request: GitGraphRepositoryRequest<WorkspaceRequest>, signal?: AbortSignal) => Promise<RemoteResult<WorkspaceResult>>;
        trackingCheckout: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphTrackingCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphTrackingCheckoutResult>>;
        createBranch: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCreateBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCreateBranchResult>>;
        addTag: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphAddTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddTagResult>>;
        deleteTag: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphDeleteTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphDeleteTagResult>>;
        archiveTag: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphArchiveTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphArchiveTagResult>>;
        pushTag: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphPushTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphPushTagResult>>;
        renameBranch: (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphRenameBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRenameBranchResult>>;
    }
    interface TypertRemoteMap {
        'gitGraph/repositories': (agentId: SessionId, request: GitGraphRepositoriesRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRepositories>>;
        'gitGraph/addRepository': (agentId: SessionId, request: GitGraphAddRepositoryRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddRepositoryResult>>;
        'gitGraph/avatars': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphAvatarRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAvatarResult>>;
        'gitGraph/read': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphQuery>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphSnapshot>>;
        'gitGraph/readCommit': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCommitRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitDetails>>;
        'gitGraph/readFile': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileContent>>;
        'gitGraph/readFileDiff': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphFileDiffRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        'gitGraph/watchRepository': (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<number>>;
        'gitGraph/readWorkingTree': (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphWorkingTreeChanges>>;
        'gitGraph/readWorkingTreeFile': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphWorkingTreeFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        'gitGraph/compare': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCompareRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCompareResult>>;
        'gitGraph/metadata': (agentId: SessionId, request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphMetadata>>;
        'gitGraph/checkout': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCheckoutResult>>;
        'gitGraph/checkoutCommit': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCommitTarget>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitTarget>>;
        'gitGraph/remoteOperation': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphRemoteAction>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>;
        'gitGraph/workspace': (agentId: SessionId, request: GitGraphRepositoryRequest<WorkspaceRequest>, signal?: AbortSignal) => Promise<RemoteResult<WorkspaceResult>>;
        'gitGraph/trackingCheckout': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphTrackingCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphTrackingCheckoutResult>>;
        'gitGraph/createBranch': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphCreateBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCreateBranchResult>>;
        'gitGraph/addTag': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphAddTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddTagResult>>;
        'gitGraph/deleteTag': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphDeleteTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphDeleteTagResult>>;
        'gitGraph/archiveTag': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphArchiveTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphArchiveTagResult>>;
        'gitGraph/pushTag': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphPushTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphPushTagResult>>;
        'gitGraph/renameBranch': (agentId: SessionId, request: GitGraphRepositoryRequest<GitGraphRenameBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRenameBranchResult>>;
    }
    interface TypertRemoteNamespaceMap {
        gitGraph: TypertRemoteNamespace$6769744772617068;
    }
    interface TypertRemoteScopeMap {
        'agent:gitGraph/repositories': (request: GitGraphRepositoriesRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRepositories>>;
        'agent:gitGraph/addRepository': (request: GitGraphAddRepositoryRequest, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddRepositoryResult>>;
        'agent:gitGraph/avatars': (request: GitGraphRepositoryRequest<GitGraphAvatarRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAvatarResult>>;
        'agent:gitGraph/read': (request: GitGraphRepositoryRequest<GitGraphQuery>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphSnapshot>>;
        'agent:gitGraph/readCommit': (request: GitGraphRepositoryRequest<GitGraphCommitRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitDetails>>;
        'agent:gitGraph/readFile': (request: GitGraphRepositoryRequest<GitGraphFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileContent>>;
        'agent:gitGraph/readFileDiff': (request: GitGraphRepositoryRequest<GitGraphFileDiffRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        'agent:gitGraph/watchRepository': (request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<number>>;
        'agent:gitGraph/readWorkingTree': (request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphWorkingTreeChanges>>;
        'agent:gitGraph/readWorkingTreeFile': (request: GitGraphRepositoryRequest<GitGraphWorkingTreeFileRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>;
        'agent:gitGraph/compare': (request: GitGraphRepositoryRequest<GitGraphCompareRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCompareResult>>;
        'agent:gitGraph/metadata': (request: GitGraphRepositoryScope, signal?: AbortSignal) => Promise<RemoteResult<GitGraphMetadata>>;
        'agent:gitGraph/checkout': (request: GitGraphRepositoryRequest<GitGraphCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCheckoutResult>>;
        'agent:gitGraph/checkoutCommit': (request: GitGraphRepositoryRequest<GitGraphCommitTarget>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCommitTarget>>;
        'agent:gitGraph/remoteOperation': (request: GitGraphRepositoryRequest<GitGraphRemoteAction>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>;
        'agent:gitGraph/workspace': (request: GitGraphRepositoryRequest<WorkspaceRequest>, signal?: AbortSignal) => Promise<RemoteResult<WorkspaceResult>>;
        'agent:gitGraph/trackingCheckout': (request: GitGraphRepositoryRequest<GitGraphTrackingCheckoutRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphTrackingCheckoutResult>>;
        'agent:gitGraph/createBranch': (request: GitGraphRepositoryRequest<GitGraphCreateBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphCreateBranchResult>>;
        'agent:gitGraph/addTag': (request: GitGraphRepositoryRequest<GitGraphAddTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphAddTagResult>>;
        'agent:gitGraph/deleteTag': (request: GitGraphRepositoryRequest<GitGraphDeleteTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphDeleteTagResult>>;
        'agent:gitGraph/archiveTag': (request: GitGraphRepositoryRequest<GitGraphArchiveTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphArchiveTagResult>>;
        'agent:gitGraph/pushTag': (request: GitGraphRepositoryRequest<GitGraphPushTagRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphPushTagResult>>;
        'agent:gitGraph/renameBranch': (request: GitGraphRepositoryRequest<GitGraphRenameBranchRequest>, signal?: AbortSignal) => Promise<RemoteResult<GitGraphRenameBranchResult>>;
    }
}
/** Client contract selected by the graph view's Cordis fiber. */
export declare const TYPERT_REMOTE: TypertRemoteContribution;
export { gitGraphAddRepositoryInvocation, gitGraphReadCommitInvocation, gitGraphFileInvocation, gitGraphFileDiffInvocation, gitGraphWatchInvocation, gitGraphWorkingTreeInvocation, gitGraphWorkingTreeFileInvocation, gitGraphCompareInvocation, gitGraphMetadataInvocation, gitGraphCheckoutInvocation, gitGraphCheckoutCommitInvocation, gitGraphRemoteOperationInvocation, gitGraphWorkspaceInvocation, gitGraphTrackingCheckoutInvocation, gitGraphCreateBranchInvocation, gitGraphAddTagInvocation, gitGraphDeleteTagInvocation, gitGraphArchiveTagInvocation, gitGraphPushTagInvocation, gitGraphRenameBranchInvocation, };
export default TYPERT_REMOTE;
