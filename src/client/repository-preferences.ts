/**
 * Client-only repository discovery preferences keyed by the canonical DSH
 * workspace root. Host validation remains authoritative on every access; this
 * module only stores bounded relative identifiers and display state.
 */
import type { GitGraphRepository, GitGraphRepositoryId } from '../domain.ts'
import {
  isRepositoryId,
  MAX_ADDED_REPOSITORIES,
  MAX_REPOSITORY_PATH_LENGTH,
  MAX_REPOSITORY_SCAN_DEPTH,
  normalizeRepositoryPath,
  repositoryIgnoreKey,
} from '../domain.ts'

export interface RepositoryPreferences {
  /** Last depth applied by Scan/Refresh. Fresh workspaces start at zero. */
  readonly scanDepth: number
  /** Workspace-relative paths explicitly added by the user. */
  readonly added: readonly string[]
  /** Repository identities removed from the graph list. */
  readonly ignored: readonly string[]
}

export const DEFAULT_REPOSITORY_PREFERENCES: RepositoryPreferences = {
  scanDepth: 0,
  added: [],
  ignored: [],
}

const STORAGE_PREFIX = 'dsh-git-graph:repos:'
const MAX_IGNORED_REPOSITORIES = 200
const MAX_IGNORED_KEY = MAX_REPOSITORY_PATH_LENGTH + 8

function storageKey(workspace: string): string {
  return `${STORAGE_PREFIX}${workspace}`
}

function stringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return []
  const result: string[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (typeof item !== 'string' || item.length > MAX_IGNORED_KEY || seen.has(item)) continue
    seen.add(item)
    result.push(item)
    if (result.length >= limit) break
  }
  return result
}

/** Load one workspace's preferences, dropping malformed or unbounded values. */
export function loadRepositoryPreferences(workspace: string): RepositoryPreferences {
  if (typeof window === 'undefined' || typeof workspace !== 'string' || workspace.length === 0) {
    return DEFAULT_REPOSITORY_PREFERENCES
  }
  try {
    const raw = window.localStorage.getItem(storageKey(workspace))
    if (raw === null) return DEFAULT_REPOSITORY_PREFERENCES
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_REPOSITORY_PREFERENCES
    const value = parsed as Record<string, unknown>
    const depth = typeof value.scanDepth === 'number' && Number.isSafeInteger(value.scanDepth)
      && value.scanDepth >= 0 && value.scanDepth <= MAX_REPOSITORY_SCAN_DEPTH
      ? value.scanDepth : 0
    const added: string[] = []
    const addedSeen = new Set<string>()
    for (const item of stringList(value.added, MAX_ADDED_REPOSITORIES)) {
      const path = normalizeRepositoryPath(item)
      if (path === null || addedSeen.has(path)) continue
      addedSeen.add(path)
      added.push(path)
    }
    const ignored = stringList(value.ignored, MAX_IGNORED_REPOSITORIES)
      .filter(item => item === 'main' || isRepositoryId(item))
    return { scanDepth: depth, added, ignored }
  } catch {
    return DEFAULT_REPOSITORY_PREFERENCES
  }
}

/** Persist one workspace's preferences; storage failures stay non-fatal. */
export function saveRepositoryPreferences(workspace: string, preferences: RepositoryPreferences): void {
  if (typeof window === 'undefined' || typeof workspace !== 'string' || workspace.length === 0) return
  try {
    window.localStorage.setItem(storageKey(workspace), JSON.stringify(preferences))
  } catch {
    // The repository list remains usable without persistence.
  }
}

export function isRepositoryHidden(repository: GitGraphRepository, ignored: readonly string[]): boolean {
  return ignored.includes(repositoryIgnoreKey(repository.id))
}

/**
 * Keep a still-valid selection. A stale or ignored selection falls back to the
 * main repository when visible. Other workspaces deliberately keep no selection
 * until the user chooses one, so a scan does not close the open list. An
 * explicit removal may ask for the first valid repository instead.
 */
export function nextRepository(entries: readonly GitGraphRepository[],
  current: GitGraphRepositoryId | undefined, ignored: readonly string[], firstWhenUnselected = false): GitGraphRepositoryId | undefined {
  const visible = entries.filter(repository => repository.available && !isRepositoryHidden(repository, ignored))
  if (current !== undefined && visible.some(repository => repository.id === current)) return current
  const main = visible.find(repository => repository.kind === 'main')
  if (main !== undefined) return main.id
  return firstWhenUnselected ? visible[0]?.id : undefined
}
