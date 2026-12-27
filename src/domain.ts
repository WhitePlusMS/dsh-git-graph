/** A ref label attached to a commit in the Git graph. */
export interface GitGraphRef {
  readonly kind: 'head' | 'remote' | 'tag' | 'stash'
  readonly name: string
}

/**
 * One commit row required by the graph and the commit summary list.
 * Phase 0 extends the graph row with the data vscode-git-graph loads lazily
 * for the details view; the coarse graph list keeps the original fields.
 */
export interface GitGraphCommit {
  readonly hash: string
  readonly parents: string[]
  readonly author: string
  readonly email: string
  /** ISO-8601 author timestamp. */
  readonly date: string
  /** ISO-8601 committer timestamp, independent of author date. */
  readonly committerDate: string
  /** Commit subject (first line). */
  readonly subject: string
  /** Full commit body, loaded in the same bounded log read for body search. */
  readonly body?: string
  readonly refs: GitGraphRef[]
  /** Membership in the pinned HEAD history, when requested by the sidebar. */
  readonly headAncestor?: boolean
  readonly isHead: boolean
}

/**
 * Repository availability state. These three states must be distinguishable so
 * a caller can tell "this directory is not a Git repository" apart from "this
 * is a Git repository with no commits yet" apart from "history is readable".
 * Git failures, cancellation and size overflows are reported through the
 * transport error result, never collapsed into `empty`.
 */
export type GitGraphRepoState = 'not-git' | 'empty' | 'ready'

/**
 * One local or remote-tracking branch with its tip commit. This is what makes
 * read-only branch navigation possible: the Client can jump to a tip and ask
 * for exactly that branch without ever running a write command.
 */
export interface GitGraphBranch {
  /** Remote symbolic labels which Git resolved to this exact branch. */
  readonly aliases?: string[]
  /** Short name: `main` locally, `origin/main` for a remote-tracking branch. */
  readonly name: string
  /** Commit the branch points at, pinned for this snapshot. */
  readonly hash: string
  readonly kind: 'local' | 'remote'
  /** True for the checked-out local branch. */
  readonly isCurrent: boolean
}

/**
 * What one exact branch read actually used. The Host resolves the tip once and
 * checks the same commit against search and glob filters before it returns the
 * history, so the Client never has to reimplement Git matching or carry a
 * judgement made for an older tip. Present only for exact branch reads.
 */
export interface GitGraphBranchFocus {
  /** Full ref requested by the Client. */
  readonly ref: string
  /** Effective tip of the ref in this snapshot; null when the ref disappeared. */
  readonly tip: string | null
  /** Search that matches this tip, or an empty string when it had to be cleared. */
  readonly search: string
  /** Glob patterns that still select this branch, or an empty list when dropped. */
  readonly glob: string[]
}

/** The bounded, replayable result sent from the Host tool to the Client view. */
export interface GitGraphSnapshot {
  /** Git worktree root; session cwd remains a request context, not repository identity. */
  readonly path: string
  /** `not-git` | `empty` | `ready`. */
  readonly state: GitGraphRepoState
  readonly branch: string | null
  readonly head: string | null
  /** Actual configured remote names; names may contain slashes. */
  readonly remotes: string[]
  /**
   * Local branches followed by remote-tracking branches; symbolic refs excluded.
   * Always populated by the Host, including empty and non-Git snapshots.
   */
  readonly branches: GitGraphBranch[]
  readonly workingTree: {
    readonly changed: boolean
    readonly summary: string
  }
  readonly commits: GitGraphCommit[]
  /** True when more commits exist beyond the requested page (Host uses maxCommits+1). */
  readonly hasMore: boolean
  /** Search reached its scan limit; a missing match is not proof of absence. */
  readonly searchTruncated: boolean
  /** Exact-branch read diagnostics; omitted from ordinary and glob-only reads. */
  readonly focus?: GitGraphBranchFocus
}

