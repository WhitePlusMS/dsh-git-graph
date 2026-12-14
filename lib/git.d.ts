import type { GitGraphRemoteAction, GitGraphRemoteSettings } from './domain.js';
import type { Context } from '@deepseek-ai/cordis';
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { SubprocessHandle } from '@deepseek-ai/dsh-subprocess';
import type { GitGraphAddTagRequest, GitGraphAddTagResult, GitGraphBranch, GitGraphCommitTarget, GitGraphCheckoutRequest, GitGraphCheckoutResult, GitGraphCommit, GitGraphCommitDetails, GitGraphCommitInspection, GitGraphCompareRequest, GitGraphCompareResult, GitGraphCreateBranchRequest, GitGraphCreateBranchResult, GitGraphDiffHunk, GitGraphFileChange, GitGraphFileContent, GitGraphFileDiff, GitGraphFileDiffRequest, GitGraphFileRequest, GitGraphInput, GitGraphMetadata, GitGraphDeleteTagRequest, GitGraphArchiveTagRequest, GitGraphPushTagRequest, GitGraphDeleteTagResult, GitGraphArchiveTagResult, GitGraphPushTagResult, GitGraphRepositories, GitGraphRenameBranchRequest, GitGraphRenameBranchResult, GitGraphRepositoriesRequest, GitGraphRepository, GitGraphRepositoryId, GitGraphSignature, GitGraphSnapshot, GitGraphStash, GitGraphTag, GitGraphTagConfig, GitGraphTrackingCheckoutRequest, GitGraphTrackingCheckoutResult, GitGraphWorkingTree, GitGraphWorkingTreeChanges, GitGraphWorkingTreeFileRequest } from './domain.js';
import type { AvatarAuthor } from './avatars.js';
/** Minimal execution identity shared by the tool and the independent view. */
export interface GitGraphExecutionContext {
    readonly agent?: Agent;
    readonly signal: AbortSignal;
}
/** A stable error type for all Git acquisition failures. */
export declare class GitGraphError extends Error {
    constructor(message: string, options?: ErrorOptions);
}
export declare class GitObjectMissingError extends GitGraphError {
}
export declare class GitSubmoduleUnavailableError extends GitGraphError {
}
export declare class GitOutputLimitError extends GitGraphError {
}
/** Stable write-side categories, kept separate from Git's localized wording. */
export type GitCheckoutFailure = 'not-repository' | 'invalid-target' | 'worktree-occupied' | 'conflict' | 'failed';
/**
 * A checkout rejection. Occupancy and target validity are decided by commands
 * whose purpose is that check; Git's switch stderr is attached only as the
 * human reason for a refused working-tree update.
 */
export declare class GitCheckoutError extends GitGraphError {
    readonly category: GitCheckoutFailure;
    constructor(category: GitCheckoutFailure, message: string, options?: ErrorOptions);
}
/** Stable failure categories for creating or selecting a tracking branch. */
export type GitTrackingCheckoutFailure = 'not-repository' | 'invalid-target' | 'remote-moved' | 'local-exists' | 'worktree-occupied' | 'conflict' | 'upstream-failed' | 'failed';
/** Stable failure categories for creating a local branch at a commit. */
export type GitCreateBranchFailure = 'not-repository' | 'invalid-target' | 'missing-commit' | 'branch-exists' | 'worktree-occupied' | 'conflict' | 'failed';
/**
 * A create-branch refusal. `branch-exists` is deliberately separate from
 * `failed`: no force path exists, so a colliding branch is always left intact
 * and the confirmation can ask for another name.
 */
