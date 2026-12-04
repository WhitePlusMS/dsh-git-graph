// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS, type GitGraphDisplaySettings } from '../src/client/settings.ts'
import type { GitGraphBranch, GitGraphCommit, GitGraphCommitDetails, GitGraphRepositories, GitGraphSnapshot } from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>
type Query = Parameters<Readers['read']>[0]

const HASH_A = 'a'.repeat(40)
const HASH_B = 'b'.repeat(40)
const DATE = '2024-01-01T00:00:00.000Z'

const BRANCHES: readonly GitGraphBranch[] = [
  { name: 'main', hash: HASH_A, kind: 'local', isCurrent: true },
  { name: 'origin/main', hash: HASH_A, kind: 'remote', isCurrent: false, aliases: ['origin/HEAD'] },
  { name: 'feature', hash: HASH_B, kind: 'local', isCurrent: false },
  { name: 'origin/feature', hash: HASH_B, kind: 'remote', isCurrent: false },
]

const COMMITS: readonly GitGraphCommit[] = [
  {
    hash: HASH_A, parents: [HASH_B], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'tip', isHead: true, refs: [
      { kind: 'head', name: 'main' }, { kind: 'remote', name: 'origin/main' },
      { kind: 'remote', name: 'origin/HEAD' }, { kind: 'tag', name: 'v1' },
    ],
  },
  {
    hash: HASH_B, parents: [], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'base', isHead: false, refs: [{ kind: 'head', name: 'feature' }, { kind: 'remote', name: 'origin/feature' }],
  },
]

const SNAPSHOT: GitGraphSnapshot = {
  path: '/repo',
  state: 'ready',
  branch: 'main',
  head: HASH_A,
  remotes: ['origin'],
  branches: [...BRANCHES],
  workingTree: { changed: false, summary: '' },
  commits: [...COMMITS],
  hasMore: false,
  searchTruncated: false,
}

const REPOSITORIES: GitGraphRepositories = { workspace: '/repo', main: '/repo', repositories: [{ id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false }] }

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as unknown as ViewProps['t']

function ok<T>(value: T): RemoteResult<T> {
  return { ok: true, value } as RemoteResult<T>
}

function detailsFor(hash: string): GitGraphCommitDetails {
  return {
    hash, parents: [], author: 'Ada', authorEmail: 'ada@example.com', committer: 'Ada', committerEmail: 'ada@example.com',
    timestamps: { authorDate: DATE, committerDate: DATE }, signature: null, body: '', fileChanges: [],
  }
}

const unused = async (): Promise<never> => { throw new Error('unexpected read') }

/** JSDOM has no layout engine; the resizer only needs a constructible observer. */
class ResizeObserverStub {
  constructor(_callback: ResizeObserverCallback) {}
  observe(_target: Element): void {}
  unobserve(_target: Element): void {}
  disconnect(): void {}
}

interface Harness {
  readonly props: () => ViewProps
  readonly requests: Query[]
}

function harness(getSnapshot: () => GitGraphSnapshot): Harness {
  const requests: Query[] = []
  const repositories = async (): Promise<RemoteResult<GitGraphRepositories>> => ok(REPOSITORIES)
  const props = (): ViewProps => {
    const readers: Readers = {
      avatars: async () => ok({ avatars: [] }),
      read: async request => {
        requests.push(request)
        const value = getSnapshot()
        if (!request.locate) return ok(value)
        const ref = request.branches?.[0]
        const branch = value.branches.find(item => `refs/${item.kind === 'local' ? 'heads' : 'remotes'}/${item.name}` === ref)
        return ok(ref === undefined ? value : { ...value, focus: { ref, tip: branch?.hash ?? null, search: '', glob: [] } })
      },
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused,
      readFileDiff: unused,
      readWorkingTree: unused,
      readWorkingTreeFile: unused,
      compare: unused,
      metadata: unused,
      checkout: unused,
    }
    return { sessionId: 'session', t, repositories, forRepository: () => readers } as unknown as ViewProps
  }
  return { props, requests }
}

let host: HTMLDivElement
let root: Root
let clipboardDescriptor: PropertyDescriptor | undefined

function setDisplaySettings(overrides: Partial<GitGraphDisplaySettings> = {}): void {
  window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({
    ...DEFAULT_DISPLAY_SETTINGS,
    showAvatars: false,
    combineReferences: true,
    ...overrides,
  }))
}

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  setDisplaySettings()
})