/** Cross-field rules shared by both graph snapshot decoders. */
export function validGitGraphSnapshot(snapshot: Pick<GitGraphSnapshot,
  'state' | 'head' | 'branch' | 'remotes' | 'workingTree' | 'hasMore' | 'searchTruncated'> & {
  readonly branches: readonly Pick<GitGraphBranch, 'kind' | 'name' | 'hash' | 'isCurrent'>[]
  readonly commits: readonly Pick<GitGraphCommit, 'hash' | 'isHead'>[]
  readonly focus?: unknown
}): boolean {
  if (snapshot.state === 'not-git') {
    return snapshot.head === null && snapshot.branch === null && snapshot.remotes.length === 0
      && snapshot.branches.length === 0 && snapshot.commits.length === 0 && !snapshot.workingTree.changed
      && !snapshot.hasMore && !snapshot.searchTruncated && snapshot.focus === undefined
  }
  if (snapshot.state === 'empty' && (snapshot.commits.length !== 0 || snapshot.hasMore)) return false
  const branches = new Set<string>()
  for (const branch of snapshot.branches) {
    const ref = branchRef(branch)
    if (branches.has(ref) || (branch.isCurrent && (branch.kind !== 'local' || branch.name !== snapshot.branch || branch.hash !== snapshot.head))) return false
    branches.add(ref)
  }
  const commits = new Set<string>()
  for (const commit of snapshot.commits) {
    if (commits.has(commit.hash) || commit.isHead !== (commit.hash === snapshot.head)) return false
    commits.add(commit.hash)
  }
  return true
}

/** How the Host orders the returned commit stream. */
export type GitGraphSort = 'date' | 'author-date' | 'topological'

/** The accepted tool input after schema validation and local bounds checks. */
export interface GitGraphInput {
  readonly path?: string
  readonly fileHistory?: { readonly path: string; readonly hash: string }
  readonly maxCommits?: number
  readonly all?: boolean
  readonly firstParent?: boolean
  /** Branch-name glob filters (OR). Normalized by the Host. */
  readonly glob?: string[]
  /**
   * Exact full branch refs to restrict history to (OR). Local and remote refs
   * can share the same display name.
   */
  readonly hiddenRemotes?: string[]
  readonly branches?: string[]
  /**
   * Strict intent for a branch-context **Focus and locate** action. Ordinary
   * exact-branch reads omit it and keep the normal search/result contract.
   */
  readonly locate?: true
  /** Free-text search applied to hash, subject, author, email, ref name and date. */
  readonly search?: string
  /** Include reflog-only commits in the history walk; Git deduplicates them. */
  readonly headAncestry?: boolean
  readonly reflog?: boolean
  readonly sort?: GitGraphSort
}

/** Graph options shared by the sidebar and model tool, without an arbitrary browser path. */
export type GitGraphQuery = Omit<GitGraphInput, 'path'>

/**
 * null selects the session repository. Non-main values are validated
 * repository identifiers: `sub:<path>` is a direct indexed submodule of the
 * session repository, and `ws:<path>` is a worktree root relative to the
 * session's DSH workspace. Paths are canonical, `/`-separated and never
 * absolute.
 */
export type GitGraphRepositoryId = string | null

/** null selects the session repository; a string identifies one validated worktree. */
export interface GitGraphRepositoryScope {
  readonly repository: GitGraphRepositoryId
}

export interface GitGraphRepositoryRequest<T> extends GitGraphRepositoryScope {
  readonly input: T
}

export type GitGraphRepositoryKind = 'main' | 'submodule' | 'workspace'

/** One selectable repository, with the exact identity the Client round-trips. */
export interface GitGraphRepository {
  readonly id: GitGraphRepositoryId
  /**
   * Main: its absolute worktree root. Submodules: path relative to the session
   * repository root. Workspace repositories: path relative to the workspace.
   */
  readonly path: string
  /** Main uses the directory name; every other kind uses its relative path. */
  readonly label: string
  readonly kind: GitGraphRepositoryKind
  readonly available: boolean
  /** True only when this workspace repository was explicitly added. */
  readonly added: boolean
}

export interface GitGraphRepositories {
  /** Canonical DSH workspace root used for discovery and persisted preferences. */
  readonly workspace: string
  readonly main: string | null
  /** Main, direct submodules, nested submodules and scanned workspace repositories. */
  readonly repositories: GitGraphRepository[]
}

/** Bounded discovery request; `added` values are workspace-relative paths. */
export interface GitGraphRepositoriesRequest {
  readonly scanDepth: number
  readonly added: readonly string[]
}

export interface GitGraphAddRepositoryRequest {
  /** Workspace-relative path to a repository's own Git worktree root. */
  readonly path: string
}

export interface GitGraphAddRepositoryResult {
  readonly repository: GitGraphRepository
}

export const MAX_REPOSITORY_SCAN_DEPTH = 5
export const MAX_ADDED_REPOSITORIES = 100
export const MAX_REPOSITORY_PATH_LENGTH = 1024

