// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS } from '../src/client/settings.ts'
import type {
  GitGraphCommit, GitGraphCommitDetails, GitGraphCreateBranchRequest, GitGraphCreateBranchResult,
  GitGraphQuery, GitGraphRepositories, GitGraphSnapshot,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>

const H = (char: string) => char.repeat(40)
const DATE = '2024-01-01T00:00:00.000Z'
const MAIN = H('a')
const FEATURE = H('b')
const COMMITS: readonly GitGraphCommit[] = [
  {
    hash: MAIN, parents: [FEATURE], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'main tip', isHead: true, refs: [{ kind: 'head', name: 'main' }],
  },
  {
    hash: FEATURE, parents: [], author: 'Ada', email: 'ada@example.com', date: DATE, committerDate: DATE,
    subject: 'feature tip', isHead: false, refs: [{ kind: 'head', name: 'feature' }],
  },
]
const SNAPSHOT: GitGraphSnapshot = {
  path: '/repo', state: 'ready', branch: 'main', head: MAIN, remotes: [],
  branches: [
    { name: 'main', hash: MAIN, kind: 'local', isCurrent: true },
    { name: 'feature', hash: FEATURE, kind: 'local', isCurrent: false },
  ],
  workingTree: { changed: false, summary: '' }, commits: [...COMMITS], hasMore: false, searchTruncated: false,
}
const REPOSITORIES: GitGraphRepositories = {
  workspace: '/workspace', main: '/repo',
  repositories: [{ id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false }],
}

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
  readonly requests: GitGraphCreateBranchRequest[]
}

function harness(): Harness {
  const requests: GitGraphCreateBranchRequest[] = []
  const props = (): ViewProps => {
    const readers: Readers = {
      avatars: async () => ok({ avatars: [] }),
      read: async (_request: GitGraphQuery) => ok(SNAPSHOT),
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused, readFileDiff: unused, readWorkingTree: unused, readWorkingTreeFile: unused,
      metadata: async () => ok({ tags: [], stashes: [], config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null } }),
      compare: unused, checkout: unused, trackingCheckout: unused,
      createBranch: async (request, _signal) => {
        requests.push(request)
        const result: GitGraphCreateBranchResult = {
          ref: `refs/heads/${request.branchName}`, branch: request.branchName,
          commitHash: request.commitHash, head: request.checkout ? request.commitHash : MAIN,
          checkout: request.checkout, checkedOut: request.checkout,
        }
        return ok(result)
      },
    }
    return {
      sessionId: 'session', t,
      repositories: async () => ok(REPOSITORIES),
      forRepository: () => readers,
    } as unknown as ViewProps
  }
  return { props, requests }
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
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
  for (let index = 0; index < 8; index += 1) await act(async () => { await Promise.resolve() })
}

function required<T extends Element>(value: T | null): T {
  if (value === null) throw new Error('missing test element')
  return value
}
const row = (hash: string) => required(host.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`))
const menu = () => host.querySelector<HTMLElement>('[data-commit-menu]')
const dialog = () => host.querySelector<HTMLElement>('[data-create-branch]')

function openFromKeyboard(hash: string): void {
  const target = row(hash)
  act(() => {
    target.focus()
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }))
  })
}

function setInput(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  act(() => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('create branch confirmation', () => {
  it('opens from the commit menu, cancels without a write, and submits the fixed commit', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()

    openFromKeyboard(FEATURE)
    expect(menu()).not.toBeNull()
    const action = required(menu()?.querySelector<HTMLButtonElement>('[data-commit-action="create-branch"]') ?? null)
    expect(action.textContent).toBe(en['commit.createBranch'])
    act(() => { action.click() })
    await settle()

    const panel = required(dialog())
    expect(panel.getAttribute('aria-label')).toBe(en['createBranch.aria'])
    expect(panel.getAttribute('data-create-branch-hash')).toBe(FEATURE)
    expect(panel.textContent).toContain('repo')
    expect(panel.textContent).toContain(FEATURE.slice(0, 8))
    const name = required(panel.querySelector<HTMLInputElement>('[data-create-branch-name]'))
    const checkout = required(panel.querySelector<HTMLInputElement>('[data-create-branch-checkout]'))
    expect(name.value).toBe('')
    expect(checkout.checked).toBe(false)
    expect(panel.querySelector('[role="alert"]')).toBeNull()

    act(() => { required(panel.querySelector<HTMLButtonElement>('[data-create-branch-cancel]')).click() })
    await settle()
    expect(dialog()).toBeNull()
    expect(view.requests).toHaveLength(0)
    expect(document.activeElement).toBe(row(FEATURE))

    openFromKeyboard(FEATURE)
    act(() => { required(menu()?.querySelector<HTMLButtonElement>('[data-commit-action="create-branch"]') ?? null).click() })
    await settle()
    const second = required(dialog())
    setInput(required(second.querySelector<HTMLInputElement>('[data-create-branch-name]')), 'feature-copy')
    act(() => { required(second.querySelector<HTMLFormElement>('form')).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    await settle()

    expect(view.requests).toEqual([{ commitHash: FEATURE, branchName: 'feature-copy', checkout: false }])
    expect(dialog()).toBeNull()
    const status = required(host.querySelector<HTMLElement>('[data-create-branch-feedback="success"]'))
    expect(status.getAttribute('data-create-branch-result')).toBe('feature-copy')
    expect(status.getAttribute('data-create-branch-tip')).toBe(FEATURE)
    expect(status.getAttribute('data-create-branch-checked-out')).toBe('false')
    expect(status.textContent).toContain(FEATURE.slice(0, 8))
  })
})
