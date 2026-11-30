// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView, type GitGraphViewInjected } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import type { GitGraphCommit, GitGraphQuery, GitGraphSnapshot } from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as never
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const never = <T,>(): Promise<RemoteResult<T>> => new Promise(() => {})

type Readers = ReturnType<GitGraphViewInjected['forRepository']>
interface ReadCall {
  readonly request: GitGraphQuery
  readonly signal: AbortSignal
  readonly resolve: (snapshot: GitGraphSnapshot) => void
}

function harness(): { readers: Readers; calls: ReadCall[] } {
  const calls: ReadCall[] = []
  const readers = {
    avatars: async () => ok({ avatars: [] }),
    read: (request: GitGraphQuery, signal: AbortSignal) => new Promise<RemoteResult<GitGraphSnapshot>>(resolve => {
      calls.push({ request, signal, resolve: snapshot => resolve(ok(snapshot)) })
    }),
    readCommit: never,
    readFile: never,
    readFileDiff: never,
    readWorkingTree: never,
    readWorkingTreeFile: never,
    compare: never,
    metadata: async () => ok({ tags: [], stashes: [], config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null } }),
  } as unknown as Readers
  return { readers, calls }
}

function commit(hash: string, subject: string, refs: GitGraphCommit['refs'] = []): GitGraphCommit {
  return {
    hash: hash.repeat(40), parents: [], author: 'T', email: 't@example.com', date: '2026-11-29T00:00:00Z',
    committerDate: '2026-11-29T00:00:00Z', subject, refs, isHead: false,
  }
}

function snapshot(commits: readonly GitGraphCommit[], topicTip: string, focus?: GitGraphSnapshot['focus']): GitGraphSnapshot {
  return {
    path: '/repo',
    state: 'ready',
    branch: 'main',
    head: commits[0]?.hash ?? null,
    remotes: [],
    branches: [
      { name: 'main', hash: commits[0]?.hash ?? 'a'.repeat(40), kind: 'local', isCurrent: true },
      { name: 'topic', hash: topicTip, kind: 'local', isCurrent: false },
    ],
    workingTree: { changed: false, summary: 'clean' },
    commits: [...commits],
    hasMore: false,
    searchTruncated: false,
    ...(focus === undefined ? {} : { focus }),
  }
}

const A = commit('a', 'needle A', [{ kind: 'head', name: 'main' }])
const B = commit('b', 'needle B')
const TIP = commit('c', 'tip', [{ kind: 'head', name: 'topic' }])
const ROOT = commit('d', 'root')
const TOPIC_A = commit('a', 'needle A', [{ kind: 'head', name: 'main' }, { kind: 'head', name: 'topic' }])
const LATER = commit('e', 'later tip', [{ kind: 'head', name: 'topic' }])

let host: HTMLDivElement
let root: Root
let fixture: ReturnType<typeof harness>

beforeEach(() => {
  window.localStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  fixture = harness()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0))
  vi.stubGlobal('ResizeObserver', class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  })
})

afterEach(() => {
  act(() => { root.unmount() })
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function render(): Promise<void> {
  const props = {
    t,
    sessionId: 'session',
    repositories: async () => ok({ workspace: '/repo', main: '/repo', repositories: [{ id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false }] }),
    forRepository: () => fixture.readers,
  } as unknown as Parameters<typeof GitGraphView>[0]
  act(() => { root.render(<GitGraphView {...props} />) })
  await flush()
}

async function resolve(call: ReadCall, value: GitGraphSnapshot): Promise<void> {
  await act(async () => {
    call.resolve(value)
    await Promise.resolve()
    await Promise.resolve()
  })
}

function button(label: string): HTMLButtonElement {
  const found = [...host.querySelectorAll<HTMLButtonElement>('button')].find(item => item.getAttribute('aria-label') === label)
  if (found === undefined) throw new Error(`Missing button ${label}`)
  return found
}

function row(hash: string): HTMLElement | null {
  return host.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`)
}

describe('branch action review regressions', () => {
  it('keeps the located tip selected while Find navigates and clamps its match index', async () => {
    await render()
    await resolve(fixture.calls[0]!, snapshot([A, B, TIP, ROOT], TIP.hash))

    act(() => { button(en['toolbar.find']).click() })
    const input = host.querySelector<HTMLInputElement>(`input[aria-label="${en['find.aria']}"]`)
    if (input === null) throw new Error('Find input is missing')
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, 'needle')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    act(() => { button(en['find.next']).click() })
    expect(row(B.hash)?.getAttribute('data-find-current')).toBe('true')
    expect(row(B.hash)?.getAttribute('aria-pressed')).toBe('false')

    const topic = host.querySelector<HTMLButtonElement>('[data-branch-ref="refs/heads/topic"]')
    if (topic === null) throw new Error('Topic branch label is missing')
    act(() => { topic.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })) })
    const focus = host.querySelector<HTMLButtonElement>('[data-menu-action="focus"]')
    if (focus === null) throw new Error('Focus action is missing')
    act(() => { focus.click() })

    expect(fixture.calls).toHaveLength(2)
    expect(fixture.calls[1]?.request.locate).toBe(true)
    await resolve(fixture.calls[1]!, snapshot([TIP, A, ROOT], TIP.hash,
      { ref: 'refs/heads/topic', tip: TIP.hash, search: '', glob: [] }))
    expect(fixture.calls).toHaveLength(2)

    expect(host.querySelector('[data-find-bar]')).not.toBeNull()
    expect(row(TIP.hash)?.getAttribute('aria-pressed')).toBe('true')
    expect(document.activeElement).toBe(row(TIP.hash))
    expect(row(A.hash)?.querySelector('.dsh-git-graph-find-highlight')).not.toBeNull()

    act(() => { button(en['find.next']).click() })
    expect(row(A.hash)?.getAttribute('data-find-current')).toBe('true')
    expect(row(TIP.hash)?.getAttribute('aria-pressed')).toBe('true')
  })

  it('does not abort an independent refresh just because a branch menu opens', async () => {
    await render()
    await resolve(fixture.calls[0]!, snapshot([TOPIC_A], TOPIC_A.hash))

    act(() => { button(en['toolbar.refresh']).click() })
    await flush()
    expect(fixture.calls).toHaveLength(2)
    const refresh = fixture.calls[1]!

    const topic = host.querySelector<HTMLButtonElement>('[data-branch-ref="refs/heads/topic"]')
    if (topic === null) throw new Error('Topic branch label is missing')
    act(() => { topic.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })) })
    expect(host.querySelector('[data-branch-menu]')).not.toBeNull()
    expect(refresh.signal.aborted).toBe(false)

    await resolve(refresh, snapshot([LATER], LATER.hash))
    await act(async () => { await new Promise(resolve => window.setTimeout(resolve, 0)) })
    expect(row(LATER.hash)).not.toBeNull()
    expect(host.querySelector('[data-branch-menu]')).toBeNull()
    const section = host.querySelector<HTMLElement>('[data-git-graph]')
    expect(section?.contains(document.activeElement)).toBe(true)
  })
})