/** One relative repository path, independent of the host platform separator. */
export function isRepositoryPath(path: string): boolean {
  if (path.length === 0 || path.length > MAX_REPOSITORY_PATH_LENGTH) return false
  if (path.includes('\\') || path.includes('\u0000') || path.startsWith('/') || /^[A-Za-z]:/u.test(path)) return false
  return !path.split('/').some(part => part === '' || part === '.' || part === '..')
}

/** Normalize one user-entered workspace-relative path, or reject it. */
export function normalizeRepositoryPath(value: string): string | null {
  const path = value.trim().replace(/\\/gu, '/')
  return isRepositoryPath(path) ? path : null
}

export function repositoryId(kind: 'submodule' | 'workspace', path: string): string {
  return `${kind === 'submodule' ? 'sub' : 'ws'}:${path}`
}

export function isRepositoryId(id: string): boolean {
  return parseRepositoryId(id) !== null || directoryRepository(id) !== null
}

/** Only a Host-matched directory key can scope an existing repository identifier. */
export function directoryRepository(id: string): { key: string; local: GitGraphRepositoryId } | null {
  const match = /^dir:([a-f0-9]{64}):([\s\S]+)$/u.exec(id)
  if (!match) return null
  const local = match[2]!
  if (local !== 'main' && !parseRepositoryId(local)) return null
  return { key: match[1]!, local: local === 'main' ? null : local }
}

export function parseRepositoryId(id: string): { readonly kind: 'submodule' | 'workspace'; readonly path: string } | null {
  if (id.startsWith('sub:')) {
    const path = id.slice(4)
    return isRepositoryPath(path) ? { kind: 'submodule', path } : null
  }
  if (id.startsWith('ws:')) {
    const path = id.slice(3)
    return isRepositoryPath(path) ? { kind: 'workspace', path } : null
  }
  return null
}

/** A persisted ignore slot can also name the session's main repository. */
export function repositoryIgnoreKey(id: GitGraphRepositoryId): string {
  return id ?? 'main'
}

/* ------------------------------------------------------------------ *
 * Phase 0 read-only data pipeline types.
 * ------------------------------------------------------------------ */

/** GPG signature status of a commit or annotated tag (matches %G? codes). */
export type GitGraphSignatureStatus =
  | 'G'  // good (valid)
  | 'U'  // good, unknown validity
  | 'X'  // good, but expired
  | 'Y'  // good, but made by expired key
  | 'R'  // good, but made by revoked key
  | 'E'  // cannot be checked
  | 'B'  // bad

/** GPG signature detail for a commit or annotated tag. */
export interface GitGraphSignature {
  readonly status: GitGraphSignatureStatus
  /** Key id (for commits, %GK; for tags, the verify-tag key). */
  readonly key: string | null
  /** Signer name for commits (%GS). */
  readonly signer: string | null
}

/** Timestamps distinguish author and committer (vscode-git-graph does too). */
export interface GitGraphTimestamps {
  /** ISO-8601 author date (defaults to the row date). */
  readonly authorDate: string
  /** ISO-8601 committer date. */
  readonly committerDate: string
}

/** A single changed file within a commit or comparison. */
export interface GitGraphFileChange {
  readonly type: 'A' | 'M' | 'D' | 'R' | 'T' | 'U'
  readonly oldPath: string
  readonly newPath: string
  /** Number of lines added, when known (text file). */
  readonly additions: number | null
  /** Number of lines deleted, when known (text file). */
  readonly deletions: number | null
}

/** Full detail for one commit, loaded on demand for the details view. */
export interface GitGraphCommitDetails {
  readonly hash: string
  readonly parents: string[]
  readonly author: string
  readonly authorEmail: string
  readonly committer: string
  readonly committerEmail: string
  readonly timestamps: GitGraphTimestamps
  readonly signature: GitGraphSignature | null
  /** Full commit message body (multi-line). */
  readonly body: string
  readonly fileChanges: GitGraphFileChange[]
  /** Exact Host-computed relations used by hover and hash location. */
  readonly inspection?: GitGraphCommitInspection
}

/** An annotated or lightweight tag. */
export interface GitGraphTag {
  readonly name: string
  readonly annotated: boolean
  /**
   * The object stored directly in refs/tags. For a lightweight tag this is the
   * target commit; for an annotated tag it is the separate tag object.
   */
  readonly objectHash: string
  /** Fully dereferenced target object (commit for ordinary tags). */
  readonly targetHash?: string
  readonly targetType?: string
  /** Populated only for annotated tags. */
  readonly detail: GitGraphTagDetails | null
}

