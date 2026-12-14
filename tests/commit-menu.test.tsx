// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS } from '../src/client/settings.ts'
import type {
  GitGraphCommit, GitGraphCommitDetails, GitGraphCompareRequest, GitGraphQuery,
  GitGraphRepositories, GitGraphSnapshot, GitGraphTrackingCheckoutRequest,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>
const H = (char: string) => char.repeat(40)
const DATE = '2024-01-01T00:00:00.000Z'
const M = H('a')
const F = H('b')
const P1 = H('c')
const P2 = H('d')
const BASE = H('e')

const COMMITS: readonly GitGraphCommit[] = [
  { hash: M, parents: [P1, P2], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Merge work', isHead: true, refs: [{ kind: 'head', name: 'main' }] },
  { hash: F, parents: [P2], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Feature work', isHead: false, refs: [{ kind: 'head', name: 'feature' }, { kind: 'remote', name: 'origin/feature' }] },
  { hash: P1, parents: [BASE], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'First parent', isHead: false, refs: [] },
  { hash: P2, parents: [BASE], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Second parent', isHead: false, refs: [] },
  { hash: BASE, parents: [], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE, subject: 'Root', isHead: false, refs: [{ kind: 'tag', name: 'v1' }] },
]
const SNAPSHOT: GitGraphSnapshot = {
  path: '/repo', state: 'ready', branch: 'main', head: M, remotes: ['origin'],
  branches: [
    { name: 'main', hash: M, kind: 'local', isCurrent: true },
    { name: 'feature', hash: F, kind: 'local', isCurrent: false },
    { name: 'origin/feature', hash: F, kind: 'remote', isCurrent: false },
  ],
  workingTree: { changed: false, summary: '' }, commits: [...COMMITS], hasMore: false, searchTruncated: false,
}
const REPOSITORIES: GitGraphRepositories = { workspace: '/repo', main: '/repo', repositories: [{ id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false }] }

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as unknown as ViewProps['t']
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const unused = async (): Promise<never> => { throw new Error('unexpected reader call') }

function detailsFor(hash: string): GitGraphCommitDetails {
  const commit = COMMITS.find(entry => entry.hash === hash)!
  return {
    hash, parents: commit.parents, author: 'Ada', authorEmail: 'ada@example.com', committer: 'Ada', committerEmail: 'ada@example.com',
    timestamps: { authorDate: DATE, committerDate: DATE }, signature: null, body: '', fileChanges: [],
  }
}

class ResizeObserverStub {
  constructor(_callback: ResizeObserverCallback) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

interface Harness {
  readonly props: () => ViewProps
  readonly reads: GitGraphQuery[]
  readonly compares: GitGraphCompareRequest[]
  readonly checkouts: GitGraphTrackingCheckoutRequest[]
}

function harness(): Harness {
  const reads: GitGraphQuery[] = []
  const compares: GitGraphCompareRequest[] = []
  const checkouts: GitGraphTrackingCheckoutRequest[] = []
  const props = (): ViewProps => {
    const readers: Readers = {
      avatars: async () => ok({ avatars: [] }),
      read: async request => { reads.push(request); return ok(SNAPSHOT) },
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused, readFileDiff: unused, readWorkingTree: unused, readWorkingTreeFile: unused,
      metadata: async () => ok({ tags: [], stashes: [], config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null } }),
      compare: async request => { compares.push(request); return ok({ baseHash: request.baseHash, targetHash: request.targetHash, changes: [] }) },
      checkout: unused,
      trackingCheckout: async request => {
        checkouts.push(request)
        return ok({ ref: request.ref, remoteHash: F, branch: request.localBranch, head: F, upstream: 'origin/feature', alreadyCurrent: false, created: request.mode === 'create' })
      },
    }
    return { sessionId: 'session', t, repositories: async () => ok(REPOSITORIES), forRepository: () => readers } as unknown as ViewProps
  }
  return { props, reads, compares, checkouts }
}

let host: HTMLDivElement
let root: Root
let clipboardDescriptor: PropertyDescriptor | undefined
let writeText: ReturnType<typeof vi.fn>

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  writeText = vi.fn(async (_text: string) => undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({ ...DEFAULT_DISPLAY_SETTINGS, showAvatars: false }))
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
  for (let index = 0; index < 8; index += 1) await act(async () => { await Promise.resolve() })
}
const required = <T extends Element>(value: T | null): T => {
  if (value === null) throw new Error('missing test element')
  return value
}
const row = (hash: string) => required(host.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`))
const selected = () => required(host.querySelector<HTMLElement>('[data-commit-hash][aria-pressed="true"]')).getAttribute('data-commit-hash')
const menu = () => host.querySelector<HTMLElement>('[data-commit-menu]')
function rightClick(target: Element): void {
  act(() => { target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 50 })) })
}
function click(target: Element, init: MouseEventInit = {}): void {
  act(() => { target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init })) })
}

describe('commit actions and parent navigation', () => {
  it('resets only the active settings page and retains the preview selection', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    const press = (selector: string) => click(required(host.querySelector(selector)))
    const initial = selected()
    const commit = required(host.querySelector('[data-commit-hash]'))
    expect(commit.querySelector('.dsh-git-graph-commit-author [data-avatar-provider]')).toBeTruthy()
    expect(commit.querySelector('.dsh-git-graph-commit-description [data-avatar-provider]')).toBeNull()
    press('[data-settings-trigger]')
    expect(host.querySelector('[data-settings-preview]')).toBeTruthy()
    press('[data-option="compact"]')
    press('[data-history-show-tags]')
    press('[data-settings-tab="menu"]')
    press('[data-graph-menu-hide]')
    press('[data-reset-page]')
    expect(required(host.querySelector<HTMLInputElement>('[data-graph-menu-hide]')).checked).toBe(true)
    press('[data-settings-tab="graph"]')
    expect(required(host.querySelector('[data-option="compact"]')).getAttribute('aria-pressed')).toBe('true')
    expect(required(host.querySelector<HTMLInputElement>('[data-history-show-tags]')).checked).toBe(false)
    press('[data-reset-page]')
    expect(required(host.querySelector('[data-option="full"]')).getAttribute('aria-pressed')).toBe('true')
    press('[data-settings-trigger]')
    await settle()
    expect(host.querySelector('[data-settings-preview]')).toBeNull()
    expect(selected()).toBe(initial)
  })

  it('requires explicit consent for avatars and the relations tab for relation reads', async () => {
    window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({ showAvatars: true }))
    const props = harness().props()
    const original = props.forRepository(null)
    const avatars = vi.fn(async () => { throw new Error('offline') })
    const readCommit = vi.fn(original.readCommit)
    const readers = { ...original, avatars, readCommit }
    act(() => root.render(<GitGraphView {...props} forRepository={() => readers} />))
    await settle()
    const node = required(host.querySelector('[data-commit-node]'))
    act(() => { node.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })) })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)) })
    expect(readCommit.mock.calls.some(([input]) => input.relationsOnly)).toBe(false)
    expect(avatars).not.toHaveBeenCalled()
    click(required(host.querySelector('[data-detail-tab="relations"]')))
    await settle()
    expect(readCommit.mock.calls.filter(([input]) => input.relationsOnly)).toHaveLength(1)
    click(required(host.querySelector('[data-settings-trigger]')))
    click(required(host.querySelector('[data-settings-tab="list"]')))
    const label = [...host.querySelectorAll('label')].find(el => el.textContent === translate('settings.showAvatars'))
    click(required(label?.querySelector('input') ?? null))
    await settle()
    expect(avatars).toHaveBeenCalled()
    expect(host.querySelector('[data-avatar-provider="initials"]')).toBeTruthy()
    expect(host.textContent).not.toContain('Avatars unavailable')
  })

  it('opens one menu without selecting, copies exactly, and compares against the selected base', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    expect(selected()).toBe(M)
    expect(writeText).not.toHaveBeenCalled()

    rightClick(row(F))
    expect(selected()).toBe(M)
    expect(menu()?.querySelector('[data-commit-action="compare"]')).not.toBeNull()
    act(() => { required(menu()?.querySelector<HTMLButtonElement>('[data-commit-action="copy-subject"]') ?? null).click() })
    await settle()
    expect(writeText).toHaveBeenLastCalledWith('Feature work')
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(row(F))

    rightClick(row(F))
    act(() => { required(menu()?.querySelector<HTMLButtonElement>('[data-commit-action="compare"]') ?? null).click() })
    await settle()
    expect(selected()).toBe(F)
    expect(view.compares.at(-1)).toEqual({ baseHash: M, targetHash: F })
    const panel = required(host.querySelector<HTMLElement>('[data-compare-panel]'))
    expect(required(panel.querySelector<HTMLSelectElement>('select')).value).toBe(M)
    expect(panel.querySelector('[data-compare-range]')?.textContent?.toLowerCase()).toContain(M.slice(0, 8))

    const close = required([...panel.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === en['common.close']) ?? null)
    act(() => { close.click() })
    await settle()
    expect(host.querySelector('[data-compare-panel]')).toBeNull()
    expect(selected()).toBe(M)

    click(row(F))
    await settle()
    click(row(M), { ctrlKey: true })
    await settle()
    expect(view.compares.at(-1)).toEqual({ baseHash: F, targetHash: M })
    expect(selected()).toBe(M)
  })

  it('uses the SVG node menu and parent controls with matching selection and focus', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    const node = required(host.querySelector<SVGElement>(`[data-commit-node="${F}"]`))
    rightClick(node)
    expect(menu()).not.toBeNull()
    expect(selected()).toBe(M)
    act(() => { menu()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    expect(menu()).toBeNull()
    expect(document.activeElement).toBe(node)

    if (selected() !== M) {
      click(row(M))
      await settle()
    }
    for (const parent of [P1, P2]) {
      click(required(host.querySelector('[data-detail-tab="relations"]')))
      await settle()
      const jump = required(host.querySelector<HTMLButtonElement>(`[data-parent-jump="${parent}"]`))
      act(() => { jump.click() })
      await settle()
      expect(selected()).toBe(parent)
      expect(document.activeElement).toBe(row(parent))
      click(row(M))
      await settle()
    }
    click(row(BASE))
    await settle()
    click(required(host.querySelector('[data-detail-tab="relations"]')))
    await settle()
    expect(host.querySelector('[data-parent-jump]')).toBeNull()
    expect(host.querySelector(`[data-parent-row="${P1}"]`)).toBeNull()
  })

  it('keeps distinct full refs and opens the tracking confirmation before any write', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    act(() => { required(host.querySelector<HTMLButtonElement>('[data-git-graph-branch-trigger]')).click() })
    await settle()
    const local = required(host.querySelector<HTMLInputElement>('[data-filter-ref="refs/heads/feature"]'))
    const remote = required(host.querySelector<HTMLInputElement>('[data-filter-ref="refs/remotes/origin/feature"]'))
    act(() => { local.click() })
    await settle()
    expect(view.reads.at(-1)?.branches).toEqual(['refs/heads/feature'])
    act(() => { remote.click() })
    await settle()
    expect(view.reads.at(-1)?.branches).toEqual(['refs/heads/feature', 'refs/remotes/origin/feature'])
    act(() => { required([...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === en['branch.showAll']) ?? null).click() })
    await settle()
    expect(view.reads.at(-1)?.branches).toBeUndefined()

    const tag = required(row(F).querySelector<HTMLButtonElement>('button[aria-label="Copy reference origin/feature"]'))
    act(() => {
      tag.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
      tag.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 }))
      tag.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }))
    })
    await settle()
    expect(view.checkouts).toHaveLength(0)
    const dialog = required(host.querySelector<HTMLElement>('[data-tracking-checkout]'))
    expect(dialog.textContent).toContain('refs/remotes/origin/feature')
    expect(dialog.querySelector<HTMLInputElement>('input[type="text"]')?.value).toBe('origin-feature')
    act(() => { dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    await settle()
    expect(host.querySelector('[data-tracking-checkout]')).toBeNull()
    expect(view.checkouts).toHaveLength(0)
    expect(document.activeElement).toBe(tag)
  })
})