export declare class GitCreateBranchError extends GitGraphError {
    readonly category: GitCreateBranchFailure;
    constructor(category: GitCreateBranchFailure, message: string, options?: ErrorOptions);
}
/** Stable failure categories for creating or replacing a tag at a commit. */
export type GitAddTagFailure = 'not-repository' | 'invalid-target' | 'missing-commit' | 'tag-exists' | 'tag-moved' | 'failed';
/** A tag refusal. Only an explicit confirmed overwrite can replace a tag. */
export declare class GitAddTagError extends GitGraphError {
    readonly category: GitAddTagFailure;
    constructor(category: GitAddTagFailure, message: string, options?: ErrorOptions);
}
/** Stable failure categories for pushing one exact tag ref. */
export type GitPushTagFailure = 'not-repository' | 'invalid-target' | 'tag-missing' | 'tag-moved' | 'invalid-remote' | 'failed';
export declare class GitPushTagError extends GitGraphError {
    readonly category: GitPushTagFailure;
    constructor(category: GitPushTagFailure, message: string, options?: ErrorOptions);
}
/** Stable failure categories for renaming a local branch. */
export type GitRenameBranchFailure = 'not-repository' | 'invalid-target' | 'branch-missing' | 'branch-moved' | 'branch-exists' | 'worktree-occupied' | 'failed';
/** A rename refusal; the old and new refs are left exactly as Git reports them. */
export declare class GitRenameBranchError extends GitGraphError {
    readonly category: GitRenameBranchFailure;
    constructor(category: GitRenameBranchFailure, message: string, options?: ErrorOptions);
}
/**
 * A tracking checkout refusal. A message beginning with `部分成功` carries the
 * state Git actually produced; retries must inspect that state instead of
 * creating a second local branch or rolling back unrelated work.
 */
export declare class GitTrackingCheckoutError extends GitGraphError {
    readonly category: GitTrackingCheckoutFailure;
    constructor(category: GitTrackingCheckoutFailure, message: string, options?: ErrorOptions);
}
interface GitCommandResult<T = string> {
    readonly exitCode: number | null;
    readonly signal: NodeJS.Signals | null;
    readonly stdout: T;
    readonly stderr: string;
}
interface GitRunOptions {
    /** Stash push generates its own pathspecs when cleaning untracked files. */
    readonly nativePathspecs?: boolean;
    /** Explicit signing-capable operations use the user's Git signing configuration. */
    readonly allowSigning?: boolean;
    /** Build an annotated tag in isolated refs while storing its object in the real repository. */
    readonly objectDirectory?: string;
    /** Fetch and remote prune also support Git’s native HTTP and git transports. */
    readonly fetchTransport?: boolean;
    readonly allowTransport?: boolean;
    /** Local transport may leave a helper holding a pipe after the ref is updated. */
    readonly graceMs?: number;
}
export declare function runGit(ctx: Context, cwd: string, args: readonly string[], signal: AbortSignal, allowedExitCodes?: readonly number[]): Promise<GitCommandResult>;
export declare function runGit<T>(ctx: Context, cwd: string, args: readonly string[], signal: AbortSignal, allowedExitCodes: readonly number[], readStdout: (handle: SubprocessHandle) => Promise<T>): Promise<GitCommandResult<T>>;
export declare function readGitBytes(handle: SubprocessHandle, maxBytes: number): Promise<Buffer>;
/** `git log -z --format` terminates fixed-width records with NUL. */
export declare function parseGitLog(text: string, withBody?: boolean): GitGraphCommit[];
/** Parse `git status --porcelain=v1 -b` without interpreting file contents. */
export declare function parseGitStatus(text: string): {
    branch: string | null;
    changed: boolean;
    summary: string;
};
/** Pure parser for the branch listing, exported so it can be tested alone. */
export declare function parseBranches(stdout: string, currentBranch: string | null): GitGraphBranch[];
/**
 * Pin every branch label to the tip recorded in the same snapshot.
 *
 * A ref can move after the branch listing. Replace live branch decorations
 * with the listed tips and captured aliases. Tags and Stash use separate lookups.
 */
