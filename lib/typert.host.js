import { z } from 'zod';
import { isRepositoryId, isRepositoryPath, COMMIT_HASH_PATTERN, localBranchNameFromRef, localBranchRefFromName, MAX_ADDED_REPOSITORIES, MAX_AVATAR_BATCH, MAX_BRANCH_FILTER, MAX_COMMITS, MAX_PUSH_TAG_REMOTES, MAX_REPOSITORY_PATH_LENGTH, MAX_REPOSITORY_SCAN_DEPTH, remoteTrackingNameFromRef, tagNameFromRef, tagRefFromName, validGitGraphSnapshot, WORKTREE_HASH } from "./domain.js";
import { gitGraphWorkspaceInvocation, gitGraphRemoteOperationInvocation, createGitGraphInvocation, TYPERT_PACKAGE, validFileText } from "./typert.shared.js";
/** Host-only zod codecs required by dsh-typert-loader for RPC registration. */
const hostRefSchema = z.object({
    kind: z.enum(['head', 'remote', 'tag', 'stash']),
    name: z.string(),
}).strict();
const hostCommitSchema = z.object({
    hash: z.string(),
    parents: z.array(z.string()),
    author: z.string(),
    email: z.string(),
    date: z.string(),
    committerDate: z.string(),
    subject: z.string(),
    body: z.string().optional(),
    refs: z.array(hostRefSchema),
    isHead: z.boolean(),
    headAncestor: z.boolean().optional(),
}).strict();
/** One local or remote-tracking branch tip listed in every snapshot. */
const hostBranchSchema = z.object({
    name: z.string(),
    hash: z.string(),
    kind: z.enum(['local', 'remote']),
    isCurrent: z.boolean(),
    aliases: z.array(z.string()).optional(),
}).strict();
const hostQuerySchema = z.object({
    fileHistory: z.object({ path: z.string().min(1), hash: z.string().regex(COMMIT_HASH_PATTERN) }).strict().optional(),
    maxCommits: z.number().int().min(1).max(MAX_COMMITS).optional(),
    all: z.boolean().optional(),
    firstParent: z.boolean().optional(),
    headAncestry: z.boolean().optional(),
    glob: z.array(z.string()).max(MAX_BRANCH_FILTER).optional(),
    // Exact branch focus: the sidebar sends the selected branch name, so the
    // Host request boundary must accept it instead of rejecting an unknown key.
    branches: z.array(z.string()).max(MAX_BRANCH_FILTER).optional(),
    hiddenRemotes: z.array(z.string()).optional(),
    // Only the explicit context-menu action sends the strict locate intent.
    locate: z.literal(true).optional(),
    search: z.string().optional(),
    reflog: z.boolean().optional(),
    sort: z.enum(['date', 'author-date', 'topological']).optional(),
}).strict();
const hostBranchFocusSchema = z.object({
    ref: z.string(),
    tip: z.string().regex(COMMIT_HASH_PATTERN).nullable(),
    search: z.string(),
    glob: z.array(z.string()).max(MAX_BRANCH_FILTER),
}).strict();
const hostSnapshotSchema = z.object({
    path: z.string(),
    state: z.enum(['not-git', 'empty', 'ready']),
    branch: z.string().nullable(),
    head: z.string().nullable(),
    remotes: z.array(z.string()),
    branches: z.array(hostBranchSchema),
    workingTree: z.object({
        changed: z.boolean(),
        summary: z.string(),
    }).strict(),
    commits: z.array(hostCommitSchema),
    hasMore: z.boolean(),
    searchTruncated: z.boolean(),
    focus: hostBranchFocusSchema.optional(),
}).strict().refine(validGitGraphSnapshot, { message: 'Git graph snapshot contains inconsistent refs or commits' });
const hashSchema = z.string().regex(COMMIT_HASH_PATTERN);
const fileHashSchema = z.union([hashSchema, z.literal(WORKTREE_HASH)]);
const compareTargetSchema = z.union([hashSchema, z.literal(WORKTREE_HASH)]);
const nullableIntSchema = z.number().int().min(0).nullable();
const hostFileChangeSchema = z.object({
    type: z.enum(['A', 'M', 'D', 'R', 'T', 'U']),
    oldPath: z.string(),
    newPath: z.string(),
    additions: nullableIntSchema,
    deletions: nullableIntSchema,
}).strict();
const hostSignatureSchema = z.object({
    status: z.enum(['G', 'U', 'X', 'Y', 'R', 'E', 'B']),
    key: z.string().nullable(),
    signer: z.string().nullable(),
}).strict();
const hostCommitRequestSchema = z.object({ hash: hashSchema, relationsOnly: z.boolean().optional() }).strict();
const hostCommitDetailsSchema = z.object({
    hash: z.string(),
    parents: z.array(z.string()),
    author: z.string(),
    authorEmail: z.string(),
    committer: z.string(),
    committerEmail: z.string(),
    timestamps: z.object({
        authorDate: z.string(),
        committerDate: z.string(),
    }).strict(),
    signature: hostSignatureSchema.nullable(),
    body: z.string(),
    fileChanges: z.array(hostFileChangeSchema),
    inspection: z.lazy(() => hostInspectionSchema).optional(),
}).strict();
const hostFileRequestSchema = z.object({ hash: fileHashSchema, path: z.string() }).strict();
const hostFileDiffRequestSchema = z.object({
    whitespace: z.enum(['amount', 'all', 'eol', 'cr']).optional(),
    contextLines: z.number().int().min(3).max(500).optional(), hash: hashSchema, path: z.string(), baseHash: hashSchema.optional()
}).strict();
const hostFileContentSchema = z.object({
    hash: z.string(),
    path: z.string(),
    kind: z.enum(['text', 'binary']),
    text: z.string().nullable(),
    size: z.number().int().min(0),
    truncated: z.boolean(),
}).strict().refine(validFileText);
const hostDiffLineSchema = z.object({
    type: z.enum(['context', 'added', 'removed']),
    content: z.string(),
    oldLine: z.number().int().min(0).nullable(),
    newLine: z.number().int().min(0).nullable(),
}).strict();
const hostFileDiffSchema = z.object({
    hash: z.string(),
    path: z.string(),
    oldPath: z.string(),
    status: z.enum(['A', 'M', 'D', 'R', 'T', 'U']),
    binary: z.boolean(),
    additions: z.number().int().min(0),
    deletions: z.number().int().min(0),
    hunks: z.array(z.object({ header: z.string(), lines: z.array(hostDiffLineSchema) }).strict()),
}).strict();
const hostWorkingTreeChangesSchema = z.object({
    changes: z.array(hostFileChangeSchema),
}).strict();
const hostWorkingTreeFileRequestSchema = z.object({
    whitespace: z.enum(['amount', 'all', 'eol', 'cr']).optional(),
    contextLines: z.number().int().min(3).max(500).optional(),
    path: z.string(),
    baseHash: hashSchema.optional(),
    oldPath: z.string().optional(),
}).strict();
const hostInspectionSchema = z.object({
    hash: z.string(),
    commit: hostCommitSchema,
    rows: z.array(hostCommitSchema),
    parents: z.array(z.string()),
    children: z.array(z.string()),
    head: z.boolean(),
    branches: z.array(z.string()),
    tags: z.array(z.string()),
    stashes: z.array(z.string()),
    shallow: z.boolean(),
    complete: z.boolean(),
    unreachable: z.boolean(),
}).strict();
const hostCompareRequestSchema = z.object({ baseHash: hashSchema, targetHash: compareTargetSchema }).strict();
const hostCompareResultSchema = z.object({
    baseHash: z.string(),
    targetHash: z.string(),
    changes: z.array(hostFileChangeSchema),
}).strict();
const hostTagDetailsSchema = z.object({
    objectHash: z.string(),
    targetHash: z.string().optional(),
    targetType: z.string().optional(),
    tagger: z.string(),
    taggerEmail: z.string(),
    taggerDate: z.string(),
    message: z.string(),
    signature: hostSignatureSchema.nullable(),
}).strict();
const hostTagSchema = z.object({
    name: z.string(),
    annotated: z.boolean(),
    objectHash: hashSchema,
    targetHash: z.string().optional(),
    targetType: z.string().optional(),
    detail: hostTagDetailsSchema.nullable(),
}).strict();
const hostStashSchema = z.object({
    selector: z.string(),
    hash: z.string(),
    baseHash: z.string(),
    untrackedFilesHash: z.string().nullable(),
    author: z.string(),
    email: z.string(),
    date: z.string(),
    message: z.string(),
}).strict();
const hostTagConfigSchema = z.object({
    dialogAddTagPushToRemote: z.boolean(),
    dialogAddTagType: z.enum(['annotated', 'lightweight']),
    signTags: z.boolean(),
    pushDefault: z.string().min(1).nullable(),
}).strict();
const hostMetadataSchema = z.object({
    tags: z.array(hostTagSchema),
    stashes: z.array(hostStashSchema),
    config: hostTagConfigSchema,
}).strict();
/** The write boundary accepts one exact local ref, never a path or remote ref. */
const hostCommitTargetSchema = z.object({ hash: hashSchema }).strict();
const hostCheckoutRequestSchema = z.object({
    ref: z.string().refine(ref => localBranchNameFromRef(ref) !== null),
}).strict();
const hostCheckoutResultSchema = z.object({
    ref: z.string(),
    branch: z.string(),
    head: z.string().regex(COMMIT_HASH_PATTERN),
    alreadyCurrent: z.boolean(),
}).strict().refine(value => localBranchNameFromRef(value.ref) === value.branch);
/** A tracking request names one exact remote ref and one exact local branch. */
const hostTrackingCheckoutRequestSchema = z.object({
    ref: z.string().refine(ref => remoteTrackingNameFromRef(ref) !== null),
    localBranch: z.string().refine(name => localBranchRefFromName(name) !== null),
    expectedHash: hashSchema,
    mode: z.enum(['create', 'existing']),
}).strict();
const hostTrackingCheckoutResultSchema = z.object({
    ref: z.string().refine(ref => remoteTrackingNameFromRef(ref) !== null),
    remoteHash: z.string().regex(COMMIT_HASH_PATTERN),
    branch: z.string().refine(name => localBranchRefFromName(name) !== null),
    head: z.string().regex(COMMIT_HASH_PATTERN),
    upstream: z.string().min(1).nullable(),
    alreadyCurrent: z.boolean(),
    created: z.boolean(),
}).strict();
/** A create request pins one complete commit hash and one new local name. */
const hostCreateBranchRequestSchema = z.object({
    commitHash: hashSchema,
    branchName: z.string().refine(name => localBranchRefFromName(name) !== null),
    checkout: z.boolean(),
}).strict();
const hostCreateBranchResultSchema = z.object({
    ref: z.string().refine(ref => localBranchNameFromRef(ref) !== null),
    branch: z.string().refine(name => localBranchRefFromName(name) !== null),
    commitHash: hashSchema,
    head: hashSchema.nullable(),
    checkout: z.boolean(),
    checkedOut: z.boolean(),
}).strict().refine(value => localBranchNameFromRef(value.ref) === value.branch
    && (!value.checkedOut || value.checkout));