export interface GitGraphTagDetails {
  /** Annotated tag object hash; for a lightweight tag this equals the target. */
  readonly objectHash: string
  /** Fully dereferenced target object. */
  readonly targetHash?: string
  readonly targetType?: string
  readonly tagger: string
  readonly taggerEmail: string
  /** ISO-8601 tagger timestamp. */
  readonly taggerDate: string
  readonly message: string
  readonly signature: GitGraphSignature | null
}

/** A stash that is mapped onto the graph at a commit. */
export interface GitGraphStash {
  readonly selector: string
  readonly hash: string
  readonly baseHash: string
  /** Present when the stash has an untracked-files commit (3 parents). */
  readonly untrackedFilesHash: string | null
  readonly author: string
  readonly email: string
  readonly date: string
  readonly message: string
}

/** Inventory of working-tree changes (deleted + untracked + modified counts). */
export interface GitGraphWorkingTree {
  readonly changed: boolean
  readonly deleted: string[]
  readonly untracked: string[]
  readonly modified: string[]
}

/** Sentinel hash for the actual on-disk working-tree side of a comparison. */
export const WORKTREE_HASH = 'WORKTREE'
/** Upper bound for persisted graph metadata in one tool result. */
export const MAX_COMMITS = 2000
/** Search resource budget, independent of the number of matches displayed. */
export const MAX_SEARCH_COMMITS = MAX_COMMITS
/** Upper bound on exact branch names accepted in one query. */
export const MAX_BRANCH_FILTER = 64
export const COMMIT_HASH_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu

/** Git's %gD supplies the full reflog selector when listing refs/stash. */
export function stashOrdinalFromSelector(selector: string): number | null {
  const match = /^refs\/stash@\{(0|[1-9]\d*)\}$/u.exec(selector)
  if (!match) return null
  const ordinal = Number(match[1])
  return Number.isSafeInteger(ordinal) ? ordinal : null
}

export function branchRef(branch: Pick<GitGraphBranch, 'kind' | 'name'>): string {
  return `refs/${branch.kind === 'local' ? 'heads' : 'remotes'}/${branch.name}`
}

/**
 * Return the exact short name for a full local-branch ref, or null when the
 * ref is not a syntactically valid name under refs/heads, or uses an
 * option-like/ambiguous short name such as `-`, `@`, or exact uppercase `HEAD`. Git still
 * verifies that the ref exists and is direct; this guard keeps the write request
 * inside that namespace before any command or repository is selected.
 */
export function localBranchNameFromRef(ref: string): string | null {
  if (!ref.startsWith('refs/heads/')) return null
  const name = ref.slice('refs/heads/'.length)
  if (name.length === 0 || name.startsWith('-') || name === '@' || name === 'HEAD'
    || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
    || name.includes('//') || name.includes('..') || name.includes('@{')) return null
  for (const component of name.split('/')) {
    if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock')) return null
  }
  return name
}

/** Request body for `gitGraph/checkout`: only an exact local branch ref. */
/** A complete object ID captured from a commit row, never a ref or revision expression. */
export interface GitGraphRemoteConfig {
  readonly name: string
  readonly url: string | null
  readonly pushUrl: string | null
}
/** Both refs are selected by the same branch name. Pin the local tip shown at confirmation. */
export interface GitGraphFetchBranchTarget {
  readonly name: string
  readonly branch: string
  readonly expectedLocalHash: string
}

export interface GitGraphPullTarget {
  readonly name: string
  readonly branch: string
  readonly currentBranch: string | null
  readonly expectedHead: string
}

