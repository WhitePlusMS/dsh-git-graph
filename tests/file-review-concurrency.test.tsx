// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFileReview } from '../src/client/file-review.ts'
import { fileReviewStorageKey, loadFileReview } from '../src/client/settings.ts'
import * as settings from '../src/client/settings.ts'
import type { GitGraphFileChange } from '../src/domain.ts'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const REPOSITORY = '/repo/concurrent'
const BASE = 'b'.repeat(40)
const TARGET = 'a'.repeat(40)
const CHANGES: readonly GitGraphFileChange[] = [
  { type: 'M', oldPath: 'src/first.ts', newPath: 'src/first.ts', additions: 1, deletions: 0 },
  { type: 'M', oldPath: 'src/second.ts', newPath: 'src/second.ts', additions: 1, deletions: 0 },
  { type: 'M', oldPath: 'src/third.ts', newPath: 'src/third.ts', additions: 1, deletions: 0 },
]

function Probe({ label }: { readonly label: string }) {
  const review = useFileReview(REPOSITORY, 'commit', BASE, TARGET, CHANGES)
  return <section data-probe={label}>
    <span data-count>{review.active ? review.count : 'inactive'}</span>
    {review.active
      ? <button type="button" data-end onClick={review.end}>end</button>
      : <button type="button" data-start onClick={review.start}>start</button>}
    {review.active && CHANGES.map(change => <input key={change.newPath} type="checkbox" data-file={change.newPath}
      checked={review.checked.has(JSON.stringify([change.type, change.oldPath, change.newPath]))}
      onChange={event => review.onToggle(change, event.currentTarget.checked)}
      aria-label={change.newPath} />)}
  </section>
}

let host: HTMLDivElement
let roots: Root[] = []
let originalSetItem: Storage['setItem'] | undefined

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  window.localStorage.clear()
  let pending = Promise.resolve()
  vi.spyOn(settings, 'withFileReviewWrite').mockImplementation(callback => {
    pending = pending.then(callback)
    return pending
  })
})

afterEach(() => {
  for (const root of roots) act(() => { root.unmount() })
  roots = []
  host.remove()
  vi.restoreAllMocks()
  if (originalSetItem !== undefined) {
    Object.defineProperty(window.localStorage, 'setItem', { configurable: true, value: originalSetItem })
    originalSetItem = undefined
  }
  window.localStorage.clear()
})

function failWrites(): void {
  originalSetItem = window.localStorage.setItem
  Object.defineProperty(window.localStorage, 'setItem', {
    configurable: true,
    value: () => { throw new DOMException('Quota exceeded', 'QuotaExceededError') },
  })
}

async function settle(): Promise<void> {
  for (let index = 0; index < 4; index += 1) await act(async () => { await Promise.resolve() })
}

function mount(label: string): HTMLElement {
  const container = document.createElement('div')
  host.append(container)
  const root = createRoot(container)
  roots.push(root)
  act(() => { root.render(<Probe label={label} />) })
  return container
}

function probe(label: string): HTMLElement {
  const element = host.querySelector<HTMLElement>(`[data-probe="${label}"]`)
  if (element === null) throw new Error(`missing probe ${label}`)
  return element
}

function count(label: string): string {
  return probe(label).querySelector<HTMLElement>('[data-count]')?.textContent ?? ''
}

function checkbox(label: string, path: string): HTMLInputElement {
  const element = probe(label).querySelector<HTMLInputElement>(`[data-file="${path}"]`)
  if (element === null) throw new Error(`missing ${path} checkbox`)
  return element
}

async function click(element: Element): Promise<void> {
  act(() => { (element as HTMLElement).click() })
  await settle()
}

function dispatchStorage(): void {
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', {
      key: fileReviewStorageKey(REPOSITORY), storageArea: window.localStorage,
    }))
  })
}