/** A tag request preserves the exact name and requires a message when annotated. */
const hostAddTagRequestSchema = z.object({
    commitHash: hashSchema,
    tagName: z.string().refine(name => tagRefFromName(name) !== null),
    annotated: z.boolean(),
    message: z.string().optional(),
    force: z.boolean().optional(),
    expectedObjectHash: hashSchema.optional(),
}).strict().refine(value => !value.annotated || typeof value.message === 'string')
    .refine(value => value.force !== true || value.expectedObjectHash !== undefined);
const hostAddTagResultSchema = z.object({
    ref: z.string().refine(ref => tagNameFromRef(ref) !== null),
    name: z.string().refine(name => tagRefFromName(name) !== null),
    objectHash: hashSchema,
    targetHash: hashSchema,
    annotated: z.boolean(),
}).strict().refine(value => tagNameFromRef(value.ref) === value.name
    && (value.annotated || value.objectHash === value.targetHash));
/** A push names one exact tag ref, its observed object and configured remotes. */
const tagTargetShape = {
    ref: z.string().refine(ref => tagNameFromRef(ref) !== null),
    objectHash: hashSchema,
};
const hostDeleteTagRequestSchema = z.object({ ...tagTargetShape,
    remote: z.string().min(1).max(256).refine(name => !name.startsWith('-') && !/[\u0000-\u0020\u007f]/u.test(name)).nullable(),
}).strict();
const hostArchiveTagRequestSchema = z.object({ ...tagTargetShape, format: z.enum(['zip', 'tar']) }).strict();
const hostDeleteTagResultSchema = z.object({ ref: tagTargetShape.ref }).strict();
const hostArchiveTagResultSchema = z.object({ base64: z.string() }).strict();
const hostPushTagRequestSchema = z.object({
    ref: z.string().refine(ref => tagNameFromRef(ref) !== null),
    objectHash: hashSchema,
    remotes: z.array(z.string().min(1).max(256).refine(remote => !remote.startsWith('-')
        && !/[\u0000-\u0020\u007f]/u.test(remote))).min(1).max(MAX_PUSH_TAG_REMOTES),
}).strict().refine(value => new Set(value.remotes).size === value.remotes.length);
const hostPushTagResultSchema = z.object({
    ref: z.string().refine(ref => tagNameFromRef(ref) !== null),
    name: z.string().refine(name => tagRefFromName(name) !== null),
    objectHash: hashSchema,
    remotes: z.array(z.object({
        remote: z.string().min(1).max(256),
        ok: z.boolean(),
        reason: z.string().nullable(),
    }).strict().refine(value => value.ok === (value.reason === null))).min(1).max(MAX_PUSH_TAG_REMOTES),
}).strict().refine(value => tagNameFromRef(value.ref) === value.name);
/** A rename pins the exact old ref, its observed tip and the new short name. */
const hostRenameBranchRequestSchema = z.object({
    ref: z.string().refine(ref => localBranchNameFromRef(ref) !== null),
    expectedHash: hashSchema,
    newBranchName: z.string().refine(name => localBranchRefFromName(name) !== null),
}).strict();
const hostRenameBranchResultSchema = z.object({
    oldRef: z.string().refine(ref => localBranchNameFromRef(ref) !== null),
    ref: z.string().refine(ref => localBranchNameFromRef(ref) !== null),
    branch: z.string().refine(name => localBranchRefFromName(name) !== null),
    commitHash: hashSchema,
    head: hashSchema.nullable(),
    wasCurrent: z.boolean(),
    upstream: z.string().min(1).nullable(),
}).strict().refine(value => localBranchNameFromRef(value.ref) === value.branch
    && value.oldRef !== value.ref);
