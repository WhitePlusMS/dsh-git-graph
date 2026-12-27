/** Cross-field rules shared by both graph snapshot decoders. */
export function validGitGraphSnapshot(snapshot) {
    if (snapshot.state === 'not-git') {
        return snapshot.head === null && snapshot.branch === null && snapshot.remotes.length === 0
            && snapshot.branches.length === 0 && snapshot.commits.length === 0 && !snapshot.workingTree.changed
            && !snapshot.hasMore && !snapshot.searchTruncated && snapshot.focus === undefined;
    }
    if (snapshot.state === 'empty' && (snapshot.commits.length !== 0 || snapshot.hasMore))
        return false;
    const branches = new Set();
    for (const branch of snapshot.branches) {
        const ref = branchRef(branch);
        if (branches.has(ref) || (branch.isCurrent && (branch.kind !== 'local' || branch.name !== snapshot.branch || branch.hash !== snapshot.head)))
            return false;
        branches.add(ref);
    }
    const commits = new Set();
    for (const commit of snapshot.commits) {
        if (commits.has(commit.hash) || commit.isHead !== (commit.hash === snapshot.head))
            return false;
        commits.add(commit.hash);
    }
    return true;
}
export const MAX_REPOSITORY_SCAN_DEPTH = 5;
export const MAX_ADDED_REPOSITORIES = 100;
export const MAX_REPOSITORY_PATH_LENGTH = 1024;
/** One relative repository path, independent of the host platform separator. */
export function isRepositoryPath(path) {
    if (path.length === 0 || path.length > MAX_REPOSITORY_PATH_LENGTH)
        return false;
    if (path.includes('\\') || path.includes('\u0000') || path.startsWith('/') || /^[A-Za-z]:/u.test(path))
        return false;
    return !path.split('/').some(part => part === '' || part === '.' || part === '..');
}
/** Normalize one user-entered workspace-relative path, or reject it. */
export function normalizeRepositoryPath(value) {
    const path = value.trim().replace(/\\/gu, '/');
    return isRepositoryPath(path) ? path : null;
}
export function repositoryId(kind, path) {
    return `${kind === 'submodule' ? 'sub' : 'ws'}:${path}`;
}
export function isRepositoryId(id) {
    return parseRepositoryId(id) !== null || directoryRepository(id) !== null;
}
/** Only a Host-matched directory key can scope an existing repository identifier. */
export function directoryRepository(id) {
    const match = /^dir:([a-f0-9]{64}):([\s\S]+)$/u.exec(id);
    if (!match)
        return null;
    const local = match[2];
    if (local !== 'main' && !parseRepositoryId(local))
        return null;
    return { key: match[1], local: local === 'main' ? null : local };
}
export function parseRepositoryId(id) {
    if (id.startsWith('sub:')) {
        const path = id.slice(4);
        return isRepositoryPath(path) ? { kind: 'submodule', path } : null;
    }
    if (id.startsWith('ws:')) {
        const path = id.slice(3);
        return isRepositoryPath(path) ? { kind: 'workspace', path } : null;
    }
    return null;
}
/** A persisted ignore slot can also name the session's main repository. */
export function repositoryIgnoreKey(id) {
    return id ?? 'main';
}
/** Sentinel hash for the actual on-disk working-tree side of a comparison. */
export const WORKTREE_HASH = 'WORKTREE';
/** Upper bound for persisted graph metadata in one tool result. */
export const MAX_COMMITS = 2000;
/** Search resource budget, independent of the number of matches displayed. */
export const MAX_SEARCH_COMMITS = MAX_COMMITS;
/** Upper bound on exact branch names accepted in one query. */
export const MAX_BRANCH_FILTER = 64;
export const COMMIT_HASH_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu;
/** Git's %gD supplies the full reflog selector when listing refs/stash. */
export function stashOrdinalFromSelector(selector) {
    const match = /^refs\/stash@\{(0|[1-9]\d*)\}$/u.exec(selector);
    if (!match)
        return null;
    const ordinal = Number(match[1]);
    return Number.isSafeInteger(ordinal) ? ordinal : null;
}
export function branchRef(branch) {
    return `refs/${branch.kind === 'local' ? 'heads' : 'remotes'}/${branch.name}`;
}
/**
 * Return the exact short name for a full local-branch ref, or null when the
 * ref is not a syntactically valid name under refs/heads, or uses an
 * option-like/ambiguous short name such as `-`, `@`, or exact uppercase `HEAD`. Git still
 * verifies that the ref exists and is direct; this guard keeps the write request
 * inside that namespace before any command or repository is selected.
 */
export function localBranchNameFromRef(ref) {
    if (!ref.startsWith('refs/heads/'))
        return null;
    const name = ref.slice('refs/heads/'.length);
    if (name.length === 0 || name.startsWith('-') || name === '@' || name === 'HEAD'
        || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
        || name.includes('//') || name.includes('..') || name.includes('@{'))
        return null;
    for (const component of name.split('/')) {
        if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
            return null;
    }
    return name;
}
/**
 * Return the short name for an exact remote-tracking ref, or null when the ref
 * is outside `refs/remotes/` or is not a valid, non-option-like ref name. The
 * Host still verifies that the ref exists and is direct; this keeps a write
 * request inside the tracking namespace before a process starts.
 */
export function remoteTrackingNameFromRef(ref) {
    if (!ref.startsWith('refs/remotes/'))
        return null;
    const name = ref.slice('refs/remotes/'.length);
    if (name.length === 0 || name === '@' || /[\u0000-\u0020\u007f~^:?*[\\]/u.test(name)
        || name.includes('//') || name.includes('..') || name.includes('@{'))
        return null;
    for (const component of name.split('/')) {
        if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
            return null;
    }
    return name;
}
/** Translate a short local branch name into its exact full ref. */
export function localBranchRefFromName(name) {
    if (name.length === 0)
        return null;
    const ref = `refs/heads/${name}`;
    return localBranchNameFromRef(ref) === name ? ref : null;
}
/**
 * Return the exact short name for a full tag ref, or null when it is not a
 * syntactically valid ref under refs/tags. Tag names are otherwise preserved
 * byte for byte, including Unicode and slashes; an option-like leading dash is
 * rejected so it can never become a command-line option.
 */
export function tagNameFromRef(ref) {
    if (!ref.startsWith('refs/tags/'))
        return null;
    const name = ref.slice('refs/tags/'.length);
    if (name.length === 0 || name.startsWith('-') || name.endsWith('.')
        || /[\u0000-\u0020\u007f~^:?*\[\\]/u.test(name)
        || name.includes('//') || name.includes('..') || name.includes('@{'))
        return null;
    for (const component of name.split('/')) {
        if (component.length === 0 || component.startsWith('.') || component.endsWith('.lock'))
            return null;
    }
    return name;
}
/** Translate a short tag name into its exact full ref. */
export function tagRefFromName(name) {
    if (name.length === 0)
        return null;
    const ref = `refs/tags/${name}`;
    return tagNameFromRef(ref) === name ? ref : null;
}
/** Upper bound on remotes attempted for one confirmed tag push. */
export const MAX_PUSH_TAG_REMOTES = 32;
/** Avatar reads are bound to actual commit authors in the current workspace. */
export const MAX_AVATAR_BATCH = 24;