export interface GitGraphMergeDestination {
  readonly currentBranch: string | null
  readonly expectedHead: string
}
export interface GitGraphMergeTarget extends GitGraphMergeDestination {
  /** Exact local / remote-tracking ref, or the full commit id. */
  readonly source: string
  readonly sourceHash: string
}
export interface GitGraphActiveMerge extends GitGraphMergeDestination {
  readonly mergeHead: string
  readonly conflicts: boolean
}
export type GitGraphReplayKind = 'cherryPick' | 'revert'
export interface GitGraphReplayTarget extends GitGraphMergeDestination {
  readonly commitHash: string
}
export interface GitGraphActiveReplay extends GitGraphReplayTarget {
  readonly kind: GitGraphReplayKind
  readonly conflicts: boolean
}
export type GitGraphStashTarget = Pick<GitGraphStash, 'selector' | 'hash'>
export interface GitGraphRemoteSettings {
  readonly stash: {
    readonly spaceSubstitution: '-' | '_' | null
    readonly branchFromStash: boolean; readonly popStash: boolean; readonly dropStash: boolean; readonly applyStash: boolean; readonly copyName: boolean; readonly copyHash: boolean
    readonly popIndex: boolean; readonly applyIndex: boolean; readonly save: boolean; readonly includeUntracked: boolean }
  readonly replay: { readonly cherryPick: boolean; readonly revert: boolean; readonly recordOrigin: boolean; readonly noCommit: boolean }
  readonly activeReplay?: GitGraphActiveReplay
  readonly merge: { readonly noFastForward: boolean; readonly squash: boolean; readonly noCommit: boolean
    readonly local: boolean; readonly remote: boolean; readonly commit: boolean }
  readonly activeMerge?: GitGraphActiveMerge
  readonly mergeResult?: 'merged' | 'unchanged' | 'staged'
  readonly pullNoFastForward: boolean
  readonly pullSquash: boolean
  readonly showPullBranch: boolean
  /** Present only on the reply to a completed pull, never on a settings read. */
  readonly pullResult?: { readonly before: string; readonly after: string }
  readonly showPushBranch: boolean
  /** null identifies the repository-wide default. Names are case-sensitive. */
  readonly pushDefaults: readonly { readonly branch: string | null; readonly remote: string }[]
  readonly forceFetch: boolean
  readonly showFetchIntoLocalBranch: boolean
  readonly remotes: readonly GitGraphRemoteConfig[]
  readonly fetchAndPrune: boolean
  readonly fetchAndPruneTags: boolean
  readonly prune: boolean
  readonly pruneTags: boolean
}
export type GitGraphRemoteAction =
  | ({ readonly action: 'dropStash' } & GitGraphStashTarget)
  | ({ readonly action: 'branchFromStash'; readonly branch: string } & GitGraphStashTarget)
  | ({ readonly action: 'applyStash' | 'popStash'; readonly reinstateIndex: boolean } & GitGraphStashTarget)
  | { readonly action: 'pushStash'; readonly message: string; readonly includeUntracked: boolean }
  | ({ readonly action: 'cherryPick'; readonly recordOrigin: boolean; readonly noCommit: boolean; readonly parentIndex: number } & GitGraphReplayTarget)
  | ({ readonly action: 'revert'; readonly parentIndex: number } & GitGraphReplayTarget)
  | ({ readonly action: 'recoverReplay'; readonly kind: GitGraphReplayKind; readonly step: 'continue' | 'skip' | 'abort' } & GitGraphReplayTarget)
  | ({ readonly action: 'merge'; readonly createNewCommit: boolean; readonly squash: boolean; readonly noCommit: boolean } & GitGraphMergeTarget)
  | ({ readonly action: 'continueMerge' | 'abortMerge'; readonly mergeHead: string } & GitGraphMergeDestination)
  | ({ readonly action: 'pullBranch'; readonly createNewCommit: boolean; readonly squash: boolean } & GitGraphPullTarget)
  | { readonly action: 'pushBranch'; readonly branch: string; readonly expectedLocalHash: string; readonly remotes: readonly string[]; readonly setUpstream: boolean }
  | ({ readonly action: 'fetchBranch'; readonly force: boolean } & GitGraphFetchBranchTarget)
  | { readonly action: 'list' }
  | { readonly action: 'add'; readonly remote: GitGraphRemoteConfig; readonly fetch: boolean }
  | { readonly action: 'edit'; readonly previous: GitGraphRemoteConfig; readonly remote: GitGraphRemoteConfig }
  | { readonly action: 'remove' | 'prune'; readonly name: string }
  | { readonly action: 'fetch'; readonly name: string | null; readonly prune: boolean; readonly pruneTags: boolean }

export interface GitGraphCommitTarget {
  readonly hash: string
}

export interface GitGraphCheckoutRequest {
  readonly ref: string
}

/** Verified state after a local checkout; `alreadyCurrent` means no switch ran. */
export interface GitGraphCheckoutResult {
  readonly ref: string
  /** Short local branch name, matching the ref suffix. */
  readonly branch: string
  /** Current full HEAD commit after verification. */
  readonly head: string
  readonly alreadyCurrent: boolean
}

/**
 * Return the short name for an exact remote-tracking ref, or null when the ref
 * is outside `refs/remotes/` or is not a valid, non-option-like ref name. The
 * Host still verifies that the ref exists and is direct; this keeps a write
 * request inside the tracking namespace before a process starts.
 */