describe('file review concurrency', () => {
  it('queues two writes submitted in the same turn under the repository lock', async () => {
    mount('A')
    mount('B')
    await click(probe('A').querySelector('[data-start]')!)
    await click(probe('B').querySelector('[data-start]')!)
    act(() => {
      checkbox('A', 'src/first.ts').click()
      checkbox('B', 'src/second.ts').click()
    })
    await settle()
    expect(count('B')).toBe('2')
    expect(loadFileReview({ repository: REPOSITORY, view: 'commit', base: BASE, target: TARGET }))
      .toMatchObject({ kind: 'active', files: [expect.stringContaining('first.ts'), expect.stringContaining('second.ts')] })
  })

  it('merges two stale views and refuses to resurrect a review ended elsewhere', async () => {
    mount('A')
    mount('B')
    await settle()

    await click(probe('A').querySelector('[data-start]')!)
    await click(probe('B').querySelector('[data-start]')!)
    expect(count('A')).toBe('0')
    expect(count('B')).toBe('0')

    await click(checkbox('A', 'src/first.ts'))
    expect(count('A')).toBe('1')
    expect(count('B')).toBe('0')

    // B still has the old empty view, but its single-file write merges instead
    // of replacing A's latest persisted progress.
    await click(checkbox('B', 'src/second.ts'))
    expect(count('B')).toBe('2')
    expect(checkbox('B', 'src/first.ts').checked).toBe(true)
    expect(checkbox('B', 'src/second.ts').checked).toBe(true)
    expect(loadFileReview({ repository: REPOSITORY, view: 'commit', base: BASE, target: TARGET }))
      .toEqual({ kind: 'active', files: [
        JSON.stringify(['M', 'src/first.ts', 'src/first.ts']),
        JSON.stringify(['M', 'src/second.ts', 'src/second.ts']),
      ] })

    // A ends the record; B's stale checkbox click must stay inactive instead of
    // recreating the review it no longer owns.
    await click(probe('A').querySelector('[data-end]')!)
    expect(count('B')).toBe('2')
    await click(checkbox('B', 'src/third.ts'))
    expect(count('B')).toBe('inactive')
    expect(probe('B').querySelector('[data-file]')).toBeNull()
    expect(loadFileReview({ repository: REPOSITORY, view: 'commit', base: BASE, target: TARGET }))
      .toEqual({ kind: 'inactive' })
  })

  it('keeps a file checked when two stale views both submit checked=true', async () => {
    mount('A')
    mount('B')
    await settle()
    await click(probe('A').querySelector('[data-start]')!)
    await click(probe('B').querySelector('[data-start]')!)
    await click(checkbox('A', 'src/first.ts'))
    expect(count('A')).toBe('1')
    expect(count('B')).toBe('0')

    // B's checkbox still rendered unchecked, but its desired state is true. It
    // must not invert A's stored true and remove the file.
    await click(checkbox('B', 'src/first.ts'))
    expect(checkbox('B', 'src/first.ts').checked).toBe(true)
    expect(count('B')).toBe('1')
    expect(loadFileReview({ repository: REPOSITORY, view: 'commit', base: BASE, target: TARGET }))
      .toEqual({ kind: 'active', files: [JSON.stringify(['M', 'src/first.ts', 'src/first.ts'])] })
  })

  it('keeps temporary progress when setItem fails', async () => {
    mount('A')
    await settle()
    failWrites()

    // Initial start fails to persist but stays usable in this page.
    await click(probe('A').querySelector('[data-start]')!)
    expect(count('A')).toBe('0')
    await click(checkbox('A', 'src/first.ts'))
    await click(checkbox('A', 'src/second.ts'))
    expect(count('A')).toBe('2')
    await click(checkbox('A', 'src/first.ts'))
    expect(count('A')).toBe('1')

    // Ending still exits even though removing the record also cannot be written.
    await click(probe('A').querySelector('[data-end]')!)
    expect(count('A')).toBe('inactive')
    expect(probe('A').querySelector('[data-file]')).toBeNull()
  })

  it('does not drop unsaved checks after a later write failure', async () => {
    mount('A')
    await settle()
    await click(probe('A').querySelector('[data-start]')!)
    await click(checkbox('A', 'src/first.ts'))
    expect(count('A')).toBe('1')

    failWrites()
    await click(checkbox('A', 'src/second.ts'))
    expect(count('A')).toBe('2')
    // The stored record still only has first.ts. This next operation must use
    // this page's temporary {first,second} set, not reset to the stored one.
    await click(checkbox('A', 'src/first.ts'))
    expect(count('A')).toBe('1')
    expect(checkbox('A', 'src/second.ts').checked).toBe(true)
    await click(checkbox('A', 'src/third.ts'))
    expect(count('A')).toBe('2')
  })

  it('syncs another page through a storage event', async () => {
    mount('A')
    mount('B')
    await settle()
    await click(probe('A').querySelector('[data-start]')!)
    await click(probe('B').querySelector('[data-start]')!)
    await click(checkbox('A', 'src/first.ts'))

    dispatchStorage()
    await settle()
    expect(count('B')).toBe('1')
    expect(checkbox('B', 'src/first.ts').checked).toBe(true)

    await click(checkbox('B', 'src/second.ts'))
    expect(count('B')).toBe('2')
    await click(probe('A').querySelector('[data-end]')!)
    dispatchStorage()
    await settle()
    expect(count('B')).toBe('inactive')
    expect(probe('B').querySelector('[data-file]')).toBeNull()
  })
})
