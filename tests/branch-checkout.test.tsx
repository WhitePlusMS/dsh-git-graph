// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS, type GitGraphDisplaySettings } from '../src/client/settings.ts'
import type {
  GitGraphAddRepositoryRequest,
  GitGraphAddRepositoryResult,
  GitGraphBranch,
  GitGraphCheckoutRequest,
  GitGraphCheckoutResult,
  GitGraphCommit,
  GitGraphCommitDetails,
  GitGraphQuery,
  GitGraphRepositories,
  GitGraphRepository,
  GitGraphSnapshot,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>
type CheckoutReader = Readers['checkout']

const HASH_MAIN = 'a'.repeat(40)
const HASH_FEATURE = 'b'.repeat(40)
const DATE = '2024-01-01T00:00:00.000Z'

const BRANCHES: readonly GitGraphBranch[] = [
  { name: 'main', hash: HASH_MAIN, kind: 'local', isCurrent: true },
  { name: 'feature', hash: HASH_FEATURE, kind: 'local', isCurrent: false },
  { name: 'origin/feature', hash: HASH_FEATURE, kind: 'remote', isCurrent: false },
  { name: 'origin/HEAD', hash: HASH_FEATURE, kind: 'remote', isCurrent: false },
]
const COMMITS: readonly GitGraphCommit[] = [
  {
    hash: HASH_MAIN, parents: [HASH_FEATURE], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'main tip', isHead: true, refs: [{ kind: 'head', name: 'main' }, { kind: 'remote', name: 'origin/HEAD' }, { kind: 'tag', name: 'v1' }],
  },
  {
    hash: HASH_FEATURE, parents: [], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'feature tip', isHead: false, refs: [{ kind: 'head', name: 'feature' }, { kind: 'remote', name: 'origin/feature' }],
  },
]
const SNAPSHOT: GitGraphSnapshot = {
  path: '/repo', state: 'ready', branch: 'main', head: HASH_MAIN, remotes: ['origin'], branches: [...BRANCHES],
  workingTree: { changed: false, summary: '' }, commits: [...COMMITS], hasMore: false, searchTruncated: false,
}
const NEXT_SNAPSHOT: GitGraphSnapshot = {
  ...SNAPSHOT,
  branch: 'feature',
  head: HASH_FEATURE,
  branches: BRANCHES.map(branch => branch.kind === 'local' ? { ...branch, isCurrent: branch.name === 'feature' } : branch),
}
const SUB_SNAPSHOT: GitGraphSnapshot = {
  path: '/repo/sub', state: 'ready', branch: 'sub-main', head: HASH_MAIN, remotes: [],
  branches: [{ name: 'sub-main', hash: HASH_MAIN, kind: 'local', isCurrent: true }],
  workingTree: { changed: false, summary: '' }, commits: [COMMITS[0]!], hasMore: false, searchTruncated: false,
}
const REPOSITORIES: GitGraphRepositories = {
  workspace: '/repo',
  main: '/repo',
  repositories: [
    { id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false },
    { id: 'sub:sub', path: 'sub', label: 'sub', kind: 'submodule', available: true, added: false },
  ],
}
const CHECKOUT_RESULT: GitGraphCheckoutResult = {
  ref: 'refs/heads/feature', branch: 'feature', head: HASH_FEATURE, alreadyCurrent: false,
}

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as unknown as ViewProps['t']
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const failed = <T,>(message: string): RemoteResult<T> =>
  ({ ok: false, error: { code: 'gateway/internal', message } }) as unknown as RemoteResult<T>
const unused = async (): Promise<never> => { throw new Error('unexpected reader call') }

function detailsFor(hash: string): GitGraphCommitDetails {
  return {
    hash, parents: [], author: 'Ada', authorEmail: 'ada@example.com', committer: 'Ada', committerEmail: 'ada@example.com',
    timestamps: { authorDate: DATE, committerDate: DATE }, signature: null, body: '', fileChanges: [],
  }
}

class ResizeObserverStub {
  constructor(_callback: ResizeObserverCallback) {}
  observe(_target: Element): void {}
  unobserve(_target: Element): void {}
  disconnect(): void {}
}

interface ReadRecord {
  readonly repository: string | null
  readonly request: GitGraphQuery
}
interface CheckoutRecord {
  readonly request: GitGraphCheckoutRequest
  readonly signal: AbortSignal
}
interface AddRecord {
  readonly path: string
  readonly signal: AbortSignal
}
type AddReader = (request: GitGraphAddRepositoryRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphAddRepositoryResult>>
interface Harness {
  readonly props: () => ViewProps
  readonly reads: ReadRecord[]
  readonly checkouts: CheckoutRecord[]
  readonly adds: AddRecord[]
  readonly setCurrent: (snapshot: GitGraphSnapshot) => void
  readonly setListing: (listing: GitGraphRepositories) => void
  readonly setCheckoutHandler: (handler: CheckoutReader) => void
  readonly setAddHandler: (handler: AddReader) => void
  readonly setReadHook: (hook: (request: GitGraphQuery, repository: string | null) => GitGraphSnapshot | RemoteResult<GitGraphSnapshot>) => void
}

function harness(initial: GitGraphSnapshot, afterCheckout: GitGraphSnapshot = NEXT_SNAPSHOT): Harness {
  const reads: ReadRecord[] = []
  const checkouts: CheckoutRecord[] = []
  const adds: AddRecord[] = []
  let listing = REPOSITORIES
  let current = initial
  let readHook: ((request: GitGraphQuery, repository: string | null) => GitGraphSnapshot | RemoteResult<GitGraphSnapshot>) | undefined
  let addHandler: AddReader = async () => failed('unexpected add')
  let checkoutHandler: CheckoutReader = async (request, _signal) => {
    current = afterCheckout
    return ok({ ...CHECKOUT_RESULT, ref: request.ref, branch: request.ref.replace('refs/heads/', ''), head: afterCheckout.head ?? CHECKOUT_RESULT.head })
  }
  const props = (): ViewProps => {
    const readersFor = (repository: string | null): Readers => ({
      avatars: async () => ok({ avatars: [] }),
      read: async request => {
        reads.push({ repository, request })
        const hooked = readHook?.(request, repository)
        if (hooked !== undefined) return 'ok' in hooked ? hooked : ok(hooked)
        return ok(repository === 'sub:sub' ? SUB_SNAPSHOT : current)
      },
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused,
      readFileDiff: unused,
      readWorkingTree: unused,
      readWorkingTreeFile: unused,
      compare: unused,
      metadata: unused,
      checkout: async (request, signal) => {
        checkouts.push({ request, signal })
        return checkoutHandler(request, signal)
      },
    })
    return {
      sessionId: 'session',
      t,
      repositories: async () => ok(listing),
      addRepository: async (request: GitGraphAddRepositoryRequest, signal: AbortSignal) => {
        adds.push({ path: request.path, signal })
        return addHandler(request, signal)
      },
      forRepository: readersFor,
    } as unknown as ViewProps
  }
  return {
    props,
    reads,
    checkouts,
    adds,
    setCurrent: snapshot => { current = snapshot },
    setListing: value => { listing = value },
    setCheckoutHandler: handler => { checkoutHandler = handler },
    setAddHandler: handler => { addHandler = handler },
    setReadHook: hook => { readHook = hook },
  }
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
  for (let index = 0; index < 8; index += 1) {
    await act(async () => { await Promise.resolve() })
  }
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

function refButton(hash: string, label: string): HTMLButtonElement {
  return required(commitRow(hash).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`))
}

function menu(): HTMLElement | null {
  return host.querySelector<HTMLElement>('[data-git-graph-context-menu]')
}

function checkoutItem(): HTMLButtonElement | null {
  return menu()?.querySelector<HTMLButtonElement>('[data-branch-action="checkout"]') ?? null
}

function openContextMenu(button: HTMLButtonElement): boolean {
  let allowed = false
  act(() => {
    allowed = button.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 50 }))
  })
  return allowed
}

async function closeContextMenu(): Promise<void> {
  const popup = menu()
  if (popup === null) return
  act(() => { popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
  await settle()
}

function doubleClick(button: HTMLButtonElement): void {
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 }))
    button.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }))
  })
}

function branchTrigger(): HTMLButtonElement {
  return required(host.querySelector<HTMLButtonElement>('[data-git-graph-branch-trigger]'))
}

async function openBranchDropdown(): Promise<void> {
  act(() => { branchTrigger().click() })
  await settle()
}

function branchRow(name: string): HTMLButtonElement {
  return required(host.querySelector<HTMLButtonElement>(`button[title="${translate('branch.jump', { name })}"]`))
}

describe('commit filters', () => {
  it('keeps the pending branch query when the user switches the visible ref type', async () => {
    const props = harness(SNAPSHOT).props()
    let release: (() => void) | undefined
    const waiting = new Promise<void>(resolve => { release = resolve })
    let pending: AbortSignal | undefined
    renderView({ ...props, forRepository: repository => {
      const readers = props.forRepository(repository)
      return { ...readers, read: async (query, signal) => {
        if (query.glob?.includes('feat*')) {
          pending = signal
          await waiting
          return ok({ ...SNAPSHOT, commits: [COMMITS[1]!] })
        }
        return readers.read(query, signal)
      } }
    } })
    await settle()
    act(() => required(host.querySelector<HTMLButtonElement>('.dsh-git-graph-filter-button')).click())
    const field = required(host.querySelector<HTMLInputElement>('[data-filter-menu] input[type=text]'))
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, 'feat*')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await settle()
    act(() => required(host.querySelectorAll<HTMLButtonElement>('.gg-filter-kinds button').item(2)).click())
    expect(pending?.aborted).toBe(false)
    release?.()
    await settle()
    expect(host.querySelectorAll('[role=button][data-commit-hash]')).toHaveLength(1)
    expect(host.querySelector('[data-commit-hash]')?.getAttribute('data-commit-hash')).toBe(HASH_FEATURE)
  })

  it('opens the branch picker and clears the startup choice after the last branch is unchecked', async () => {
    renderView(harness(SNAPSHOT).props())
    await settle()
    const filter = required(host.querySelector<HTMLButtonElement>('.dsh-git-graph-filter-button'))
    act(() => filter.click())
    const startup = () => required(host.querySelector<HTMLSelectElement>('[data-branch-startup]'))
    act(() => {
      startup().value = 'selected'
      startup().dispatchEvent(new Event('change', { bubbles: true }))
    })
    const toggle = () => required(host.querySelector<HTMLInputElement>('[data-filter-ref="refs/heads/main"]')).click()
    act(toggle)
    await settle()
    act(toggle)
    await settle()
    act(() => filter.click())
    expect(startup().value).toBe('all')
  })
})

describe('branch checkout actions', () => {
  it('offers checkout only for exact non-current local branches on every menu surface', async () => {
    const view = harness(SNAPSHOT)
    renderView(view.props())
    await settle()

    // Tag labels suppress the native menu and do not open a branch menu.
    expect(openContextMenu(refButton(HASH_MAIN, translate('tag.detailsAria', { name: 'v1' })))).toBe(false)
    expect(menu()).toBeNull()

    // Graph: current and remote branches keep the phase-1 actions.
    expect(openContextMenu(refButton(HASH_MAIN, translate('refs.copy', { name: 'main' })))).toBe(false)
    expect(checkoutItem()).toBeNull()
    expect(menu()?.querySelector('[data-branch-action="focus"]')).not.toBeNull()
    await closeContextMenu()
    expect(openContextMenu(refButton(HASH_FEATURE, translate('refs.copy', { name: 'origin/feature' })))).toBe(false)
    expect(checkoutItem()).toBeNull()
    await closeContextMenu()

    // Graph: a real non-current local branch shows the write action.
    expect(openContextMenu(refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' })))).toBe(false)
    expect(checkoutItem()?.textContent).toBe(translate('branch.checkout'))
    expect(menu()?.getAttribute('data-branch-kind')).toBe('local')
    await closeContextMenu()

    // Commit details reuse the menu but keep single-click copy.
    act(() => { commitRow(HASH_FEATURE).click() })
    await settle()
    const details = required(host.querySelector<HTMLElement>(`aside[aria-label="${translate('details.aria')}"]`))
    const detailFeature = required(details.querySelector<HTMLButtonElement>(`button[aria-label="${translate('refs.copy', { name: 'feature' })}"]`))
    expect(openContextMenu(detailFeature)).toBe(false)
    expect(checkoutItem()).not.toBeNull()
    await closeContextMenu()

    // Top bar rows have the same local/remote/current distinction.
    await openBranchDropdown()
    expect(openContextMenu(branchRow('feature'))).toBe(false)
    expect(checkoutItem()).not.toBeNull()
    await closeContextMenu()
    expect(openContextMenu(branchRow('main'))).toBe(false)
    expect(checkoutItem()).toBeNull()
    await closeContextMenu()
    expect(openContextMenu(branchRow('origin/feature'))).toBe(false)
    expect(checkoutItem()).toBeNull()
    expect(view.checkouts).toHaveLength(0)
  })

  it('uses one checkout for a non-current local label double-click without copying or selecting the row', async () => {
    const writeText = vi.fn(async (_text: string) => undefined)
    stubClipboard(writeText)
    const view = harness(SNAPSHOT)
    renderView(view.props())
    await settle()
    expect(commitRow(HASH_MAIN).getAttribute('aria-pressed')).toBe('true')

    const source = refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' }))
    doubleClick(source)
    expect(view.checkouts).toHaveLength(1)
    expect(view.checkouts[0]?.request).toEqual({ ref: 'refs/heads/feature' })
    expect(writeText).not.toHaveBeenCalled()
    expect(commitRow(HASH_MAIN).getAttribute('aria-pressed')).toBe('true')

    await settle()
    expect(commitRow(HASH_FEATURE).getAttribute('aria-pressed')).toBe('true')
    expect(required(host.querySelector<HTMLElement>('[data-checkout-feedback="success"]')).textContent).toContain('feature')
  })

  it('checks out from inline labels with legacy saved alignment', async () => {
    window.localStorage.setItem('dsh-git-graph:s:/repo', JSON.stringify({ referenceAlignment: 'graph' }))
    const writeText = vi.fn(async (_text: string) => undefined)
    stubClipboard(writeText)
    const view = harness(SNAPSHOT)
    renderView(view.props())
    await settle()

    const layer = required(host.querySelector<HTMLElement>('[data-commit-hash="' + HASH_FEATURE + '"]'))
    const source = required(layer.querySelector<HTMLButtonElement>(`button[aria-label="${translate('branch.checkoutLabel', { name: 'feature' })}"]`))
    doubleClick(source)
    expect(view.checkouts).toHaveLength(1)
    expect(view.checkouts[0]?.request).toEqual({ ref: 'refs/heads/feature' })
    expect(writeText).not.toHaveBeenCalled()
    await settle()
    expect(commitRow(HASH_FEATURE).getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps the synchronous busy guard while the first checkout is unresolved', async () => {
    const view = harness(SNAPSHOT)
    let finish!: (result: RemoteResult<GitGraphCheckoutResult>) => void
    view.setCheckoutHandler(async () => new Promise<RemoteResult<GitGraphCheckoutResult>>(resolve => { finish = resolve }))
    renderView(view.props())
    await settle()

    const source = refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' }))
    doubleClick(source)
    doubleClick(source)
    expect(view.checkouts).toHaveLength(1)
    expect(host.querySelector('[data-checkout-feedback="pending"]')).not.toBeNull()

    await act(async () => { finish(ok(CHECKOUT_RESULT)); await Promise.resolve() })
    await settle()
    expect(host.querySelector('[data-checkout-feedback="pending"]')).toBeNull()
  })

  it('re-reads without blocking filters, preserves first-parent, and locates the verified HEAD', async () => {
    setDisplaySettings({ combineReferences: true })
    const view = harness(SNAPSHOT)
    let checkedOut = false
    view.setCheckoutHandler(async request => {
      checkedOut = true
      view.setCurrent(NEXT_SNAPSHOT)
      return ok({ ...CHECKOUT_RESULT, ref: request.ref })
    })
    view.setReadHook((request, repository) => {
      if (repository === 'sub:sub') return SUB_SNAPSHOT
      if (request.branches?.includes('refs/heads/feature')) return checkedOut ? NEXT_SNAPSHOT : SNAPSHOT
      if (request.branches?.includes('refs/heads/main')) {
        return checkedOut ? { ...NEXT_SNAPSHOT, commits: [COMMITS[0]!] } : { ...SNAPSHOT, commits: [COMMITS[0]!] }
      }
      // Once the stale main focus is cleared, a broad all-refs page still does
      // not contain the new HEAD. The view must target the verified branch
      // without changing the user's include-all preference.
      return checkedOut ? { ...NEXT_SNAPSHOT, commits: [COMMITS[0]!] } : SNAPSHOT
    })
    renderView(view.props())
    await settle()

    const filterButton = required(host.querySelector<HTMLButtonElement>(`button[title="${translate('filter.title')}"]`))
    act(() => { filterButton.click() })
    const firstParent = required(Array.from(host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
      .find(input => input.parentElement?.textContent?.includes(translate('toolbar.firstParent'))) ?? null)
    act(() => { firstParent.click() })
    await settle()
    act(() => { filterButton.click() })
    await settle()

    await openBranchDropdown()
    act(() => { branchRow('main').click() })
    await settle()
    expect(view.reads.at(-1)?.request.branches).toEqual(['refs/heads/main'])

    await openBranchDropdown()
    expect(openContextMenu(branchRow('feature'))).toBe(false)
    act(() => { required(checkoutItem()).click() })
    await settle()

    const last = view.reads.at(-1)?.request
    expect(last?.branches).toEqual(['refs/heads/feature'])
    expect(last?.firstParent).toBe(true)
    expect(last?.all).toBeUndefined()
    const broadRetry = view.reads.filter(read => read.request.firstParent === true && read.request.branches === undefined).at(-1)
    expect(broadRetry?.request.all).toBeUndefined()
    expect(commitRow(HASH_FEATURE).getAttribute('aria-pressed')).toBe('true')
    expect(required(host.querySelector<HTMLElement>('[data-checkout-feedback="success"]')).textContent).toContain('feature')
  })

  it('keeps a failed post-checkout read visibly stale and locates on a later refresh', async () => {
    const view = harness(SNAPSHOT)
    let checkedOut = false
    let failRead = false
    view.setCheckoutHandler(async request => {
      checkedOut = true
      failRead = true
      view.setCurrent(NEXT_SNAPSHOT)
      return ok({ ...CHECKOUT_RESULT, ref: request.ref })
    })
    view.setReadHook((_request, repository) => {
      if (repository === 'sub:sub') return SUB_SNAPSHOT
      if (checkedOut && failRead) {
        failRead = false
        return failed<GitGraphSnapshot>('read failed')
      }
      return checkedOut ? NEXT_SNAPSHOT : SNAPSHOT
    })
    renderView(view.props())
    await settle()

    doubleClick(refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' })))
    await settle()
    expect(host.querySelector('[data-checkout-feedback="success"]')).toBeNull()
    expect(host.querySelector('[data-checkout-feedback="pending"]')).toBeNull()
    expect(required(host.querySelector<HTMLElement>('[data-checkout-feedback="read-failed"]')).textContent)
      .toContain(translate('branch.checkoutReadFailed'))
    expect(commitRow(HASH_MAIN).getAttribute('aria-pressed')).toBe('true')

    const refresh = required(host.querySelector<HTMLButtonElement>(`button[title="${translate('toolbar.refresh')}"]`))
    act(() => { refresh.click() })
    await settle()
    expect(host.querySelector<HTMLElement>('[data-checkout-feedback="read-failed"]')).toBeNull()
    expect(host.querySelector<HTMLElement>('[data-checkout-feedback="success"]')).toBeNull()
    expect(commitRow(HASH_FEATURE).getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps an in-flight checkout when only the read callback identity changes', async () => {
    const view = harness(SNAPSHOT)
    let finish!: (result: RemoteResult<GitGraphCheckoutResult>) => void
    view.setCheckoutHandler(async () => new Promise<RemoteResult<GitGraphCheckoutResult>>(resolve => {
      finish = result => { view.setCurrent(NEXT_SNAPSHOT); resolve(result) }
    }))
    renderView(view.props())
    await settle()

    doubleClick(refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' })))
    expect(view.checkouts).toHaveLength(1)
    const signal = view.checkouts[0]!.signal
    expect(host.querySelector('[data-checkout-feedback="pending"]')).not.toBeNull()

    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()
    expect(signal.aborted).toBe(false)
    expect(host.querySelector('[data-checkout-feedback="pending"]')).not.toBeNull()

    await act(async () => { finish(ok(CHECKOUT_RESULT)); await Promise.resolve() })
    await settle()
    expect(host.querySelector('[data-checkout-feedback="pending"]')).toBeNull()
    expect(host.querySelector('[data-checkout-feedback="success"]')).not.toBeNull()
  })

  it('cancels an old view checkout when the repository changes and ignores its late result', async () => {
    const view = harness(SNAPSHOT)
    let finish!: (result: RemoteResult<GitGraphCheckoutResult>) => void
    view.setCheckoutHandler(async () => new Promise<RemoteResult<GitGraphCheckoutResult>>(resolve => { finish = resolve }))
    renderView(view.props())
    await settle()

    doubleClick(refButton(HASH_FEATURE, translate('branch.checkoutLabel', { name: 'feature' })))
    expect(view.checkouts).toHaveLength(1)
    const signal = view.checkouts[0]!.signal
    const repositoryTrigger = required(host.querySelector<HTMLButtonElement>('button[aria-label^="Switch repository"]'))
    act(() => { repositoryTrigger.click() })
    await settle()
    const submodule = required(host.querySelector<HTMLButtonElement>('button[title="sub"]'))
    act(() => { submodule.click() })
    await settle()

    expect(signal.aborted).toBe(true)
    expect(host.querySelector('[data-checkout-feedback="success"]')).toBeNull()
    await act(async () => { finish(ok(CHECKOUT_RESULT)); await Promise.resolve() })
    await settle()
    expect(host.querySelector('[data-checkout-feedback="success"]')).toBeNull()
  })

  it('does not read an ignored main on bootstrap and restores it from the list', async () => {
    window.localStorage.setItem('dsh-git-graph:repos:/repo', JSON.stringify({
      scanDepth: 0, added: [], ignored: ['main'],
    }))
    const view = harness(SNAPSHOT)
    renderView(view.props())
    await settle()
    expect(view.reads).toHaveLength(0)
    const trigger = required(host.querySelector<HTMLButtonElement>('button[data-repository-trigger]'))
    expect(trigger.getAttribute('aria-label')).toBe(translate('repository.switch'))

    act(() => { trigger.click() })
    await settle()
    const restore = required(Array.from(host.querySelectorAll<HTMLButtonElement>('[data-git-graph-dropdown] button'))
      .find(button => button.textContent === translate('repository.restoreMain')) ?? null)
    act(() => { restore.click() })
    await settle()
    expect(view.reads.some(read => read.repository === null)).toBe(true)
    expect(host.querySelector(`button[aria-label="${translate('repository.current', { name: 'repo' })}"]`)).not.toBeNull()
  })

  it('keeps an explicit add alive across a repository-list refresh', async () => {
    const view = harness(SNAPSHOT)
    const addedRepository: GitGraphRepository = {
      id: 'ws:frontend/shared', path: 'frontend/shared', label: 'frontend/shared',
      kind: 'workspace', available: true, added: true,
    }
    let finishAdd!: (result: RemoteResult<GitGraphAddRepositoryResult>) => void
    view.setAddHandler(async () => new Promise<RemoteResult<GitGraphAddRepositoryResult>>(resolve => { finishAdd = resolve }))
    renderView(view.props())
    await settle()

    const trigger = required(host.querySelector<HTMLButtonElement>('button[data-repository-trigger]'))
    act(() => { trigger.click() })
    await settle()
    const field = required(host.querySelector<HTMLInputElement>('input[id="dsh-git-graph-add-path"]'))
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(field, 'frontend/shared')
      field.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const form = required(field.closest('form'))
    act(() => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    await settle()
    expect(view.adds).toHaveLength(1)
    const addSignal = view.adds[0]!.signal

    const scan = required(Array.from(host.querySelectorAll<HTMLButtonElement>('[data-git-graph-dropdown] button'))
      .find(button => button.textContent === translate('repository.scan')) ?? null)
    act(() => { scan.click() })
    await settle()
    expect(addSignal.aborted).toBe(false)

    view.setListing({ ...REPOSITORIES, repositories: [...REPOSITORIES.repositories, addedRepository] })
    await act(async () => { finishAdd(ok({ repository: addedRepository })); await Promise.resolve() })
    await settle()
    expect(addSignal.aborted).toBe(false)
    expect(host.querySelector(`button[aria-label="${translate('repository.current', { name: 'frontend/shared' })}"]`)).not.toBeNull()
  })
})