export declare function pinBranchTips(commits: readonly GitGraphCommit[], branches: readonly GitGraphBranch[], head: string | null): GitGraphCommit[];
/** Load the bounded graph snapshot used by the model result and Client renderer. */
export declare function loadGitGraph(ctx: Context, input: GitGraphInput, exec: GitGraphExecutionContext): Promise<GitGraphSnapshot>;
/** Parse an empty-or-status signature string ("", or G/U/X/Y/R/E/B) into a signature. */
export declare function parseSignatureStatus(status: string, signer: string, key: string): GitGraphSignature | null;
/** Parse the whole `git show --quiet` stream (may contain one record). */
export declare function parseCommitDetails(text: string): GitGraphCommitDetails;
/** Parse `git diff-tree/diff --name-status -z` records into path/status pairs. */
export declare function parseDiffNameStatus(text: string): Array<{
    readonly type: GitGraphFileChange['type'];
    readonly oldPath: string;
    readonly newPath: string;
}>;
/** Parse `git diff-tree/diff --numstat -z` records: "add\tdel\tpath" (or old/new for renames). */
export declare function parseDiffNumStat(text: string): Map<string, {
    readonly additions: number | null;
    readonly deletions: number | null;
}>;
/** Merge name-status and numstat into file changes (reusing vscode semantics). */
export declare function mergeFileChanges(nameStatus: ReadonlyArray<{
    readonly type: GitGraphFileChange['type'];
    readonly oldPath: string;
    readonly newPath: string;
}>, numStat: Map<string, {
    readonly additions: number | null;
    readonly deletions: number | null;
}>): GitGraphFileChange[];
/**
 * Load the full details of one commit: `git show --quiet` for the header +
 * `diff-tree --name-status/--numstat` against its first parent (or root).
 */
