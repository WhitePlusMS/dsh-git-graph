// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphContent, TextContext } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import type {
  GitGraphBranch,
  GitGraphCommit,
  GitGraphCommitDetails,
  GitGraphQuery,
  GitGraphRepositories,
  GitGraphSnapshot,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const HASH_A = 'a'.repeat(40)
const HASH_B = 'b'.repeat(40)
const branchA: GitGraphBranch = { name: 'a', hash: HASH_A, kind: 'local', isCurrent: true }
const branchB: GitGraphBranch = { name: 'b', hash: HASH_B, kind: 'local', isCurrent: false }
const commit = (hash: string, name: string): GitGraphCommit => ({
  hash, parents: [], author: 'Fixture', email: 'fixture@example.invalid',
  date: '2026-11-28T00:00:00Z', committerDate: '2026-11-28T00:00:00Z', subject: name,
  refs: [{ kind: 'head', name }], isHead: hash === HASH_A,
})
const commitA = commit(HASH_A, 'a')
const commitB = commit(HASH_B, 'b')
const initialSnapshot: GitGraphSnapshot = {
  path: '/repo', state: 'ready', branch: 'a', head: HASH_A, remotes: [], branches: [branchA, branchB],
  workingTree: { changed: false, summary: 'clean' }, commits: [commitB, commitA], hasMore: false, searchTruncated: false,
}
const focusedASnapshot: GitGraphSnapshot = {
  ...initialSnapshot, commits: [commitA],
}
const details: GitGraphCommitDetails = {
  hash: HASH_B, parents: [], author: 'Fixture', authorEmail: 'fixture@example.invalid',
  committer: 'Fixture', committerEmail: 'fixture@example.invalid',
  timestamps: { authorDate: commitB.date, committerDate: commitB.committerDate },
  signature: null, body: '', fileChanges: [],
}

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}

const t = translate as never
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const unused = async (): Promise<never> => { throw new Error('Unexpected reader call') }
// These read-only gestures must never invoke checkout or open unrelated content.
const unusedOperations = { checkout: unused, readFile: unused, readFileDiff: unused, readWorkingTree: unused, readWorkingTreeFile: unused, compare: unused }

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    constructor(_callback: ResizeObserverCallback) {}
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  })
  // jsdom has no layout or native popover. Supply only browser primitives; app event handling stays live.
  if (typeof HTMLElement.prototype.showPopover !== 'function') {
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value() {} })
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', { configurable: true, value() {} })
  }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(15, 15, 72, 30))
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1200)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(900)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => { root.unmount() })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function settle(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

function fire(target: EventTarget, event: Event): void {
  act(() => { target.dispatchEvent(event) })
}

describe('abandoned branch locate', () => {
  it('cannot replace the graph under a newer menu, move focus, or start a duplicate query', async () => {
    const calls: GitGraphQuery[] = []
    let releaseA: ((result: RemoteResult<GitGraphSnapshot>) => void) | undefined
    const read = (request: GitGraphQuery, _signal: AbortSignal): Promise<RemoteResult<GitGraphSnapshot>> => {
      calls.push(request)
      if (request.branches?.includes('refs/heads/a') === true) {
        return new Promise(resolve => { releaseA = resolve })
      }
      return Promise.resolve(ok(initialSnapshot))
    }
    const repositories: GitGraphRepositories = { main: '/repo', submodules: [] }

    act(() => {
      root.render(
        <TextContext.Provider value={t}>
          <GitGraphContent {...unusedOperations} read={read} readCommit={async () => ok(details)}
            metadata={async () => ok({ tags: [], stashes: [] })}
            avatars={async () => ok({ avatars: [] })}
            repository={null} repositories={repositories} listingError={undefined} restoreRepositoryFocus={false}
            refreshRepositories={() => undefined} onRepository={() => undefined} />
        </TextContext.Provider>,
      )
    })
    await settle()

    expect(calls).toHaveLength(1)
    const labelA = host.querySelector<HTMLElement>('button[aria-label="Copy reference a"]')
    const labelB = host.querySelector<HTMLElement>('button[aria-label="Copy reference b"]')
    expect(labelA).not.toBeNull()
    expect(labelB).not.toBeNull()
    expect(host.querySelector(`[data-commit-hash="${HASH_B}"]`)?.getAttribute('aria-pressed')).toBe('true')

    // Start locate A but leave its read pending.
    fire(labelA!, new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20 }))
    const focusItem = document.querySelector<HTMLElement>('[role="menuitem"]')
    expect(focusItem).not.toBeNull()
    fire(focusItem!, new MouseEvent('click', { bubbles: true, cancelable: true }))
    await settle()
    expect(calls).toHaveLength(2)
    expect(releaseA).toBeDefined()

    // Open a menu for a row that only the still-displayed snapshot contains.
    fire(labelB!, new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }))
    await settle()
    const menuB = document.querySelector<HTMLElement>('[role="menu"]')
    expect(menuB).not.toBeNull()
    // Browser focus is covered by the common Chrome suite, not the jsdom adapter.
    // The pending focus hint is rolled back with the query state; the visible
    // snapshot no longer claims to be the not-yet-applied branch scope.
    // Assert the shared observable behavior once the old response actually returns.
    // Restoring the abandoned query state reuses the displayed snapshot; no
    // third read is issued to undo the pending locate.
    expect(calls).toHaveLength(2)

    // Release A after B owns the surface. A would exclude B if it were applied.
    await act(async () => {
      releaseA?.(ok(focusedASnapshot))
      await Promise.resolve()
    })
    await settle()

    expect(calls).toHaveLength(2)
    expect(host.querySelector('[data-commit-hash="'+HASH_B+'"]'), 'older result displaced b from the graph').not.toBeNull()
    expect(document.querySelector('[role="menu"]')).not.toBeNull()
    // Browser focus is covered by the common Chrome suite, not the jsdom adapter.
    expect(host.querySelector(`[data-commit-hash="${HASH_B}"]`)?.getAttribute('aria-pressed')).toBe('true')
    expect(host.querySelector('button[aria-label="Copy reference b"]')).not.toBeNull()
  })
})

