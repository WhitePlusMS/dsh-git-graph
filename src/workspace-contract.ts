type Parser<T> = (x: unknown) => T
function invalid(): never {
  throw new Error('Invalid Git workspace message')
}
function record(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) invalid()
  return x as Record<string, unknown>
}
function shape<T>(fields: { [K in keyof T]: Parser<T[K]> }): Parser<T> {
  return (value) => {
    const x = record(value)
    if (Object.keys(x).some((k) => !Object.hasOwn(fields, k))) invalid()
    const result = {} as T
    for (const k in fields) result[k] = fields[k](x[k])
    return result
  }
}
const str = (x: unknown) => (typeof x === 'string' && !x.includes('\0') ? x : invalid())
const bool = (x: unknown) => (typeof x === 'boolean' ? x : invalid())
const num = (x: unknown) => (typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : invalid())
const hash = (x: unknown) => (/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(str(x)) ? str(x) : invalid())
const list =
  <T>(parse: Parser<T>) =>
  (x: unknown) =>
    Array.isArray(x) ? x.map(parse) : invalid()
function variant<T extends string, F>(action: T, fields: { [K in keyof F]: Parser<F[K]> }) {
  return shape({ action: (x: unknown) => (x === action ? action : invalid()), ...fields })
}
const file = { hash, path: str }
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
}
const change = shape({ path: str, oldPath: str, index: str, work: str, conflict: bool })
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
}
function parse<T extends Record<string, Parser<unknown>>>(schemas: T, value: unknown): ReturnType<T[keyof T]> {
  const key = str(record(value).action)
  if (!Object.hasOwn(schemas, key)) invalid()
  return schemas[key]!(value) as ReturnType<T[keyof T]>
}
export type WorkspaceRequest = ReturnType<(typeof inputs)[keyof typeof inputs]>
export type WorkspaceResult = ReturnType<(typeof outputs)[keyof typeof outputs]>
export const workspaceInput = { parse: (x: unknown) => parse(inputs, x) }
export const workspaceResult = { parse: (x: unknown) => parse(outputs, x) }
export const spaces = ['amount', 'all', 'eol', 'cr'] as const
export type SpaceMode = (typeof spaces)[number]
export function parseSpace(value: unknown) {
  return spaces.find((s) => s === value) ?? invalid()
}
