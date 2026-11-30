import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearFileReview,
  fileChangeReviewKey,
  loadFileReview,
  startFileReview,
  toggleFileReview,
  type FileReviewScope,
} from '../src/client/settings.ts'
import type { GitGraphFileChange } from '../src/domain.ts'

const M = 'a'.repeat(40)
const P = 'b'.repeat(40)

function change(type: GitGraphFileChange['type'], oldPath: string, newPath: string): GitGraphFileChange {
  return { type, oldPath, newPath, additions: 1, deletions: 0 }
}

describe('file review persistence', () => {
  let storage: Map<string, string>

  beforeEach(() => {
    storage = new Map()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    })
  })

  afterEach(() => { vi.unstubAllGlobals() })

  it('keeps commit and comparison scopes separate and preserves base → target order', () => {
    const commit: FileReviewScope = { repository: '/repo/A', view: 'commit', base: P, target: M }
    const comparison: FileReviewScope = { repository: '/repo/A', view: 'comparison', base: P, target: M }
    const reverse: FileReviewScope = { repository: '/repo/A', view: 'comparison', base: M, target: P }
    const file = fileChangeReviewKey(change('M', 'src/a.ts', 'src/a.ts'))

    expect(startFileReview(commit)).toEqual({ kind: 'active', files: [], saved: true })
    expect(startFileReview(comparison)).toEqual({ kind: 'active', files: [], saved: true })
    expect(toggleFileReview(commit, file, true)).toEqual({ kind: 'active', files: [file], saved: true })
    expect(loadFileReview(commit)).toEqual({ kind: 'active', files: [file] })
    expect(loadFileReview(comparison)).toEqual({ kind: 'active', files: [] })
    expect(loadFileReview(reverse)).toEqual({ kind: 'inactive' })

    expect(clearFileReview(comparison)).toBe(true)
    expect(loadFileReview(comparison)).toEqual({ kind: 'inactive' })
    expect(loadFileReview(commit)).toEqual({ kind: 'active', files: [file] })
  })

  it('uses type, old path and new path, while the repository and empty root base stay exact', () => {
    const root: FileReviewScope = { repository: '/repo/A', view: 'commit', base: '', target: M }
    const sameNewPath = [
      fileChangeReviewKey(change('A', 'src/shared.ts', 'src/shared.ts')),
      fileChangeReviewKey(change('A', 'lib/shared.ts', 'lib/shared.ts')),
      fileChangeReviewKey(change('R', 'old/shared.ts', 'src/shared.ts')),
      fileChangeReviewKey(change('M', 'src/shared.ts', 'src/shared.ts')),
    ]
    expect(new Set(sameNewPath).size).toBe(4)
    expect(startFileReview(root)).toEqual({ kind: 'active', files: [], saved: true })
    expect(toggleFileReview(root, sameNewPath[0]!, true)).toEqual({ kind: 'active', files: [sameNewPath[0]], saved: true })
    expect(toggleFileReview(root, sameNewPath[2]!, true)).toEqual({
      kind: 'active', files: [sameNewPath[0], sameNewPath[2]], saved: true,
    })
    expect(loadFileReview(root)).toEqual({ kind: 'active', files: [sameNewPath[0], sameNewPath[2]] })
    expect(loadFileReview({ ...root, repository: '/repo/a' })).toEqual({ kind: 'inactive' })
    expect(loadFileReview({ ...root, base: P })).toEqual({ kind: 'inactive' })
  })

  it('degrades corrupt records to inactive and lets a later start replace them', () => {
    storage.set('dsh-git-graph:r:/repo/A', '{not-json')
    const scope: FileReviewScope = { repository: '/repo/A', view: 'comparison', base: P, target: M }
    expect(loadFileReview(scope)).toEqual({ kind: 'inactive' })
    const file = fileChangeReviewKey(change('D', 'gone.ts', 'gone.ts'))
    expect(startFileReview(scope)).toEqual({ kind: 'active', files: [], saved: true })
    expect(toggleFileReview(scope, file, true)).toEqual({ kind: 'active', files: [file], saved: true })
    expect(loadFileReview(scope)).toEqual({ kind: 'active', files: [file] })

    storage.set('dsh-git-graph:r:/repo/A', JSON.stringify({
      version: 1,
      reviews: [
        { view: 'commit', base: P, target: M, files: ['bad', file, 42, file] },
        { view: 'bogus', base: P, target: M, files: [file] },
      ],
    }))
    expect(loadFileReview({ ...scope, view: 'commit' })).toEqual({ kind: 'active', files: [file] })
    expect(loadFileReview({ ...scope, view: 'comparison' })).toEqual({ kind: 'inactive' })
  })

  it('reports unavailable storage without throwing', () => {
    vi.stubGlobal('window', { get localStorage(): Storage { throw new DOMException('Blocked', 'SecurityError') } })
    const scope: FileReviewScope = { repository: '/repo/A', view: 'commit', base: P, target: M }
    expect(loadFileReview(scope)).toEqual({ kind: 'unavailable' })
    expect(startFileReview(scope)).toEqual({ kind: 'unavailable' })
    expect(toggleFileReview(scope, fileChangeReviewKey(change('M', 'a.ts', 'a.ts')), true)).toEqual({ kind: 'unavailable' })
    expect(clearFileReview(scope)).toBe(false)
  })

  it('merges per-file writes from two stale views and never resurrects an ended review', () => {
    const scope: FileReviewScope = { repository: '/repo/A', view: 'commit', base: P, target: M }
    const first = fileChangeReviewKey(change('M', 'src/first.ts', 'src/first.ts'))
    const second = fileChangeReviewKey(change('M', 'src/second.ts', 'src/second.ts'))
    const third = fileChangeReviewKey(change('M', 'src/third.ts', 'src/third.ts'))

    // Both pages loaded the same empty, already-started review.
    expect(startFileReview(scope)).toEqual({ kind: 'active', files: [], saved: true })
    expect(startFileReview(scope)).toEqual({ kind: 'active', files: [], saved: true })
    expect(toggleFileReview(scope, first, true)).toEqual({ kind: 'active', files: [first], saved: true })

    // The second view still believes the set is empty, but its checkbox merges
    // against the latest record rather than replacing it.
    expect(toggleFileReview(scope, second, true)).toEqual({ kind: 'active', files: [first, second], saved: true })
    expect(loadFileReview(scope)).toEqual({ kind: 'active', files: [first, second] })

    // Restarting from a stale inactive/active view is idempotent, not a reset.
    expect(startFileReview(scope)).toEqual({ kind: 'active', files: [first, second], saved: true })
    expect(loadFileReview(scope)).toEqual({ kind: 'active', files: [first, second] })

    // The other page ends the review; a stale checkbox must not bring it back.
    expect(clearFileReview(scope)).toBe(true)
    expect(toggleFileReview(scope, third, true)).toEqual({ kind: 'inactive' })
    expect(loadFileReview(scope)).toEqual({ kind: 'inactive' })
  })

  it('writes the checkbox target state idempotently', () => {
    const scope: FileReviewScope = { repository: '/repo/A', view: 'commit', base: P, target: M }
    const file = fileChangeReviewKey(change('M', 'src/same.ts', 'src/same.ts'))
    expect(startFileReview(scope)).toEqual({ kind: 'active', files: [], saved: true })

    // A stale page that still shows this file unchecked must not undo another
    // page's checked=true write by inverting the latest stored value.
    expect(toggleFileReview(scope, file, true)).toEqual({ kind: 'active', files: [file], saved: true })
    expect(toggleFileReview(scope, file, true)).toEqual({ kind: 'active', files: [file], saved: true })
    expect(loadFileReview(scope)).toEqual({ kind: 'active', files: [file] })

    expect(toggleFileReview(scope, file, false)).toEqual({ kind: 'active', files: [], saved: true })
    expect(toggleFileReview(scope, file, false)).toEqual({ kind: 'active', files: [], saved: true })
    expect(loadFileReview(scope)).toEqual({ kind: 'active', files: [] })
  })
})