const repository = z.string().refine(isRepositoryId, 'a validated repository identifier').nullable();
const repositoryPath = z.string().max(MAX_REPOSITORY_PATH_LENGTH).refine(isRepositoryPath, 'a workspace-relative repository path');
const hostRepositoryScopeSchema = z.object({ repository }).strict();
const hostRepositorySchema = z.object({
    id: repository,
    path: z.string().min(1),
    label: z.string().min(1),
    kind: z.enum(['main', 'submodule', 'workspace']),
    available: z.boolean(),
    added: z.boolean(),
}).strict().refine(value => (value.kind === 'main') === (value.id === null));
const hostRepositoriesSchema = z.object({
    workspace: z.string().min(1),
    main: z.string().nullable(),
    repositories: z.array(hostRepositorySchema).max(200),
}).strict();
const hostRepositoriesRequestSchema = z.object({
    scanDepth: z.number().int().min(0).max(MAX_REPOSITORY_SCAN_DEPTH),
    added: z.array(repositoryPath).max(MAX_ADDED_REPOSITORIES),
}).strict();
const hostAddRepositoryRequestSchema = z.object({ path: repositoryPath }).strict();
const hostAddRepositoryResultSchema = z.object({ repository: hostRepositorySchema }).strict();
const repositoryRequestSchema = (input) => z.object({ repository, input }).strict();
const hostAvatarRequestSchema = z.object({ hashes: z.array(hashSchema).min(1).max(MAX_AVATAR_BATCH), source: z.enum(['auto', 'gravatar']) }).strict();
const hostAvatarSchema = z.object({
    email: z.string().max(320),
    image: z.string().max(100000).regex(/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/u).nullable(),
    provider: z.enum(['github', 'gravatar', 'host']).nullable(),
    unavailable: z.boolean(),
}).strict().refine(value => (value.image === null) === (value.provider === null) && (!value.unavailable || value.image === null));
const hostAvatarResultSchema = z.object({ avatars: z.array(hostAvatarSchema).max(MAX_AVATAR_BATCH) }).strict();
export const gitGraphHostDescriptors = [
    gitGraphWorkspaceInvocation, gitGraphRemoteOperationInvocation,
    createGitGraphInvocation({
        method: 'repositories', inputSymbol: 'GitGraphRepositoriesRequest', resultSymbol: 'GitGraphRepositories',
        schemas: { input: hostRepositoriesRequestSchema, result: hostRepositoriesSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'addRepository', inputSymbol: 'GitGraphAddRepositoryRequest', resultSymbol: 'GitGraphAddRepositoryResult',
        schemas: { input: hostAddRepositoryRequestSchema, result: hostAddRepositoryResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'avatars', inputSymbol: 'GitGraphAvatarRequest', resultSymbol: 'GitGraphAvatarResult',
        schemas: { input: repositoryRequestSchema(hostAvatarRequestSchema), result: hostAvatarResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'read',
        inputSymbol: 'GitGraphQuery',
        resultSymbol: 'GitGraphSnapshot',
        schemas: { input: repositoryRequestSchema(hostQuerySchema), result: hostSnapshotSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'readCommit',
        inputSymbol: 'GitGraphCommitRequest',
        resultSymbol: 'GitGraphCommitDetails',
        schemas: { input: repositoryRequestSchema(hostCommitRequestSchema), result: hostCommitDetailsSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'readFile',
        inputSymbol: 'GitGraphFileRequest',
        resultSymbol: 'GitGraphFileContent',
        schemas: { input: repositoryRequestSchema(hostFileRequestSchema), result: hostFileContentSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'readFileDiff',
        inputSymbol: 'GitGraphFileDiffRequest',
        resultSymbol: 'GitGraphFileDiff',
        schemas: { input: repositoryRequestSchema(hostFileDiffRequestSchema), result: hostFileDiffSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'watchRepository', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'number',
        schemas: { input: hostRepositoryScopeSchema, result: z.number().int().positive(), sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'readWorkingTree', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphWorkingTreeChanges',
        schemas: { input: hostRepositoryScopeSchema, result: hostWorkingTreeChangesSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'readWorkingTreeFile',
        inputSymbol: 'GitGraphWorkingTreeFileRequest',
        resultSymbol: 'GitGraphFileDiff',
        schemas: { input: repositoryRequestSchema(hostWorkingTreeFileRequestSchema), result: hostFileDiffSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'compare',
        inputSymbol: 'GitGraphCompareRequest',
        resultSymbol: 'GitGraphCompareResult',
        schemas: { input: repositoryRequestSchema(hostCompareRequestSchema), result: hostCompareResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'metadata', inputSymbol: 'GitGraphRepositoryScope', resultSymbol: 'GitGraphMetadata',
        schemas: { input: hostRepositoryScopeSchema, result: hostMetadataSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'checkout', inputSymbol: 'GitGraphCheckoutRequest', resultSymbol: 'GitGraphCheckoutResult',
        schemas: { input: repositoryRequestSchema(hostCheckoutRequestSchema), result: hostCheckoutResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'checkoutCommit', inputSymbol: 'GitGraphCommitTarget', resultSymbol: 'GitGraphCommitTarget',
        schemas: { input: repositoryRequestSchema(hostCommitTargetSchema), result: hostCommitTargetSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'trackingCheckout', inputSymbol: 'GitGraphTrackingCheckoutRequest', resultSymbol: 'GitGraphTrackingCheckoutResult',
        schemas: { input: repositoryRequestSchema(hostTrackingCheckoutRequestSchema), result: hostTrackingCheckoutResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'createBranch', inputSymbol: 'GitGraphCreateBranchRequest', resultSymbol: 'GitGraphCreateBranchResult',
        schemas: { input: repositoryRequestSchema(hostCreateBranchRequestSchema), result: hostCreateBranchResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'addTag', inputSymbol: 'GitGraphAddTagRequest', resultSymbol: 'GitGraphAddTagResult',
        schemas: { input: repositoryRequestSchema(hostAddTagRequestSchema), result: hostAddTagResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'deleteTag', inputSymbol: 'GitGraphDeleteTagRequest', resultSymbol: 'GitGraphDeleteTagResult',
        schemas: { input: repositoryRequestSchema(hostDeleteTagRequestSchema), result: hostDeleteTagResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'archiveTag', inputSymbol: 'GitGraphArchiveTagRequest', resultSymbol: 'GitGraphArchiveTagResult',
        schemas: { input: repositoryRequestSchema(hostArchiveTagRequestSchema), result: hostArchiveTagResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'pushTag', inputSymbol: 'GitGraphPushTagRequest', resultSymbol: 'GitGraphPushTagResult',
        schemas: { input: repositoryRequestSchema(hostPushTagRequestSchema), result: hostPushTagResultSchema, sessionId: z.string() },
    }),
    createGitGraphInvocation({
        method: 'renameBranch', inputSymbol: 'GitGraphRenameBranchRequest', resultSymbol: 'GitGraphRenameBranchResult',
        schemas: { input: repositoryRequestSchema(hostRenameBranchRequestSchema), result: hostRenameBranchResultSchema, sessionId: z.string() },
    }),
];
/** Host contract discovered automatically by dsh-typert-loader. */
export const TYPERT = {
    package: TYPERT_PACKAGE,
    face: 'host',
    schemas: [],
    invocations: gitGraphHostDescriptors,
    model: {
        services: [],
        events: [],
        objects: [],
    },
};
export default TYPERT;