export function remoteTrackingNameFromRef(ref: string): string | null {
  if (!ref.startsWith('refs/remotes/')) return null
  const name = ref.slice('refs/remotes/'.length)
  if (name.length === 0 || name === '@' || /[\u0000-\u0020\u007f~^:?*[\\]/u.test(name)
    || name.includes('//') || name.includes('..') || name.includes('@{')) return null
  for (const component of name.split('/')) {
    if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock')) return null
  }
  return name
}

/** Translate a short local branch name into its exact full ref. */
export function localBranchRefFromName(name: string): string | null {
  if (name.length === 0) return null
  const ref = `refs/heads/${name}`
  return localBranchNameFromRef(ref) === name ? ref : null
}

/**
 * Return the exact short name for a full tag ref, or null when it is not a
 * syntactically valid ref under refs/tags. Tag names are otherwise preserved
 * byte for byte, including Unicode and slashes; an option-like leading dash is
 * rejected so it can never become a command-line option.
 */
export function tagNameFromRef(ref: string): string | null {
  if (!ref.startsWith('refs/tags/')) return null
  const name = ref.slice('refs/tags/'.length)
  if (name.length === 0 || name.startsWith('-') || name.endsWith('.')
    || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
    || name.includes('//') || name.includes('..') || name.includes('@{')) return null
  for (const component of name.split('/')) {
    if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock')) return null
  }
  return name
}

/** Translate a short tag name into its exact full ref. */
export function tagRefFromName(name: string): string | null {
  if (name.length === 0) return null
  const ref = `refs/tags/${name}`
  return tagNameFromRef(ref) === name ? ref : null
}

/**
 * Create one local branch at an exact commit through an explicit confirmation.
 * No other ref, the index or the working tree is touched unless `checkout` is
 * true; that path uses the same guarded switch as existing-branch checkout.
 */
export interface GitGraphCreateBranchRequest {
  /** Exact full 40- or 64-character commit hash shown in the confirmation. */
  readonly commitHash: string
  /** Short local branch name to create. An existing name is never replaced. */
  readonly branchName: string
  /** Switch to the new branch after creating it. */
  readonly checkout: boolean
}

/** Git state read back after creating (and optionally checking out) the ref. */
export interface GitGraphCreateBranchResult {
  /** Exact `refs/heads/...` ref Git created. */
  readonly ref: string
  /** Short local branch name, matching the ref suffix. */
  readonly branch: string
  /** Actual commit the new local ref points to after the write. */
  readonly commitHash: string
  /** Actual HEAD commit after the operation; null when HEAD is unborn. */
  readonly head: string | null
  /** Whether checkout was requested for this create. */
  readonly checkout: boolean
  /** Whether HEAD is actually on the new branch after the operation. */
  readonly checkedOut: boolean
}

/**
 * Create one tag at an exact commit. Annotated tags carry a verbatim message;
 * lightweight tags create only the ref. No existing tag is replaced.
 */
export interface GitGraphAddTagRequest {
  /** Exact full 40- or 64-character commit hash shown in the confirmation. */
  readonly commitHash: string
  /** Exact tag name, preserved byte for byte in refs/tags. */
  readonly tagName: string
  readonly annotated: boolean
  /** Annotated tag message, preserved verbatim; omitted for lightweight tags. */
  readonly message?: string
  /** Set only after the user explicitly confirms replacing an existing tag. */
  readonly force?: boolean
  /**
   * Object stored directly in refs/tags when the overwrite confirmation was
   * shown. Required with `force` so a moved or retargeted tag is never replaced.
   */
  readonly expectedObjectHash?: string
}

/** State read back from Git after creating the tag ref. */
export interface GitGraphAddTagResult {
  /** Exact `refs/tags/...` ref Git created. */
  readonly ref: string
  /** Short tag name, matching the ref suffix. */
  readonly name: string
  /** Annotated tag object hash, or the target commit for a lightweight tag. */
  readonly objectHash: string
  /** Fully dereferenced commit the tag points at after the write. */
  readonly targetHash: string
  readonly annotated: boolean
}

/**
 * Push exactly one existing tag ref to explicitly selected configured remotes.
 * The Host pins the checked tag object as the source and uses the complete tag
 * ref as the destination. A same-named branch cannot be substituted.
 */
export interface GitGraphDeleteTagRequest {
  readonly ref: string
  readonly objectHash: string
  readonly remote: string | null
}
export interface GitGraphDeleteTagResult { readonly ref: string }
export interface GitGraphArchiveTagRequest {
  readonly ref: string
  readonly objectHash: string
  readonly format: 'zip' | 'tar'
}
export interface GitGraphArchiveTagResult { readonly base64: string }

export interface GitGraphPushTagRequest {
  readonly ref: string
  /** Object observed in refs/tags when the action was confirmed. */
  readonly objectHash: string
  /** Configured remote names, never URLs or command options. */
  readonly remotes: readonly string[]
}

export interface GitGraphPushTagRemoteResult {
  readonly remote: string
  readonly ok: boolean
  /** Sanitized Git reason on failure; null on success. */
  readonly reason: string | null
}

export interface GitGraphPushTagResult {
  readonly ref: string
  readonly name: string
  /** Object actually pushed; read back from Git before the pushes. */
  readonly objectHash: string
  readonly remotes: readonly GitGraphPushTagRemoteResult[]
}

/** Upper bound on remotes attempted for one confirmed tag push. */
export const MAX_PUSH_TAG_REMOTES = 32

/** Repository-bound defaults exposed by the metadata read for tag dialogs. */
export type GitGraphTagDialogType = 'annotated' | 'lightweight'

export interface GitGraphTagConfig {
  readonly dialogAddTagPushToRemote: boolean
  readonly dialogAddTagType: GitGraphTagDialogType
  /** True means annotated tags use `git tag -s` and the repository's signer. */
  readonly signTags: boolean
  /** Effective `remote.pushDefault`, or null when unset or unavailable. */
  readonly pushDefault: string | null
}

/**
 * Rename one direct local branch. The old ref and its observed tip are pinned
 * so a moved or removed branch is never renamed from stale confirmation data.
 */
export interface GitGraphRenameBranchRequest {
  /** Exact old `refs/heads/...` ref shown in the confirmation. */
  readonly ref: string
  /** Tip observed when the confirmation opened. */
  readonly expectedHash: string
  /** Exact short local branch name to move to. */
  readonly newBranchName: string
}

/** State Git actually produced after renaming a local branch. */
export interface GitGraphRenameBranchResult {
  readonly oldRef: string
  /** Exact new `refs/heads/...` ref. */
  readonly ref: string
  readonly branch: string
  /** Actual tip of the renamed branch. */
  readonly commitHash: string
  /** Actual HEAD commit after the rename; null when HEAD is unborn. */
  readonly head: string | null
  /** Whether the source branch was checked out in this worktree. */
  readonly wasCurrent: boolean
  /** Actual upstream preserved by Git, never inferred from the request. */
  readonly upstream: string | null
}

/**
 * Check out one remote-tracking branch into a local branch. `create` never
 * replaces an existing local branch or its upstream; `existing` explicitly
 * switches to that branch without changing its upstream.
 */
export interface GitGraphTrackingCheckoutRequest {
  /** Exact `refs/remotes/...` ref shown in the current snapshot. */
  readonly ref: string
  /** Short local branch name to create, or the exact existing branch to use. */
  readonly localBranch: string
  /** Tip observed when the confirmation opened; a moved ref is rejected. */
  readonly expectedHash: string
  readonly mode: 'create' | 'existing'
}

/** State Git actually produced after a tracking checkout. */
export interface GitGraphTrackingCheckoutResult {
  readonly ref: string
  readonly remoteHash: string
  readonly branch: string
  /** Current full HEAD commit after verification. */
  readonly head: string
  /** Short upstream name such as `origin/feature`; null for an existing branch without one. */
  readonly upstream: string | null
  readonly alreadyCurrent: boolean
  /** False when an interrupted create was recovered without creating a second branch. */
  readonly created: boolean
}

/* ------------------------------------------------------------------ *
 * On-demand detail protocol DTOs (readCommit / readFile / compare).
 * These are loaded per request and never embedded in the graph snapshot.
 * ------------------------------------------------------------------ */

/** Request body for `gitGraph/readCommit`. */
export interface GitGraphCommitRequest {
  readonly hash: string
  /** Relation-only read for hover/location; skips body and file inventory. */
  readonly relationsOnly?: boolean
}

/** Content read from one version of a file. */
export interface GitGraphFileContent {
  readonly hash: string
  readonly path: string
  /** `text` when the bytes decoded cleanly, `binary` otherwise. */
  readonly kind: 'text' | 'binary'
  /** Decoded content; `null` for binary files. */
  readonly text: string | null
  /** Byte size of the raw blob. */
  readonly size: number
  /** True when the blob exceeded the configured per-file size cap. */
  readonly truncated: boolean
}

/** Request body for `gitGraph/readFile`. */
export interface GitGraphFileRequest {
  readonly hash: string
  readonly path: string
}

/** One rendered line inside a file diff hunk. */
export interface GitGraphDiffLine {
  readonly type: 'context' | 'added' | 'removed'
  /** Line content without the leading +/-/space marker. */
  readonly content: string
  /** Line number in the base version (null for pure-added lines). */
  readonly oldLine: number | null
  /** Line number in the new version (null for pure-removed lines). */
  readonly newLine: number | null
}

export interface GitGraphDiffHunk {
  readonly header: string
  readonly lines: GitGraphDiffLine[]
}

/**
 * Per-file change between a base and target commit. A request without an
 * explicit base compares the target with its first parent (empty tree for a
 * root commit), matching `loadCommitDetails`.
 */
export interface GitGraphFileDiff {
  readonly hash: string
  readonly path: string
  readonly oldPath: string
  readonly status: GitGraphFileChange['type']
  /** True when Git reports binary content rather than a textual patch. */
  readonly binary: boolean
  readonly additions: number
  readonly deletions: number
  readonly hunks: GitGraphDiffHunk[]
}

/** Request body for `gitGraph/readFileDiff`. */
export interface GitGraphFileDiffRequest {
  readonly whitespace?: import('./workspace-contract.ts').SpaceMode
  readonly contextLines?: number
  readonly hash: string
  readonly path: string
  /** Explicit comparison base; omitted for the target commit's own changes. */
  readonly baseHash?: string
}

/** The list of files changed in the working tree relative to HEAD (or empty tree). */
export interface GitGraphWorkingTreeChanges {
  readonly changes: GitGraphFileChange[]
}

/** Request body for `gitGraph/readWorkingTreeFile`: diff one file vs the working tree. */
export interface GitGraphWorkingTreeFileRequest {
  readonly whitespace?: import('./workspace-contract.ts').SpaceMode
  readonly contextLines?: number
  readonly path: string
  /** Optional historical baseline; omitted keeps the HEAD/empty-tree behavior. */
  readonly baseHash?: string
  /** Rename source from the same inventory, used for exact pathspecs. */
  readonly oldPath?: string
}

/** Exact commit relation facts returned inside commit details. */
export interface GitGraphCommitInspection {
  readonly hash: string
  readonly commit: GitGraphCommit
  /** Target, direct parents, and direct children (deduplicated). */
  readonly rows: GitGraphCommit[]
  readonly parents: string[]
  readonly children: string[]
  /** True when the commit is, or is an ancestor of, HEAD. */
  readonly head: boolean
  readonly branches: string[]
  readonly tags: string[]
  readonly stashes: string[]
  /** The commit sits on a shallow boundary whose parent objects are absent. */
  readonly shallow: boolean
  /** Relations were resolved from a complete bounded topology walk. */
  readonly complete: boolean
  /** The object exists but no current branch/tag/HEAD/stash contains it. */
  readonly unreachable: boolean
}

/** File-change comparison between two commits (left → right). */
export interface GitGraphCompareResult {
  readonly baseHash: string
  readonly targetHash: string
  readonly changes: GitGraphFileChange[]
}

/** Request body for `gitGraph/compare`. */
export interface GitGraphCompareRequest {
  readonly baseHash: string
  readonly targetHash: string
}

/** Repository-level read-only metadata requested on demand (not per commit). */
export interface GitGraphMetadata {
  readonly tags: GitGraphTag[]
  readonly stashes: GitGraphStash[]
  /** Effective repository Git configuration used only by the Tag dialogs. */
  readonly config: GitGraphTagConfig
}

/** Avatar reads are bound to actual commit authors in the current workspace. */
export const MAX_AVATAR_BATCH = 24
export interface GitGraphAvatarRequest {
  readonly hashes: string[]
  readonly source: 'auto' | 'gravatar'
}
export interface GitGraphAvatar {
  readonly email: string
  /** Only bounded raster data URLs are sent; null keeps the local initials. */
  readonly image: string | null
  /** `host` is the repository's own Git service (Gitea/Gogs avatar endpoint). */
  readonly provider: 'github' | 'gravatar' | 'host' | null
  /** At least one provider was temporarily unavailable and no fallback succeeded. */
  readonly unavailable: boolean
}
export interface GitGraphAvatarResult {
  readonly avatars: GitGraphAvatar[]
}