afterEach(() => {
  act(() => { root.unmount() })
  host.remove()
  window.localStorage.clear()
  if (clipboardDescriptor === undefined) Reflect.deleteProperty(navigator, 'clipboard')
  else Object.defineProperty(navigator, 'clipboard', clipboardDescriptor)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle(): Promise<void> {
  await act(async () => { await Promise.resolve() })
  await act(async () => { await Promise.resolve() })
}

async function settleTimer(): Promise<void> {
  await act(async () => { await new Promise<void>(resolve => setTimeout(resolve, 0)) })
}

function renderView(props: ViewProps): void {
  act(() => { root.render(<GitGraphView {...props} />) })
}

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
}

function required<T extends Element>(value: T | null): T {
  if (value === null) throw new Error('Required test element was not rendered')
  return value
}

function commitRow(hash: string): HTMLElement {
  return required(host.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`))
}

function refButton(hash: string, name: string): HTMLButtonElement {
  return required(commitRow(hash).querySelector<HTMLButtonElement>(`button[aria-label="Copy reference ${name}"]`))
}

function menu(): HTMLElement | null {
  return host.querySelector<HTMLElement>('[data-git-graph-context-menu]')
}

function menuItem(action: 'focus' | 'rename' | 'filter' | 'copy'): HTMLButtonElement {
  return required(menu()?.querySelector<HTMLButtonElement>(`[data-branch-action="${action}"]`) ?? null)
}

function openContextMenu(button: HTMLButtonElement, x = 40, y = 50): boolean {
  let allowed = false
  act(() => {
    allowed = button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }))
  })
  return allowed
}

function pressKey(key: string, shiftKey = false): KeyboardEvent {
  const target = document.activeElement instanceof HTMLElement ? document.activeElement : menu()
  if (target === null) throw new Error('No focused element for keyboard input')
  const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true })
  act(() => { target.dispatchEvent(event) })
  return event
}

function branchTrigger(): HTMLButtonElement {
  return required(host.querySelector<HTMLButtonElement>('[data-git-graph-branch-trigger]'))
}

describe('branch context menu', () => {
  it('separates merged local and remote targets and shows copy feedback', async () => {
    const writeText = vi.fn(async (_text: string) => undefined)
    stubClipboard(writeText)
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()

    const local = refButton(HASH_A, 'main')
    expect(openContextMenu(local, window.innerWidth - 1, window.innerHeight - 1)).toBe(false)
    const popup = required(menu())
    expect(popup.getAttribute('role')).toBe('menu')
    expect(popup.getAttribute('data-branch-kind')).toBe('local')
    expect(popup.getAttribute('data-branch-name')).toBe('main')
    expect(Number.parseFloat(popup.style.left)).toBeGreaterThanOrEqual(8)
    expect(Number.parseFloat(popup.style.left)).toBeLessThanOrEqual(window.innerWidth - 8)
    expect(Number.parseFloat(popup.style.top)).toBeGreaterThanOrEqual(8)
    expect(Number.parseFloat(popup.style.top)).toBeLessThanOrEqual(window.innerHeight - 8)
    expect(menuItem('focus').textContent).toBe(en['branch.focusAndLocate'])
    expect(writeText).not.toHaveBeenCalled()
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/heads/main'])

    const remote = refButton(HASH_A, 'origin/main')
    expect(openContextMenu(remote)).toBe(false)
    expect(menu()?.getAttribute('data-branch-kind')).toBe('remote')
    expect(menu()?.getAttribute('data-branch-name')).toBe('origin/main')
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/remotes/origin/main'])

    const remoteAgain = refButton(HASH_A, 'origin/main')
    expect(openContextMenu(remoteAgain)).toBe(false)
    expect(menu()?.getAttribute('data-branch-name')).toBe('origin/main')
    expect(writeText).not.toHaveBeenCalled()

    act(() => { menuItem('copy').click() })
    await settle()
    expect(writeText).toHaveBeenLastCalledWith('origin/main')
    expect(menu()).toBeNull()
    const notice = required(host.querySelector<HTMLElement>('[data-branch-copy-feedback]'))
    expect(notice.textContent).toContain(en['common.copied'])
    expect(notice.textContent).toContain('origin/main')
    expect(document.activeElement).toBe(remoteAgain)

    const details = required(host.querySelector<HTMLElement>(`aside[aria-label="${en['details.aria']}"]`))
    const detailRemote = required(details.querySelector<HTMLButtonElement>('button[aria-label="Copy reference origin/main"]'))
    expect(openContextMenu(detailRemote)).toBe(false)
    expect(menu()?.getAttribute('data-branch-kind')).toBe('remote')
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/remotes/origin/main'])
  })

  it('opens the plugin menu for a symbolic remote ref and focuses its actual target', async () => {
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const source = refButton(HASH_A, 'origin/HEAD')
    expect(openContextMenu(source)).toBe(false)
    expect(menu()?.getAttribute('data-branch-name')).toBe('origin/main')
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/remotes/origin/main'])
  })

  it('opens the exact inline branch with legacy saved alignment', async () => {
    window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({ referenceAlignment: 'graph' }))
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()

    const layer = required(host.querySelector<HTMLElement>('[data-commit-hash="' + HASH_A + '"]'))
    const local = required(layer.querySelector<HTMLButtonElement>('button[aria-label="Copy reference main"]'))
    expect(openContextMenu(local)).toBe(false)
    expect(menu()?.getAttribute('data-branch-name')).toBe('main')
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/heads/main'])
  })

  it('keeps tag and commit-row behavior outside branch right-click', async () => {
    const writeText = vi.fn(async (_text: string) => undefined)
    stubClipboard(writeText)
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()

    // A tag label suppresses the browser menu; without loaded tag metadata and
    // configured remotes there is no push action to show.
    const tag = required(commitRow(HASH_A).querySelector<HTMLButtonElement>('button[aria-label="Tag details: v1"]'))
    expect(openContextMenu(tag)).toBe(false)
    expect(menu()).toBeNull()
    expect(writeText).not.toHaveBeenCalled()

    const row = commitRow(HASH_A)
    expect(row.getAttribute('aria-pressed')).toBe('true')
    act(() => { row.click() })
    expect(row.getAttribute('aria-pressed')).toBe('false')
  })

  it('opens from Shift+F10 or the menu key, navigates, closes and restores focus', async () => {
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const source = refButton(HASH_A, 'main')
    act(() => { source.focus() })

    act(() => { source.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })) })
    expect(menu()).not.toBeNull()
    const first = menuItem('focus')
    const second = menuItem('rename')
    const last = menuItem('copy')
    expect(document.activeElement).toBe(first)

    pressKey('ArrowDown')
    expect(document.activeElement).toBe(second)
    expect(commitRow(HASH_A).getAttribute('aria-pressed')).toBe('true')
    pressKey('ArrowUp')
    expect(document.activeElement).toBe(first)
    pressKey('End')
    expect(document.activeElement).toBe(last)
    pressKey('ArrowUp')
    expect(document.activeElement).toBe(menuItem('filter'))
    pressKey('Home')
    expect(document.activeElement).toBe(first)

    const escape = pressKey('Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(source)

    act(() => { source.dispatchEvent(new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true, cancelable: true })) })
    expect(menu()).not.toBeNull()
    act(() => { document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })) })
    expect(menu()).toBeNull()

    act(() => { source.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })) })
    expect(menu()).not.toBeNull()
    const tab = pressKey('Tab')
    expect(tab.defaultPrevented).toBe(false)
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(source)

    act(() => { source.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })) })
    expect(menu()).not.toBeNull()
    const shiftTab = pressKey('Tab', true)
    expect(shiftTab.defaultPrevented).toBe(false)
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(source)
  })

  it('reports clipboard failure and still restores focus', async () => {
    const writeText = vi.fn(async (_text: string) => { throw new Error('denied') })
    stubClipboard(writeText)
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const source = refButton(HASH_A, 'main')
    expect(openContextMenu(source)).toBe(false)

    act(() => { menuItem('copy').click() })
    await settle()
    expect(writeText).toHaveBeenCalledWith('main')
    expect(menu()).toBeNull()
    const notice = required(host.querySelector<HTMLElement>('[data-branch-copy-feedback]'))
    expect(notice.textContent).toContain(en['common.copyFailed'])
    expect(notice.textContent).toContain('main')
    expect(document.activeElement).toBe(source)
  })

  it('closes copy immediately and keeps a newer menu open when clipboard finishes late', async () => {
    let finish!: () => void
    const writeText = vi.fn((_text: string) => new Promise<void>(resolve => { finish = resolve }))
    stubClipboard(writeText)
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()

    const first = refButton(HASH_A, 'main')
    expect(openContextMenu(first)).toBe(false)
    act(() => { menuItem('copy').click() })
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(first)

    const second = refButton(HASH_A, 'origin/main')
    expect(openContextMenu(second)).toBe(false)
    expect(menu()?.getAttribute('data-branch-name')).toBe('origin/main')
    const secondFocus = menuItem('focus')
    expect(document.activeElement).toBe(secondFocus)

    await act(async () => { finish(); await Promise.resolve() })
    expect(writeText).toHaveBeenCalledWith('main')
    expect(menu()?.getAttribute('data-branch-name')).toBe('origin/main')
    expect(document.activeElement).toBe(secondFocus)
    const notice = required(host.querySelector<HTMLElement>('[data-branch-copy-feedback]'))
    expect(notice.textContent).toContain(en['common.copied'])
    expect(notice.textContent).toContain('main')
  })

  it('coordinates a top-bar branch row, its dropdown and fallback focus', async () => {
    const writeText = vi.fn(async (_text: string) => undefined)
    stubClipboard(writeText)
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const trigger = branchTrigger()
    act(() => { trigger.click() })
    const remoteRow = required(host.querySelector<HTMLButtonElement>('button[title="Go to the latest commit of origin/feature"]'))

    expect(openContextMenu(remoteRow)).toBe(false)
    act(() => { menuItem('copy').click() })
    await settle()
    expect(writeText).toHaveBeenCalledWith('origin/feature')
    expect(menu()).toBeNull()
    expect(host.querySelector('[data-git-graph-dropdown]')).not.toBeNull()
    expect(document.activeElement).toBe(remoteRow)

    expect(openContextMenu(remoteRow)).toBe(false)
    act(() => { menuItem('focus').click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/remotes/origin/feature'])
    expect(view.requests.at(-1)?.locate).toBe(true)
    expect(host.querySelector('[data-git-graph-dropdown]')).toBeNull()
    expect(document.activeElement).toBe(commitRow(HASH_B))

    act(() => { trigger.click() })
    const localRow = required(host.querySelector<HTMLButtonElement>('button[title="Go to the latest commit of feature"]'))
    act(() => { localRow.click() })
    await settle()
    expect(view.requests.at(-1)?.branches).toEqual(['refs/heads/feature'])
  })

  it('returns focus to the top-bar trigger when refresh removes the source label', async () => {
    let current = SNAPSHOT
    const view = harness(() => current)
    renderView(view.props())
    await settle()
    expect(openContextMenu(refButton(HASH_A, 'main'))).toBe(false)
    expect(menu()).not.toBeNull()

    current = { ...SNAPSHOT, commits: [COMMITS[1]!] }
    await act(async () => {
      root.render(<GitGraphView {...view.props()} />)
      await Promise.resolve()
    })
    await settle()
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(branchTrigger())
  })

  it('falls back to the graph section when the source and branch trigger disappear', async () => {
    let current = SNAPSHOT
    const view = harness(() => current)
    renderView(view.props())
    await settle()
    expect(openContextMenu(refButton(HASH_A, 'main'))).toBe(false)

    current = {
      ...SNAPSHOT, state: 'not-git', branch: null, head: null, remotes: [], branches: [], commits: [],
      workingTree: { changed: false, summary: '' }, hasMore: false,
    }
    await act(async () => {
      root.render(<GitGraphView {...view.props()} />)
      await Promise.resolve()
    })
    await settle()
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(required(host.querySelector('[data-git-graph]')))
  })

  it('leaves external focus alone and falls back only after a blank outside click', async () => {
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const source = refButton(HASH_A, 'main')
    const external = document.createElement('button')
    host.append(external)

    expect(openContextMenu(source)).toBe(false)
    external.focus()
    act(() => { external.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })) })
    await settleTimer()
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(external)

    expect(openContextMenu(source)).toBe(false)
    act(() => { document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })) })
    await settleTimer()
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(source)
  })

  it('closes and restores the trigger when the viewport resizes', async () => {
    const view = harness(() => SNAPSHOT)
    renderView(view.props())
    await settle()
    const source = refButton(HASH_A, 'main')
    expect(openContextMenu(source)).toBe(false)
    expect(menu()).not.toBeNull()

    act(() => { window.dispatchEvent(new Event('resize')) })
    await settle()
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(source)
  })
})
