// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { zh } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS } from '../src/client/settings.ts'
import * as settings from '../src/client/settings.ts'
import type {
  GitGraphCommit, GitGraphCommitDetails, GitGraphCompareRequest, GitGraphCompareResult,
  GitGraphFileChange, GitGraphFileDiff, GitGraphQuery, GitGraphRepositories, GitGraphSnapshot,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>
const H = (char: string) => char.repeat(40)
const M = H('a')
const F = H('b')
const P = H('c')
const DATE = '2024-01-01T00:00:00.000Z'

const file = (type: GitGraphFileChange['type'], oldPath: string, newPath: string): GitGraphFileChange =>
  ({ type, oldPath, newPath, additions: 1, deletions: 0 })

const COMMIT_FILES: readonly GitGraphFileChange[] = [
  file('M', 'src/a.ts', 'src/a.ts'),
  file('R', 'src/old.ts', 'lib/new.ts'),
  file('A', 'src/shared.ts', 'src/shared.ts'),
  file('A', 'lib/shared.ts', 'lib/shared.ts'),
]
const OTHER_FILES: readonly GitGraphFileChange[] = [file('M', 'other.ts', 'other.ts')]
const ROOT_FILES: readonly GitGraphFileChange[] = [file('A', 'root.ts', 'root.ts')]

const COMMITS: readonly GitGraphCommit[] = [
  { hash: M, parents: [P], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Commit work', isHead: true, refs: [{ kind: 'head', name: 'main' }] },
  { hash: F, parents: [P], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Other work', isHead: false, refs: [] },
  { hash: P, parents: [], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Root', isHead: false, refs: [] },
]
const SNAPSHOT: GitGraphSnapshot = {
  path: '/repo', state: 'ready', branch: 'main', head: M, remotes: [],
  branches: [{ name: 'main', hash: M, kind: 'local', isCurrent: true }],
  workingTree: { changed: false, summary: '' }, commits: [...COMMITS], hasMore: false, searchTruncated: false,
}
const REPOSITORIES: GitGraphRepositories = { workspace: '/repo', main: '/repo', repositories: [{ id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false }] }

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (zh as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as unknown as ViewProps['t']
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const unused = async (): Promise<never> => { throw new Error('unexpected reader call') }

function detailsFor(hash: string): GitGraphCommitDetails {
  const commit = COMMITS.find(entry => entry.hash === hash)!
  const fileChanges = hash === M ? COMMIT_FILES : hash === F ? OTHER_FILES : ROOT_FILES
  return {
    hash, parents: commit.parents, author: 'Ada', authorEmail: 'ada@example.com',
    committer: 'Ada', committerEmail: 'ada@example.com',
    timestamps: { authorDate: DATE, committerDate: DATE }, signature: null, body: '', fileChanges: [...fileChanges],
  }
}

function diffFor(request: { hash: string; path: string }): GitGraphFileDiff {
  return {
    hash: request.hash, path: request.path, oldPath: request.path, status: 'M', binary: false,
    additions: 1, deletions: 0,
    hunks: [{ header: '@@ -1 +1 @@ example', lines: [{ type: 'added', content: 'added', oldLine: null, newLine: 1 }] }],
  }
}

class ResizeObserverStub {
  constructor(_callback: ResizeObserverCallback) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

interface PendingCompare extends GitGraphCompareRequest {
  readonly resolve: (result: RemoteResult<GitGraphCompareResult>) => void
  resolved: boolean
}

interface Harness {
  readonly props: () => ViewProps
  readonly pending: PendingCompare[]
}

function harness(): Harness {
  const pending: PendingCompare[] = []
  const props = (): ViewProps => {
    const readers: Readers = {
      avatars: async () => ok({ avatars: [] }),
      read: async (_request: GitGraphQuery) => ok(SNAPSHOT),
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused,
      readFileDiff: async request => ok(diffFor(request)),
      readWorkingTree: unused,
      readWorkingTreeFile: unused,
      metadata: async () => ok({ tags: [], stashes: [], config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null } }),
      compare: request => new Promise<RemoteResult<GitGraphCompareResult>>(resolve => {
        pending.push({ ...request, resolve, resolved: false })
      }),
      checkout: unused,
    }
    return { sessionId: 'session', t, repositories: async () => ok(REPOSITORIES), forRepository: () => readers } as unknown as ViewProps
  }
  return { props, pending }
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  vi.spyOn(settings, 'withFileReviewWrite').mockImplementation(async callback => callback())
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({ ...DEFAULT_DISPLAY_SETTINGS, showAvatars: false }))
})

afterEach(() => {
  act(() => { root.unmount() })
  host.remove()
  window.localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle(): Promise<void> {
  for (let index = 0; index < 10; index += 1) await act(async () => { await Promise.resolve() })
}

const required = <T extends Element>(value: T | null): T => {
  if (value === null) throw new Error('missing test element')
  return value
}
const buttonByText = (scope: ParentNode, text: string): HTMLButtonElement =>
  required([...scope.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === text) ?? null)
const click = async (target: Element): Promise<void> => {
  act(() => { (target as HTMLElement).click() })
  await settle()
}
const commitPanel = (): HTMLElement => required(host.querySelector<HTMLElement>('aside[aria-label="提交详情"]'))
const comparePanel = (): HTMLElement | null => host.querySelector<HTMLElement>('[data-compare-panel]')
const reviewToggle = (scope: ParentNode): HTMLButtonElement => required(scope.querySelector<HTMLButtonElement>('[data-file-review-toggle]'))
const reviewCount = (scope: ParentNode): string | undefined => scope.querySelector<HTMLElement>('[data-file-review-count]')?.textContent?.trim()
const fileRow = (scope: ParentNode, path: string): HTMLButtonElement =>
  required(scope.querySelector<HTMLButtonElement>(`[data-graph-file="${path}"]`))
const reviewStatus = (scope: ParentNode, path: string): string | null => fileRow(scope, path).getAttribute('data-file-review')

async function resolveCompare(view: Harness, baseHash: string): Promise<void> {
  const target = view.pending.find(candidate => candidate.baseHash === baseHash && !candidate.resolved)
  if (target === undefined) throw new Error(`missing comparison request for ${baseHash}`)
  target.resolved = true
  act(() => {
    target.resolve(ok({ baseHash: target.baseHash, targetHash: target.targetHash, changes: [...COMMIT_FILES] }))
  })
  await settle()
}

describe('file review in commit details', () => {
  it('keeps navigation in filtered results and waits for explicit review in unread mode', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    const panel = commitPanel()
    const search = required(panel.querySelector<HTMLInputElement>('input[type="search"]'))
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(search, 'src/')
      search.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await settle()
    expect(panel.querySelectorAll('[data-graph-file]')).toHaveLength(3)
    expect(fileRow(panel, 'lib/new.ts').textContent).toContain('src/old.ts')
    await click(reviewToggle(panel))
    await click(buttonByText(panel, '仅看未阅'))
    await click(fileRow(panel, 'src/a.ts'))
    expect(reviewCount(panel)).toBe('已阅 0/4')
    const next = () => required(panel.querySelector<HTMLButtonElement>('button[aria-label="下一个文件"]'))
    await click(next())
    expect(fileRow(panel, 'src/shared.ts').getAttribute('aria-current')).toBe('true')
    expect(next().disabled).toBe(true)
    await click(required(panel.querySelector('.gg-nav input')))
    expect(reviewCount(panel)).toBe('已阅 1/4')
    expect(panel.querySelectorAll('[data-graph-file]')).toHaveLength(2)
    await click(reviewToggle(panel))
  })

  it('marks files when opened, allows undo, restores progress and ends on the last file', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()

    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBeNull()
    await click(fileRow(commitPanel(), 'src/a.ts'))
    expect(host.querySelector('[data-file-viewer]')).not.toBeNull()
    const header = required(commitPanel().querySelector('.dsh-git-graph-hunk-header'))
    expect(header.firstElementChild?.textContent).toBe('@@ -1 +1 @@')
    expect(header.children[1]?.textContent).toBe(' example')
    expect(header.getAttribute('title')).toBe('@@ -1 +1 @@ example')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBeNull()

    await click(reviewToggle(commitPanel()))
    expect(reviewToggle(commitPanel()).hasAttribute('aria-pressed')).toBe(false)
    expect(reviewCount(commitPanel())).toBe('已阅 0/4')
    expect(commitPanel().querySelectorAll('[data-file-review="pending"][data-graph-file]')).toHaveLength(4)
    const checkbox = required(commitPanel().querySelector<HTMLInputElement>('.gg-nav input[type="checkbox"]'))
    expect(checkbox.checked).toBe(false)
    await click(checkbox)
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    await click(checkbox)
    expect(reviewCount(commitPanel())).toBe('已阅 0/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('pending')

    await click(fileRow(commitPanel(), 'src/a.ts'))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')
    act(() => { fileRow(commitPanel(), 'src/a.ts').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })) })
    const undo = required(host.querySelector<HTMLButtonElement>('[data-file-action="review"]'))
    expect(undo.textContent).toBe('标记为未阅')
    await click(undo)
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('pending')
    await click(fileRow(commitPanel(), 'src/a.ts'))

    await click(buttonByText(commitPanel(), '列表'))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')
    await click(buttonByText(commitPanel(), '树'))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')

    await click(required(host.querySelector(`[data-commit-hash="${F}"]`)))
    expect(reviewCount(commitPanel())).toBeUndefined()
    expect(commitPanel().querySelector('[data-file-review]')).toBeNull()
    await click(required(host.querySelector(`[data-commit-hash="${M}"]`)))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')

    expect(reviewToggle(commitPanel()).getAttribute('aria-label')).toBe('结束审阅')
    await click(reviewToggle(commitPanel()))
    expect(reviewCount(commitPanel())).toBeUndefined()
    expect(commitPanel().querySelector('[data-file-review]')).toBeNull()
    expect(reviewToggle(commitPanel()).getAttribute('aria-label')).toBe('开始审阅')

    await click(reviewToggle(commitPanel()))
    expect(reviewCount(commitPanel())).toBe('已阅 0/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('pending')
    await click(fileRow(commitPanel(), 'src/a.ts'))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')

    act(() => { root.unmount() })
    root = createRoot(host)
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')
    for (const path of ['lib/new.ts', 'src/shared.ts', 'lib/shared.ts']) await click(fileRow(commitPanel(), path))
    expect(reviewToggle(commitPanel()).getAttribute('aria-label')).toBe('开始审阅')
    expect(commitPanel().querySelector('[data-file-review]')).toBeNull()
  })
})

describe('file review in commit comparisons', () => {
  it('keeps the same hash pair separate from commit review and ignores stale base responses', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()

    await click(reviewToggle(commitPanel()))
    await click(fileRow(commitPanel(), 'src/a.ts'))
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')

    await click(buttonByText(commitPanel(), '比较提交…'))
    expect(comparePanel()).not.toBeNull()
    expect(comparePanel()?.querySelector('[data-file-review-controls]')).toBeNull()

    const select = required(comparePanel()?.querySelector<HTMLSelectElement>('select[aria-label="比较基准提交"]') ?? null)
    act(() => {
      select.value = P
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()

    // The new base replies first; the superseded default base must not replace it.
    await resolveCompare(view, P)
    await resolveCompare(view, F)
    expect(reviewCount(comparePanel() ?? host)).toBeUndefined()
    expect(reviewToggle(comparePanel() ?? host).getAttribute('aria-label')).toBe('开始审阅')
    await click(reviewToggle(comparePanel() ?? host))
    expect(reviewCount(comparePanel() ?? host)).toBe('已阅 0/4')
    expect(reviewStatus(comparePanel() ?? host, 'src/a.ts')).toBe('pending')
    await click(fileRow(comparePanel() ?? host, 'src/a.ts'))
    expect(reviewCount(comparePanel() ?? host)).toBe('已阅 1/4')

    // Changing base removes the previous range immediately, before its reply.
    act(() => {
      select.value = F
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    expect(comparePanel()?.querySelector('[data-file-review-controls]')).toBeNull()
    expect(comparePanel()?.querySelector('[data-file-review]')).toBeNull()
    await resolveCompare(view, F)
    expect(reviewToggle(comparePanel() ?? host).getAttribute('aria-label')).toBe('开始审阅')

    // Returning to the pair restores exactly the comparison record.
    act(() => {
      select.value = P
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await settle()
    expect(comparePanel()?.querySelector('[data-file-review-controls]')).toBeNull()
    await resolveCompare(view, P)
    expect(reviewCount(comparePanel() ?? host)).toBe('已阅 1/4')
    expect(reviewStatus(comparePanel() ?? host, 'src/a.ts')).toBe('reviewed')

    await click(reviewToggle(comparePanel() ?? host))
    expect(reviewCount(comparePanel() ?? host)).toBeUndefined()
    expect(comparePanel()?.querySelector('[data-file-review]')).toBeNull()

    await click(buttonByText(comparePanel() ?? host, '关闭'))
    expect(comparePanel()).toBeNull()
    // Ending the comparison review leaves the commit review untouched.
    expect(reviewCount(commitPanel())).toBe('已阅 1/4')
    expect(reviewStatus(commitPanel(), 'src/a.ts')).toBe('reviewed')
  })
})
