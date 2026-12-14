function invalid() {
    throw new Error('Invalid Git workspace message');
}
function record(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x))
        invalid();
    return x;
}
function shape(fields) {
    return (value) => {
        const x = record(value);
        if (Object.keys(x).some((k) => !Object.hasOwn(fields, k)))
            invalid();
        const result = {};
        for (const k in fields)
            result[k] = fields[k](x[k]);
        return result;
    };
}
const str = (x) => (typeof x === 'string' && !x.includes('\0') ? x : invalid());
const bool = (x) => (typeof x === 'boolean' ? x : invalid());
const num = (x) => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : invalid());
const hash = (x) => (/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(str(x)) ? str(x) : invalid());
const list = (parse) => (x) => Array.isArray(x) ? x.map(parse) : invalid();
function variant(action, fields) {
    return shape({ action: (x) => (x === action ? action : invalid()), ...fields });
}
const file = { hash, path: str };
const inputs = {
    sync: variant('sync', {}),
    blame: variant('blame', { ...file, start: num }),
    image: variant('image', { hash: (x) => (x === 'WORKTREE' ? x : hash(x)), path: str }),
    inspect: variant('inspect', { branch: str, hash }),
    delete: variant('delete', { branch: str, hash, token: hash, force: bool }),
    preview: variant('preview', file),
    restore: variant('restore', { ...file, token: hash }),
    undo: variant('undo', { path: str, token: hash }),
    status: variant('status', {}),
    patch: variant('patch', { path: str, staged: bool }),
    stage: variant('stage', { paths: list(str), staged: bool, token: hash }),
    commit: variant('commit', { message: str, amend: bool, token: hash }),
};
const change = shape({ path: str, oldPath: str, index: str, work: str, conflict: bool });
const outputs = {
    sync: variant('sync', { upstream: str, ahead: num, behind: num, known: bool }),
    blame: variant('blame', {
        lines: list(shape({ hash, author: str, date: num, summary: str, text: str, line: num })),
    }),
    image: variant('image', { url: str, bytes: num }),
    inspect: variant('inspect', { count: num, token: hash }),
    preview: variant('preview', { patch: str, token: hash, exists: bool }),
    restored: variant('restored', { token: hash }),
    status: variant('status', {
        branch: str,
        head: str,
        message: str,
        token: hash,
        changes: list(change),
        undos: list(shape({ path: str, token: hash })),
    }),
    patch: variant('patch', { patch: str }),
    done: variant('done', {}),
};
function parse(schemas, value) {
    const key = str(record(value).action);
    if (!Object.hasOwn(schemas, key))
        invalid();
    return schemas[key](value);
}
export const workspaceInput = { parse: (x) => parse(inputs, x) };
export const workspaceResult = { parse: (x) => parse(outputs, x) };
export const spaces = ['amount', 'all', 'eol', 'cr'];
export function parseSpace(value) {
    return spaces.find((s) => s === value) ?? invalid();
}