it('reloads after a StrictMode cleanup and when the repository reader changes', async () => {
  const first = vi.fn((_request: GitGraphQuery, signal: AbortSignal): Promise<RemoteResult<GitGraphSnapshot>> => {
    if (first.mock.calls.length === 1) {
      return new Promise(resolve => signal.addEventListener('abort', () => resolve(ok(focusedASnapshot)), { once: true }))
    }
    return Promise.resolve(ok(initialSnapshot))
  })
  const next = vi.fn(async (_request: GitGraphQuery, _signal: AbortSignal) => ok(focusedASnapshot))
  const repositories: GitGraphRepositories = { main: '/repo', submodules: [] }
  const mount = (read: typeof first | typeof next) => act(() => {
    root.render(
      <StrictMode>
        <TextContext.Provider value={t}>
          <GitGraphContent {...unusedOperations} read={read} readCommit={async () => ok(details)}
            metadata={async () => ok({ tags: [], stashes: [] })}
            avatars={async () => ok({ avatars: [] })}
            repository={null} repositories={repositories} listingError={undefined} restoreRepositoryFocus={false}
            refreshRepositories={() => undefined} onRepository={() => undefined} />
        </TextContext.Provider>
      </StrictMode>,
    )
  })
  mount(first)
  await settle()
  expect(first.mock.calls.length).toBeGreaterThanOrEqual(2)
  expect(host.querySelector('[data-commit-hash="'+HASH_B+'"]')).not.toBeNull()
  mount(next)
  await settle()
  expect(next).toHaveBeenCalledTimes(1)
  expect(host.querySelector('[data-commit-hash="'+HASH_A+'"]')).not.toBeNull()
  expect(host.querySelector('[data-commit-hash="'+HASH_B+'"]')).toBeNull()
})

it('keeps the rendered graph when an obsolete Find response arrives', async () => {
  let release: ((value: RemoteResult<GitGraphSnapshot>) => void) | undefined
  const read = (request: GitGraphQuery): Promise<RemoteResult<GitGraphSnapshot>> => {
    if (request.search === 'b') return new Promise(resolve => { release = resolve })
    return Promise.resolve(ok(initialSnapshot))
  }
  const repositories: GitGraphRepositories = { main: '/repo', submodules: [] }
  act(() => {
    root.render(
      <TextContext.Provider value={t}>
        <GitGraphContent {...unusedOperations} read={read} readCommit={async () => ok(details)}
          metadata={async () => ok({ tags: [], stashes: [] })} avatars={async () => ok({ avatars: [] })}
          repository={null} repositories={repositories} listingError={undefined} restoreRepositoryFocus={false}
          refreshRepositories={() => undefined} onRepository={() => undefined} />
      </TextContext.Provider>,
    )
  })
  await settle()
  act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Find"]')?.click())
  const input = host.querySelector<HTMLInputElement>('input[aria-label="Find commits"]')
  expect(input).not.toBeNull()
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  function changeSearch(value: string) {
    act(() => {
      setter?.call(input, value)
      input?.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }
  changeSearch('b')
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 420)) })
  expect(release).toBeDefined()
  changeSearch('')
  await act(async () => {
    release?.(ok({ ...initialSnapshot, commits: [commitB] }))
    await Promise.resolve()
  })
  expect(host.querySelector('[data-commit-hash="'+HASH_A+'"]'), 'pending result replaced the restored view').not.toBeNull()
})

