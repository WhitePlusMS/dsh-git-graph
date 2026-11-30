// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GitGraphView } from '../src/client/GitGraphView.tsx'
import { en } from '../src/client/locales.ts'
import { DEFAULT_DISPLAY_SETTINGS } from '../src/client/settings.ts'
import type {
  GitGraphAddTagRequest, GitGraphCommit, GitGraphCommitDetails, GitGraphMetadata, GitGraphQuery,
  GitGraphRepositories, GitGraphSnapshot,
} from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

type ViewProps = Parameters<typeof GitGraphView>[0]
type Readers = ReturnType<ViewProps['forRepository']>

const H = (char: string) => char.repeat(40)
const DATE = '2024-01-01T00:00:00.000Z'
const MAIN = H('a')
const FEATURE = H('b')
const OLD_TAG_OBJECT = H('c')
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
const METADATA: GitGraphMetadata = {
  tags: [{
    name: 'v1', annotated: true, objectHash: OLD_TAG_OBJECT, targetHash: FEATURE, detail: null,
  }],
  stashes: [],
  config: { dialogAddTagPushToRemote: false, dialogAddTagType: 'annotated', signTags: false, pushDefault: null },
}

function translate(key: string, params?: Record<string, string | number>): string {
  const template = (en as Record<string, string>)[key] ?? key
  return params === undefined ? template : template.replace(/\{(\w+)\}/gu, (_, name: string) => String(params[name] ?? `{${name}}`))
}
const t = translate as unknown as ViewProps['t']
const ok = <T,>(value: T): RemoteResult<T> => ({ ok: true, value }) as RemoteResult<T>
const failed = <T,>(code: string, message: string): RemoteResult<T> =>
  ({ ok: false, error: { code, message } }) as unknown as RemoteResult<T>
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
  readonly requests: GitGraphAddTagRequest[]
}

function harness(): Harness {
  const requests: GitGraphAddTagRequest[] = []
  const props = (): ViewProps => {
    const readers: Readers = {
      avatars: async () => ok({ avatars: [] }),
      read: async (_request: GitGraphQuery) => ok(SNAPSHOT),
      readCommit: async ({ hash }) => ok(detailsFor(hash)),
      readFile: unused, readFileDiff: unused, readWorkingTree: unused, readWorkingTreeFile: unused,
      metadata: async () => ok(METADATA),
      compare: unused, checkout: unused, trackingCheckout: unused,
      addTag: async (request, _signal) => {
        requests.push(request)
        if (request.tagName === 'v1' && request.force !== true) {
          return failed('gitGraph/tag-exists', 'Tag v1 already exists')
        }
        return ok({
          ref: `refs/tags/${request.tagName}`, name: request.tagName, objectHash: FEATURE,
          targetHash: FEATURE, annotated: request.annotated,
        })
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
  for (let index = 0; index < 12; index += 1) await act(async () => { await Promise.resolve() })
}

function required<T extends Element>(value: T | null): T {
  if (value === null) throw new Error('missing test element')
  return value
}
const row = (hash: string) => required(host.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`))
const menu = () => host.querySelector<HTMLElement>('[data-commit-menu]')
const dialog = () => host.querySelector<HTMLElement>('[data-add-tag]')

function openFromKeyboard(hash: string): void {
  const target = row(hash)
  act(() => {
    target.focus()
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }))
  })
}

function setInput(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
  act(() => {
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

describe('add tag collision confirmation', () => {
  it('keeps every field and submits a different name without forcing when choosing another name', async () => {
    const view = harness()
    act(() => { root.render(<GitGraphView {...view.props()} />) })
    await settle()

    openFromKeyboard(FEATURE)
    act(() => { required(menu()?.querySelector<HTMLButtonElement>('[data-commit-action="add-tag"]') ?? null).click() })
    await settle()

    const panel = required(dialog())
    setInput(required(panel.querySelector<HTMLInputElement>('[data-add-tag-name]')), 'v1')
    setInput(required(panel.querySelector<HTMLTextAreaElement>('[data-add-tag-message]')), 'release message')
    act(() => { required(panel.querySelector<HTMLFormElement>('form')).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    await settle()

    const confirmation = required(dialog()?.querySelector<HTMLElement>('[data-add-tag-conflict]') ?? null)
    expect(confirmation.getAttribute('data-add-tag-existing-object')).toBe(OLD_TAG_OBJECT)
    const chooseAnother = required([...confirmation.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent === en['addTag.chooseAnother']) ?? null)
    act(() => { chooseAnother.click() })
    await settle()

    // The form returns with the same values; nothing was overwritten.
    expect(view.requests).toEqual([{
      commitHash: FEATURE, tagName: 'v1', annotated: true, message: 'release message',
    }])
    const form = required(dialog())
    expect(required(form.querySelector<HTMLInputElement>('[data-add-tag-name]')).value).toBe('v1')
    expect(required(form.querySelector<HTMLSelectElement>('[data-add-tag-type]')).value).toBe('annotated')
    expect(required(form.querySelector<HTMLTextAreaElement>('[data-add-tag-message]')).value).toBe('release message')

    setInput(required(form.querySelector<HTMLInputElement>('[data-add-tag-name]')), 'v2')
    act(() => { required(form.querySelector<HTMLFormElement>('form')).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })) })
    await settle()

    expect(view.requests).toHaveLength(2)
    expect(view.requests[1]).toEqual({ commitHash: FEATURE, tagName: 'v2', annotated: true, message: 'release message' })
    expect(view.requests.every(request => request.force !== true)).toBe(true)
    expect(dialog()).toBeNull()
  })
})