export declare function loadCommitDetails(ctx: Context, cwd: string, hash: string, signal: AbortSignal, relationsOnly?: boolean): Promise<GitGraphCommitDetails>;
/** Parse `git reflog refs/stash --format=<fmt>` into stash entries. */
export declare function parseStashReflog(text: string): GitGraphStash[];
/** Load all stashes (`git reflog refs/stash`). */
export declare function loadStashes(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphStash[]>;
/**
 * Resolve one exact commit through Git itself. This is the single batch source
 * for both inline commit relations and exact-hash location: branches/tags use one
 * `for-each-ref --contains`, HEAD one ancestry query, and children/stash
 * containment one bounded topology walk. The UI never infers absence from an
 * unloaded page.
 */
export declare function inspectCommit(ctx: Context, cwd: string, request: {
    readonly hash: string;
}, signal: AbortSignal): Promise<GitGraphCommitInspection>;
/**
 * Parse `git verify-tag --raw` status without treating "a signature exists" as
 * trustworthy. Trust comes only from an explicit full/ultimate GPG trust line;
 * good-but-unvalidated signatures remain `U`.
 */
export declare function parseTagVerification(output: string, verified: boolean): GitGraphSignature;
/** Load all tags and their details in one bounded subprocess capture. */
export declare function loadTags(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphTag[]>;
/** Parse `git status -s --porcelain -z` into modified/deleted/untracked inventories. */
export declare function parseWorkingTreeStatus(text: string): GitGraphWorkingTree & {
    readonly conflicts: readonly string[];
};
/** Per-file content cap for `gitGraph/readFile`. */
export declare const FILE_MAX_BYTES: number;
/**
 * Reject absolute paths, NUL bytes and path traversal outside the repository.
 * Git reports every path in its output relative to the repository root, so
 * `root` is that top level — never the session working directory, which may be
 * a subdirectory of it.
 */
export declare function assertRepoRelativePath(path: string, root: string): void;
/**
 * Resolve the repository top level for a working directory that may be any
 * subdirectory of it. Every path Git prints — and every path this module uses
 * as a pathspec or file-system path — is relative to that root, while a bare
 * pathspec is resolved against the process working directory. Reading files and
 * diffs therefore run at the root, so both sides agree.
 */
export declare function repositoryRoot(ctx: Context, cwd: string, signal: AbortSignal): Promise<string>;
/** Stable reasons an explicitly added repository path is refused. */
export type GitRepositoryAddFailure = 'invalid' | 'outside-workspace' | 'not-repository' | 'not-worktree-root' | 'permission' | 'unavailable';
export declare class GitRepositoryAddError extends GitGraphError {
    readonly category: GitRepositoryAddFailure;
    constructor(category: GitRepositoryAddFailure, message: string, options?: ErrorOptions);
}
/** List main, submodules and bounded workspace repositories. */
export declare function loadRepositories(ctx: Context, cwd: string, request: GitGraphRepositoriesRequest, signal: AbortSignal): Promise<GitGraphRepositories>;
/**
 * Validate and resolve one explicitly added workspace repository. The target
 * must be its own worktree root; entries already present are returned instead
 * of duplicated.
 */
export declare function addRepository(ctx: Context, cwd: string, path: string, signal: AbortSignal): Promise<GitGraphRepository>;
/**
 * Resolve one repository identifier for every real access. Main is resolved
 * from the session workspace each time; an explicit identifier is rechecked
 * against the workspace, its own worktree root and (for submodules) the current
 * index. A stale explicit selection never falls back to main.
 */
export declare function resolveRepository(ctx: Context, cwd: string, repository: GitGraphRepositoryId, signal: AbortSignal): Promise<string>;
/** Resolve the real worktree identity used as the Host checkout guard key. */
export declare function resolveCheckoutRoot(ctx: Context, cwd: string, signal: AbortSignal): Promise<string>;
/** Linked worktrees have separate HEADs but share refs and repository config. */
export declare function resolveGitCommonDirectory(ctx: Context, root: string, signal: AbortSignal): Promise<string>;
/** Pin checkout commands to the already-resolved worktree, including submodule gitfiles. */
export declare function checkoutGit(ctx: Context, root: string, args: readonly string[], signal: AbortSignal, allowedExitCodes?: readonly number[], options?: GitRunOptions): Promise<GitCommandResult>;
/**
 * Switch to an existing local branch in one resolved worktree. The ref is
 * revalidated inside the caller's guard, occupancy is checked before invoking
 * switch, and every Git command is pinned to this root. Git remains the
 * authority on whether tracked or untracked changes may be preserved.
 */
export declare function checkoutLocalBranch(ctx: Context, root: string, request: GitGraphCheckoutRequest, signal: AbortSignal): Promise<GitGraphCheckoutResult>;
/** Detach at an exact commit and let Git protect the index and working tree. */
export declare function checkoutCommit(ctx: Context, root: string, request: GitGraphCommitTarget, signal: AbortSignal): Promise<GitGraphCommitTarget>;
/**
 * Create one local branch at an exact commit. The only process that may update
 * a ref here is a non-force `git branch` (create-only) or a non-force
 * `git switch -c` (create and check out), both pinned to the already-resolved
 * worktree. Existing refs are checked first and Git remains the final authority
 * on branch syntax, collisions, occupancy and working-tree safety.
 */
export declare function createBranch(ctx: Context, root: string, request: GitGraphCreateBranchRequest, signal: AbortSignal): Promise<GitGraphCreateBranchResult>;
/**
 * Create one tag at an exact commit. Annotated messages are passed through a
 * temporary file with `--cleanup=verbatim`, so multiline UTF-8 text is not
 * cleaned or option-parsed. `gitgraph.signTags=true` uses Git's normal `-s`
 * signing path; otherwise every form explicitly disables signing. A collision
 * is refused unless the user's overwrite request pins the existing tag object.
 *
 * Adapted from mhutchie/vscode-git-graph (MIT), src/dataSource.ts addTag at
 * 881a9e613045bacbbadf8940f6b6c5b8bd699335, with DSH readback/refusal guards.
 */
export declare function addTag(ctx: Context, root: string, request: GitGraphAddTagRequest, signal: AbortSignal): Promise<GitGraphAddTagResult>;
/** Remove ANSI controls and URL userinfo before a Git reason reaches the UI. */
export declare function sanitizePushReason(error: unknown): string;
export declare function readIntegrationState(ctx: Context, root: string, signal: AbortSignal): Promise<{
    ref: string | null;
    head: string;
    operation: string | null | undefined;
    conflicts: boolean;
}>;
export declare function runRemoteOperation(ctx: Context, root: string, input: GitGraphRemoteAction, signal: AbortSignal): Promise<GitGraphRemoteSettings>;
export declare function deleteTag(ctx: Context, root: string, request: GitGraphDeleteTagRequest, signal: AbortSignal): Promise<GitGraphDeleteTagResult>;
export declare function archiveTag(ctx: Context, root: string, request: GitGraphArchiveTagRequest, signal: AbortSignal): Promise<GitGraphArchiveTagResult>;
export declare function pushTag(ctx: Context, root: string, request: GitGraphPushTagRequest, signal: AbortSignal): Promise<GitGraphPushTagResult>;
/**
 * Ask Git which worktree currently has this branch. Renaming a branch checked
 * out elsewhere would update that other worktree's HEAD, so it is refused
 * before this process writes anything.
 */
export declare function worktreeBranchOccupant(ctx: Context, root: string, ref: string, signal: AbortSignal): Promise<string | undefined>;
/**
 * Rename one direct local branch through Git's own non-force rename command.
 * The old ref and observed tip are bound to the confirmation, a branch checked
 * out in another worktree is refused, and Git remains responsible for HEAD,
 * reflog, branch configuration and upstream.
 */
export declare function renameBranch(ctx: Context, root: string, request: GitGraphRenameBranchRequest, signal: AbortSignal): Promise<GitGraphRenameBranchResult>;
/**
 * Create and check out a local branch from one exact remote-tracking ref, or
 * explicitly switch to an existing same-named branch without touching its
 * upstream. Both paths share the local checkout guard and fixed Git arguments.
 * A failed/partial create is re-read before reporting so a retry can recover
 * the branch Git actually made instead of creating another one.
 */
export declare function checkoutRemoteTrackingBranch(ctx: Context, root: string, request: GitGraphTrackingCheckoutRequest, signal: AbortSignal): Promise<GitGraphTrackingCheckoutResult>;
/** Read one version of a repo-relative file at a full commit hash. */
export declare function loadFile(ctx: Context, cwd: string, request: GitGraphFileRequest, signal: AbortSignal): Promise<GitGraphFileContent>;
/** Parse a `git diff` hunk header like `@@ -a,b +c,d @@` into base/new heads. */
export declare function parseHunkHeader(line: string): {
    oldStart: number;
    newStart: number;
} | null;
/**
 * Parse the unified text of ONE file diff (`git diff --unified=<n> <base> <new>
 * -- <path>`, where the output is guaranteed to describe a single file) into
 * line records. Old/new line numbers track the two heads so the renderer can
 * show line numbers exactly like vscode-git-graph.
 */
export declare function parseFileDiff(text: string): GitGraphDiffHunk[];
/**
 * Load one file's diff using the same range as its enclosing file list. An
 * explicit base compares both selected commits; otherwise use the target's
 * first parent (empty tree for a root commit).
 */
export declare function loadFileDiff(ctx: Context, cwd: string, request: GitGraphFileDiffRequest, signal: AbortSignal): Promise<GitGraphFileDiff>;
export declare function loadWorkingTreeChanges(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphWorkingTreeChanges>;
/**
 * Diff one file in the working tree against HEAD (or the empty tree for an
 * untracked file). This is the working-tree counterpart of `loadFileDiff` and
 * drives the per-file diff view for uncommitted changes.
 */
export declare function loadWorkingTreeFile(ctx: Context, cwd: string, request: GitGraphWorkingTreeFileRequest, signal: AbortSignal): Promise<GitGraphFileDiff>;
/** Compare two commits (left → right) and return file status/line counts. */
export declare function loadCompare(ctx: Context, cwd: string, request: GitGraphCompareRequest, signal: AbortSignal): Promise<GitGraphCompareResult>;
/** Read only the repository-bound Tag dialog settings; private key material is never read. */
export declare function loadTagConfig(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphTagConfig>;
/** Load repository-level metadata (tags + stashes) for the on-demand view. */
export declare function loadMetadata(ctx: Context, cwd: string, signal: AbortSignal): Promise<GitGraphMetadata>;
/** Resolve identity from Git, never from an email or URL supplied by the browser. */
export declare function loadAvatarAuthors(ctx: Context, cwd: string, hashes: readonly string[], signal: AbortSignal): Promise<{
    authors: AvatarAuthor[];
    remote: string | null;
}>;
export {};