it('keeps an ordinary refresh in progress when a branch menu opens', async () => {
  let release: ((value: RemoteResult<GitGraphSnapshot>) => void) | undefined
  let refreshing: AbortSignal | undefined
  const read = vi.fn((_request: GitGraphQuery, signal: AbortSignal): Promise<RemoteResult<GitGraphSnapshot>> => {
    if (read.mock.calls.length === 1) return Promise.resolve(ok(initialSnapshot))
    refreshing = signal
    return new Promise(resolve => { release = resolve })
  })
  const repositories: GitGraphRepositories = { main: '/repo', submodules: [] }
  act(() => {
    root.render(
      <TextContext.Provider value={t}>
        <GitGraphContent {...unusedOperations} read={read} readCommit={async () => ok(details)}
          metadata={async () => ok({ tags: [], stashes: [] })} avatars={async () => ok({ avatars: [] })}
          repository={null} repositories={repositories} listingError={undefined} restoreRepositoryFocus={false}
          refreshRepositories={() => undefined} onRepository={() => undefined} />
      </TextContext.Provider>,
    )
  })
  await settle()
  const refresh = host.querySelector<HTMLElement>('button[aria-label="Refresh"], button[title="Refresh"]')
  const labelB = host.querySelector<HTMLElement>('button[aria-label="Copy reference b"]')
  expect(refresh).not.toBeNull()
  expect(labelB).not.toBeNull()
  fire(refresh!,new MouseEvent('click',{bubbles:true}))
  await settle()
  expect(release).toBeDefined()
  fire(labelB!,new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:20,clientY:20}))
  expect(refreshing?.aborted,'ordinary refresh was aborted when opening a menu').toBe(false)
  const latest = commit('c'.repeat(40), 'c')
  await act(async () => {
    release?.(ok({ ...initialSnapshot, commits: [latest, ...initialSnapshot.commits] }))
    await Promise.resolve()
  })
  expect(host.querySelector('[data-commit-hash="'+latest.hash+'"]')).not.toBeNull()
})

it('discards a pending locate made through a replaced reader', async () => {
  let release: ((value: RemoteResult<GitGraphSnapshot>) => void) | undefined
  const first = (request: GitGraphQuery): Promise<RemoteResult<GitGraphSnapshot>> => {
    if (request.branches?.includes('refs/heads/a')) return new Promise(resolve => { release = resolve })
    return Promise.resolve(ok(initialSnapshot))
  }
  const next = async (_request: GitGraphQuery) => ok({ ...initialSnapshot, commits: [commitB] })
  const repositories: GitGraphRepositories = { main: '/repo', submodules: [] }
  const mount = (read: typeof first) => act(() => {
    root.render(
      <TextContext.Provider value={t}>
        <GitGraphContent {...unusedOperations} read={read} readCommit={async () => ok(details)}
          metadata={async () => ok({ tags: [], stashes: [] })} avatars={async () => ok({ avatars: [] })}
          repository={null} repositories={repositories} listingError={undefined} restoreRepositoryFocus={false}
          refreshRepositories={() => undefined} onRepository={() => undefined} />
      </TextContext.Provider>,
    )
  })
  mount(first)
  await settle()
  const label = host.querySelector<HTMLElement>('button[aria-label="Copy reference a"]')
  expect(label).not.toBeNull()
  fire(label!,new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:20,clientY:20}))
  const focus = document.querySelector<HTMLElement>('[role="menuitem"]')
  expect(focus).not.toBeNull()
  fire(focus!,new MouseEvent('click',{bubbles:true,cancelable:true}))
  await settle()
  expect(release).toBeDefined()
  mount(next)
  await settle()
  await act(async () => {
    release?.(ok(focusedASnapshot))
    await Promise.resolve()
  })
  expect(host.querySelector('[data-commit-hash="'+HASH_B+'"]')).not.toBeNull()
  expect(host.querySelector('[data-commit-hash="'+HASH_A+'"]')).toBeNull()
})
