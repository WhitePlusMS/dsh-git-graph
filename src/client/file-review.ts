import { useEffect, useRef, useState } from 'react'
import type { GitGraphFileChange } from '../domain.ts'
import {
  clearFileReview,
  fileChangeReviewKey,
  fileReviewStorageKey,
  loadFileReview,
  startFileReview,
  toggleFileReview,
  type FileReviewScope,
  type FileReviewView,
} from './settings.ts'

/** Per-row binding shared by the flat list and the folder tree. */
export interface FileReviewBinding {
  readonly active: boolean
  readonly checked: ReadonlySet<string>
  readonly onToggle: (change: GitGraphFileChange, checked: boolean) => void
}

export interface FileReviewState extends FileReviewBinding {
  readonly count: number
  readonly total: number
  /** A warning for the current surface; the in-memory review still works. */
  readonly storageUnavailable: boolean
  readonly start: () => void
  readonly end: () => void
}

interface ReviewState {
  readonly scope: string
  readonly active: boolean
  readonly checked: ReadonlySet<string>
  readonly storageUnavailable: boolean
}

const EMPTY_CHECKED: ReadonlySet<string> = new Set<string>()

function scopeKey(scope: FileReviewScope): string {
  return JSON.stringify([scope.repository, scope.view, scope.base, scope.target])
}

function loadState(scope: FileReviewScope, key: string): ReviewState {
  const saved = loadFileReview(scope)
  return {
    scope: key,
    active: saved.kind === 'active',
    checked: saved.kind === 'active' ? new Set(saved.files) : EMPTY_CHECKED,
    storageUnavailable: saved.kind === 'unavailable',
  }
}

/**
 * Review progress for one exact commit or comparison scope. A key change never
 * exposes the previous scope's checks while the replacement record is loading.
 */
export function useFileReview(repository: string, view: FileReviewView, base: string, target: string,
  changes: readonly GitGraphFileChange[]): FileReviewState {
  const scope: FileReviewScope = { repository, view, base, target }
  const key = scopeKey(scope)
  const [state, setState] = useState<ReviewState>(() => loadState(scope, key))
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    const next = loadState({ repository, view, base, target }, key)
    stateRef.current = next
    setState(next)
    // The scope string already contains every identity field.
  }, [key, repository, view, base, target])

  // Storage events arrive only in other same-origin pages. Reload this exact
  // scope so a review started, changed or ended there is reflected here.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    const storageKey = fileReviewStorageKey(repository)
    const onStorage = (event: StorageEvent): void => {
      if (event.key !== null && event.key !== storageKey) return
      const next = loadState({ repository, view, base, target }, key)
      stateRef.current = next
      setState(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, repository, view, base, target])

  const active = state.scope === key && state.active
  const checked = state.scope === key ? state.checked : EMPTY_CHECKED
  const storageUnavailable = state.scope === key && state.storageUnavailable
  const fileKeys = new Set(changes.map(fileChangeReviewKey))

  const write = (nextActive: boolean, nextChecked: ReadonlySet<string>, failed: boolean): void => {
    const next: ReviewState = { scope: key, active: nextActive, checked: nextChecked, storageUnavailable: failed }
    stateRef.current = next
    setState(next)
  }

  const start = (): void => {
    const result = startFileReview({ repository, view, base, target })
    if (result.kind === 'active') write(true, new Set(result.files), !result.saved)
    else write(true, EMPTY_CHECKED, true)
  }

  const end = (): void => {
    const saved = clearFileReview({ repository, view, base, target })
    write(false, EMPTY_CHECKED, !saved)
  }

  const onToggle = (change: GitGraphFileChange, nextChecked: boolean): void => {
    const current = stateRef.current
    if (current.scope !== key || !current.active) return
    const changeKey = fileChangeReviewKey(change)
    if (!fileKeys.has(changeKey)) return
    const apply = (next: ReadonlySet<string>, failed: boolean): void => {
      // Like Git Graph, completing all files ends this review.
      if (nextChecked && fileKeys.size > 0 && [...fileKeys].every(file => next.has(file))) end()
      else write(true, next, failed)
    }
    // Once a write has failed, keep this page's temporary review local until it
    // is ended or restarted. The next operation must not fall back to the older
    // stored record and discard unsaved checks.
    if (current.storageUnavailable) {
      const next = new Set(current.checked)
      if (nextChecked) next.add(changeKey)
      else next.delete(changeKey)
      apply(next, true)
      return
    }
    const result = toggleFileReview({ repository, view, base, target }, changeKey, nextChecked)
    if (result.kind === 'active') {
      apply(new Set(result.files), !result.saved)
      return
    }
    if (result.kind === 'inactive') {
      // A later storage event normally handles this, but a stale file action
      // must not recreate a review that another page has already ended.
      write(false, EMPTY_CHECKED, false)
      return
    }
    // Storage is unavailable; preserve the existing in-memory interaction.
    const next = new Set(current.checked)
    if (nextChecked) next.add(changeKey)
    else next.delete(changeKey)
    apply(next, true)
  }

  let count = 0
  for (const changeKey of fileKeys) {
    if (checked.has(changeKey)) count += 1
  }

  return {
    active,
    checked,
    onToggle,
    count,
    total: fileKeys.size,
    storageUnavailable,
    start,
    end,
  }
}
