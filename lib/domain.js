/** Sentinel hash for the actual on-disk working-tree side of a comparison. */
export const WORKTREE_HASH = 'WORKTREE';
/** Upper bound for persisted graph metadata in one tool result. */
export const MAX_COMMITS = 2000;
/** Search resource budget, independent of the number of matches displayed. */
export const MAX_SEARCH_COMMITS = MAX_COMMITS;
/** Upper bound on exact branch names accepted in one query. */
export const MAX_BRANCH_FILTER = 64;
export const COMMIT_HASH_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu;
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
/** Avatar reads are bound to actual commit authors in the current workspace. */
export const MAX_AVATAR_BATCH = 24;
