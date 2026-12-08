/**
 * Client-only display settings keyed by the canonical Git working-tree path.
 */

import type { GitGraphFileChange } from '../domain.ts'
import { localBranchNameFromRef, MAX_BRANCH_FILTER, MAX_COMMITS, remoteTrackingNameFromRef } from '../domain.ts'

export type GraphDateFormat = 'short' | 'full' | 'local'
export type GraphStyle = 'compact' | 'full'
export type GraphPalette = 'classic' | 'accessible'
export type DateSource = 'author' | 'committer'
export type AvatarSource = 'auto' | 'gravatar'
export type CommitColumn = 'description' | 'date' | 'author' | 'hash'

/** Width bounds apply equally to persisted settings, pointer and keyboard input. */
export const COLUMN_LIMITS: Record<CommitColumn, readonly [number, number]> = {
  description: [180, 1200], date: [80, 360], author: [80, 480], hash: [76, 200],
}
export function clampColumnWidth(column: CommitColumn, width: number): number {
  const [min, max] = COLUMN_LIMITS[column]
  return Math.round(Math.min(max, Math.max(min, width)))
}


export interface GitGraphDisplaySettings {
  readonly showDate: boolean
  readonly showAuthor: boolean
  readonly showHash: boolean
  readonly dateFormat: GraphDateFormat
  readonly graphStyle: GraphStyle
  readonly palette: GraphPalette
  readonly columnWidths: Readonly<Record<CommitColumn, number>>
  /** Fill available space until the description column is explicitly resized. */
  readonly fitDescription: boolean
  readonly combineReferences: boolean
  readonly dateSource: DateSource
  readonly richText: boolean
  readonly onlineAvatarsEnabled: boolean
  readonly avatarSource: AvatarSource
  /** Deep-history page controls; 100 remains the default initial page. */
  readonly historyInitial: number
  readonly historyIncrement: number
  readonly historyAuto: boolean
  readonly historyReflog: boolean
  /** Object and ancestry visibility controls. */
  readonly showTags: boolean
  readonly showBranches: boolean
  readonly showStashes: boolean
  readonly dimNonHeadAncestors: boolean
  /** Which commit context-menu commands are offered. */
  readonly menuCopyHash: boolean
  readonly menuCopySubject: boolean
  readonly menuCompare: boolean
  readonly menuCompareWorktree: boolean
  readonly hiddenRemotes: readonly string[]
  readonly menuHide: boolean
}

export const DEFAULT_DISPLAY_SETTINGS: GitGraphDisplaySettings = {
  showDate: true,
  showAuthor: true,
  showHash: true,
  dateFormat: 'short',
  graphStyle: 'full',
  palette: 'classic',
  columnWidths: { description: 360, date: 112, author: 140, hash: 88 },
  fitDescription: true,
  combineReferences: true,
  dateSource: 'author',
  richText: true,
  onlineAvatarsEnabled: false,
  avatarSource: 'auto',
  historyInitial: 100,
  historyIncrement: 100,
  historyAuto: false,
  historyReflog: false,
  showTags: true,
  showBranches: true,
  showStashes: true,
  dimNonHeadAncestors: false,
  menuCopyHash: true,
  menuCopySubject: true,
  menuCompare: true,
  menuCompareWorktree: true,
  hiddenRemotes: [],
  menuHide: true,
}

const STORAGE_PREFIX = 'dsh-git-graph:s:'

function storageKey(path: string): string {
  return `${STORAGE_PREFIX}${path}`
}

function isPartial(value: unknown): value is Partial<GitGraphDisplaySettings> {
  return typeof value === 'object' && value !== null
}

/** Load settings for a repository path, falling back to defaults on error. */
export function loadDisplaySettings(path: string): GitGraphDisplaySettings {
  if (typeof window === 'undefined') return DEFAULT_DISPLAY_SETTINGS
  try {
    const raw = window.localStorage.getItem(storageKey(path))
    if (raw === null) return DEFAULT_DISPLAY_SETTINGS
    const parsed: unknown = JSON.parse(raw)
    if (!isPartial(parsed)) return DEFAULT_DISPLAY_SETTINGS
    const bool = (value: unknown, fallback: boolean): boolean => typeof value === 'boolean' ? value : fallback
    const dateFormat = parsed.dateFormat === 'short' || parsed.dateFormat === 'full' || parsed.dateFormat === 'local'
      ? parsed.dateFormat
      : DEFAULT_DISPLAY_SETTINGS.dateFormat
    const graphStyle = parsed.graphStyle === 'compact' || parsed.graphStyle === 'full'
      ? parsed.graphStyle
      : DEFAULT_DISPLAY_SETTINGS.graphStyle
    const widths: unknown = parsed.columnWidths
    const width = (column: CommitColumn): number => {
      const value: unknown = typeof widths === 'object' && widths !== null && column in widths ? Reflect.get(widths, column) : undefined
      return typeof value === 'number' && Number.isFinite(value)
        ? clampColumnWidth(column, value) : DEFAULT_DISPLAY_SETTINGS.columnWidths[column]
    }
    const bounded = (value: unknown, fallback: number, min: number, max: number): number =>
      typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback
    return {
      showDate: bool(parsed.showDate, DEFAULT_DISPLAY_SETTINGS.showDate),
      showAuthor: bool(parsed.showAuthor, DEFAULT_DISPLAY_SETTINGS.showAuthor),
      showHash: bool(parsed.showHash, DEFAULT_DISPLAY_SETTINGS.showHash),
      dateFormat,
      graphStyle,
      palette: parsed.palette === 'accessible' ? 'accessible' : 'classic',
      columnWidths: { description: width('description'), date: width('date'), author: width('author'), hash: width('hash') },
      fitDescription: bool(parsed.fitDescription, DEFAULT_DISPLAY_SETTINGS.fitDescription),
      combineReferences: bool(parsed.combineReferences, DEFAULT_DISPLAY_SETTINGS.combineReferences),
      dateSource: parsed.dateSource === 'committer' ? 'committer' : 'author',
      richText: bool(parsed.richText, DEFAULT_DISPLAY_SETTINGS.richText),
      onlineAvatarsEnabled: bool(parsed.onlineAvatarsEnabled, DEFAULT_DISPLAY_SETTINGS.onlineAvatarsEnabled),
      avatarSource: parsed.avatarSource === 'gravatar' ? 'gravatar' : 'auto',
      historyInitial: bounded(parsed.historyInitial, DEFAULT_DISPLAY_SETTINGS.historyInitial, 1, MAX_COMMITS),
      historyIncrement: bounded(parsed.historyIncrement, DEFAULT_DISPLAY_SETTINGS.historyIncrement, 1, 500),
      historyAuto: bool(parsed.historyAuto, DEFAULT_DISPLAY_SETTINGS.historyAuto),
      historyReflog: bool(parsed.historyReflog, DEFAULT_DISPLAY_SETTINGS.historyReflog),
      showTags: bool(parsed.showTags, DEFAULT_DISPLAY_SETTINGS.showTags),
      showBranches: bool(parsed.showBranches, DEFAULT_DISPLAY_SETTINGS.showBranches),
      showStashes: bool(parsed.showStashes, DEFAULT_DISPLAY_SETTINGS.showStashes),
      dimNonHeadAncestors: bool(parsed.dimNonHeadAncestors, DEFAULT_DISPLAY_SETTINGS.dimNonHeadAncestors),
      menuCopyHash: bool(parsed.menuCopyHash, DEFAULT_DISPLAY_SETTINGS.menuCopyHash),
      menuCopySubject: bool(parsed.menuCopySubject, DEFAULT_DISPLAY_SETTINGS.menuCopySubject),
      menuCompare: bool(parsed.menuCompare, DEFAULT_DISPLAY_SETTINGS.menuCompare),
      menuCompareWorktree: bool(parsed.menuCompareWorktree, DEFAULT_DISPLAY_SETTINGS.menuCompareWorktree),
      hiddenRemotes: Array.isArray(parsed.hiddenRemotes) && parsed.hiddenRemotes.length > 0
        ? parsed.hiddenRemotes.filter((name: unknown): name is string => typeof name === 'string') : DEFAULT_DISPLAY_SETTINGS.hiddenRemotes,
      menuHide: bool(parsed.menuHide, DEFAULT_DISPLAY_SETTINGS.menuHide),
    }
  } catch {
    return DEFAULT_DISPLAY_SETTINGS
  }
}

/** Persist settings for a repository path. Never throws. */
export function saveDisplaySettings(path: string, settings: GitGraphDisplaySettings): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(path), JSON.stringify(settings))
  } catch {
    // Storage quota or privacy mode; display settings are best-effort.
  }
}

/* ------------------------------------------------------------------ *
 * Repository-scoped branch selection, filters and named glob presets.
 * This is intentionally one schema: startup mode, multi-ref selection,
 * sorting and presets are restored together for the same worktree.
 * ------------------------------------------------------------------ */

export type GraphRefFilter = 'all' | 'head' | 'remote' | 'tag'
export type BranchStartup = 'all' | 'current' | 'selected'
export interface GitGraphBranchPreset {
  readonly name: string
  readonly glob: string
}
export interface GitGraphBranchPreferences {
  /** Exact full local/remote refs checked in the branch panel. */
  readonly selectedRefs: readonly string[]
  readonly startup: BranchStartup
  readonly refFilter: GraphRefFilter
  readonly sort: 'date' | 'author-date' | 'topological'
  readonly includeAll: boolean
  readonly firstParent: boolean
  /** Comma-separated glob text as typed; the Host remains the matcher. */
  readonly branchGlob: string
  readonly presets: readonly GitGraphBranchPreset[]
}

export const DEFAULT_BRANCH_PREFERENCES: GitGraphBranchPreferences = {
  selectedRefs: [],
  startup: 'all',
  refFilter: 'all',
  sort: 'date',
  includeAll: true,
  firstParent: false,
  branchGlob: '',
  presets: [],
}

const PREFERENCES_PREFIX = 'dsh-git-graph:p:'
const MAX_PRESET_NAME = 60
const MAX_GLOB_TEXT = 500

function preferencesKey(path: string): string {
  return `${PREFERENCES_PREFIX}${path}`
}

function validRef(ref: string): boolean {
  return localBranchNameFromRef(ref) !== null || remoteTrackingNameFromRef(ref) !== null
}

function refList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const result: string[] = []
  for (const entry of value) {
    if (typeof entry !== 'string' || entry.length > 512 || !validRef(entry) || result.includes(entry)) continue
    result.push(entry)
    if (result.length >= MAX_BRANCH_FILTER) break
  }
  return result
}

export function validBranchPreset(name: string, glob: string): boolean {
  return name.length > 0 && name.length <= MAX_PRESET_NAME && !/[\r\n\u0000]/u.test(name)
    && glob.length > 0 && glob.length <= MAX_GLOB_TEXT && !glob.includes('\u0000')
}

function presetList(value: unknown): GitGraphBranchPreset[] {
  if (!Array.isArray(value)) return []
  const result: GitGraphBranchPreset[] = []
  const names = new Set<string>()
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue
    const raw = entry as { readonly name?: unknown; readonly glob?: unknown }
    if (typeof raw.name !== 'string' || typeof raw.glob !== 'string') continue
    const name = raw.name.trim()
    const glob = raw.glob.trim()
    if (!validBranchPreset(name, glob)) continue
    if (names.has(name)) continue
    names.add(name)
    result.push({ name, glob })
  }
  return result
}

/** Load branch preferences for one repository; malformed fields fall back. */
export function loadBranchPreferences(path: string): GitGraphBranchPreferences {
  if (typeof window === 'undefined') return DEFAULT_BRANCH_PREFERENCES
  try {
    const raw = window.localStorage.getItem(preferencesKey(path))
    if (raw === null) return DEFAULT_BRANCH_PREFERENCES
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_BRANCH_PREFERENCES
    const value = parsed as Record<string, unknown>
    const startup = value.startup === 'current' || value.startup === 'selected' ? value.startup : 'all'
    const refFilter = value.refFilter === 'head' || value.refFilter === 'remote' || value.refFilter === 'tag'
      ? value.refFilter : 'all'
    const sort = value.sort === 'author-date' || value.sort === 'topological' ? value.sort : 'date'
    const branchGlob = typeof value.branchGlob === 'string' && value.branchGlob.length <= MAX_GLOB_TEXT
      && !value.branchGlob.includes('\u0000') ? value.branchGlob.trim() : ''
    return {
      selectedRefs: refList(value.selectedRefs),
      startup,
      refFilter,
      sort,
      includeAll: typeof value.includeAll === 'boolean' ? value.includeAll : true,
      firstParent: typeof value.firstParent === 'boolean' ? value.firstParent : false,
      branchGlob,
      presets: presetList(value.presets),
    }
  } catch {
    return DEFAULT_BRANCH_PREFERENCES
  }
}

/** Persist branch preferences; a failed storage stays non-fatal. */
export function saveBranchPreferences(path: string, preferences: GitGraphBranchPreferences): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(preferencesKey(path), JSON.stringify(preferences))
  } catch {
    // Branch filters are best-effort, like display settings.
  }
}

/* ------------------------------------------------------------------ *
 * Per-file review progress. A scope is the canonical repository root,
 * the surface (commit details or an explicit two-commit comparison), and
 * the full base → target hashes. The surface is part of the identity so a
 * commit and a comparison of the same hash pair never share progress.
 * ------------------------------------------------------------------ */

export type FileReviewView = 'commit' | 'comparison'

export interface FileReviewScope {
  readonly repository: string
  readonly view: FileReviewView
  readonly base: string
  readonly target: string
}

export type FileReviewLoad =
  | { readonly kind: 'inactive' }
  | { readonly kind: 'active'; readonly files: readonly string[] }
  | { readonly kind: 'unavailable' }

export type FileReviewStart =
  | { readonly kind: 'active'; readonly files: readonly string[]; readonly saved: boolean }
  | { readonly kind: 'unavailable' }

export type FileReviewToggle =
  | { readonly kind: 'active'; readonly files: readonly string[]; readonly saved: boolean }
  | { readonly kind: 'inactive' }
  | { readonly kind: 'unavailable' }

interface StoredFileReview {
  readonly view: FileReviewView
  readonly base: string
  readonly target: string
  readonly files: readonly string[]
}

const REVIEW_PREFIX = 'dsh-git-graph:r:'
const MAX_REVIEW_PART = 4096
const MAX_REVIEW_KEY = MAX_REVIEW_PART * 4
const MAX_REVIEW_FILES = 100_000

/** Exported so same-origin pages can ignore storage events for other repos. */
export function fileReviewStorageKey(path: string): string {
  return `${REVIEW_PREFIX}${path}`
}

let reviewWriteDatabase: Promise<IDBDatabase> | undefined

/** Serialize synchronous localStorage edits across pages of the same origin, including HTTP hosts. */
export async function withFileReviewWrite(write: () => void): Promise<void> {
  reviewWriteDatabase ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dsh-git-graph-file-review', 1)
    request.onupgradeneeded = () => { request.result.createObjectStore('writes') }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); reviewWriteDatabase = undefined }
      resolve(request.result)
    }
  }).catch((error: unknown) => { reviewWriteDatabase = undefined; throw error })
  const database = await reviewWriteDatabase
  // Two readwrite transactions on the same store cannot run simultaneously.
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction('writes', 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    transaction.objectStore('writes').get(0).onsuccess = () => {
      try { write() }
      catch (error) { reject(error); transaction.abort() }
    }
  })
}

function validReviewPart(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_REVIEW_PART && !value.includes('\u0000')
}

function isReviewView(value: unknown): value is FileReviewView {
  return value === 'commit' || value === 'comparison'
}

function isChangeType(value: unknown): value is GitGraphFileChange['type'] {
  return value === 'A' || value === 'M' || value === 'D' || value === 'R' || value === 'T' || value === 'U'
}

/**
 * File identity is the change kind and both path sides. Hash-only or new-path
 * keys would merge a rename with an add and same-named files across folders.
 */
export function fileChangeReviewKey(change: Pick<GitGraphFileChange, 'type' | 'oldPath' | 'newPath'>): string {
  return JSON.stringify([change.type, change.oldPath, change.newPath])
}

function parseFileReviewKey(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > MAX_REVIEW_KEY) return undefined
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    return undefined
  }
  if (!Array.isArray(parsed) || parsed.length !== 3) return undefined
  const [type, oldPath, newPath] = parsed as readonly unknown[]
  if (!isChangeType(type) || !validReviewPart(oldPath) || !validReviewPart(newPath)
    || oldPath.length === 0 || newPath.length === 0) return undefined
  return value
}

function sameReviewScope(review: StoredFileReview, scope: FileReviewScope): boolean {
  return review.view === scope.view && review.base === scope.base && review.target === scope.target
}

function validScope(scope: FileReviewScope): boolean {
  return validReviewPart(scope.repository) && scope.repository.length > 0
    && isReviewView(scope.view) && validReviewPart(scope.base) && validReviewPart(scope.target)
}

function parseStoredReviews(raw: string): StoredFileReview[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (typeof parsed !== 'object' || parsed === null) return []
  const version: unknown = Reflect.get(parsed, 'version')
  const rows: unknown = Reflect.get(parsed, 'reviews')
  if (version !== 1 || !Array.isArray(rows)) return []
  const reviews: StoredFileReview[] = []
  const scopes = new Set<string>()
  for (const row of rows) {
    if (typeof row !== 'object' || row === null) continue
    const view: unknown = Reflect.get(row, 'view')
    const base: unknown = Reflect.get(row, 'base')
    const target: unknown = Reflect.get(row, 'target')
    const entries: unknown = Reflect.get(row, 'files')
    if (!isReviewView(view) || !validReviewPart(base) || !validReviewPart(target) || !Array.isArray(entries)) continue
    const identity = JSON.stringify([view, base, target])
    if (scopes.has(identity)) continue
    const files: string[] = []
    const seen = new Set<string>()
    for (const entry of entries) {
      const key = parseFileReviewKey(entry)
      if (key === undefined || seen.has(key)) continue
      seen.add(key)
      files.push(key)
      if (files.length >= MAX_REVIEW_FILES) break
    }
    scopes.add(identity)
    reviews.push({ view, base, target, files })
  }
  return reviews
}

function readStoredReviews(path: string): StoredFileReview[] | undefined {
  try {
    const raw = window.localStorage.getItem(fileReviewStorageKey(path))
    return raw === null ? [] : parseStoredReviews(raw)
  } catch {
    return undefined
  }
}

/** Restore one review. Missing and malformed data both fall back to inactive. */
export function loadFileReview(scope: FileReviewScope): FileReviewLoad {
  if (typeof window === 'undefined') return { kind: 'inactive' }
  if (!validScope(scope)) return { kind: 'inactive' }
  const reviews = readStoredReviews(scope.repository)
  if (reviews === undefined) return { kind: 'unavailable' }
  const review = reviews.find(candidate => sameReviewScope(candidate, scope))
  return review === undefined ? { kind: 'inactive' } : { kind: 'active', files: review.files }
}

function writeStoredReview(scope: FileReviewScope, files: readonly string[] | undefined): boolean {
  if (typeof window === 'undefined' || !validScope(scope)) return false
  const reviews = readStoredReviews(scope.repository)
  if (reviews === undefined) return false
  const next = reviews.filter(review => !sameReviewScope(review, scope))
  if (files !== undefined) {
    const checked: string[] = []
    const seen = new Set<string>()
    for (const entry of files) {
      const key = parseFileReviewKey(entry)
      if (key === undefined || seen.has(key)) continue
      seen.add(key)
      checked.push(key)
      if (checked.length >= MAX_REVIEW_FILES) break
    }
    next.push({ view: scope.view, base: scope.base, target: scope.target, files: checked })
  }
  try {
    window.localStorage.setItem(fileReviewStorageKey(scope.repository),
      JSON.stringify({ version: 1, reviews: next }))
    return true
  } catch {
    return false
  }
}

/**
 * Start one review. If another page already started this exact scope, retain
 * its latest checked set instead of replacing it with this page's stale view.
 */
export function startFileReview(scope: FileReviewScope): FileReviewStart {
  if (typeof window === 'undefined' || !validScope(scope)) return { kind: 'unavailable' }
  const reviews = readStoredReviews(scope.repository)
  if (reviews === undefined) return { kind: 'unavailable' }
  const existing = reviews.find(review => sameReviewScope(review, scope))
  if (existing !== undefined) return { kind: 'active', files: existing.files, saved: true }
  const saved = writeStoredReview(scope, [])
  return { kind: 'active', files: [], saved }
}

/**
 * Apply one file checkbox against the latest stored record. This is a merge,
 * not a whole-set save: two stale views can each check a different file without
 * erasing the other page's progress. A removed record stays removed.
 */
export function toggleFileReview(scope: FileReviewScope, file: string, checked: boolean): FileReviewToggle {
  if (typeof window === 'undefined' || !validScope(scope)) return { kind: 'unavailable' }
  const key = parseFileReviewKey(file)
  if (key === undefined) return { kind: 'unavailable' }
  const reviews = readStoredReviews(scope.repository)
  if (reviews === undefined) return { kind: 'unavailable' }
  const existing = reviews.find(review => sameReviewScope(review, scope))
  if (existing === undefined) return { kind: 'inactive' }
  const files = new Set(existing.files)
  // The checkbox's target state, not the stored value, decides the write.
  // Two stale pages both checking one file therefore stay checked.
  if (checked) {
    if (files.has(key)) return { kind: 'active', files: existing.files, saved: true }
    files.add(key)
  } else {
    if (!files.has(key)) return { kind: 'active', files: existing.files, saved: true }
    files.delete(key)
  }
  const next = [...files]
  const saved = writeStoredReview(scope, next)
  return { kind: 'active', files: next, saved }
}

/** Remove only the exact review scope; every other saved review survives. */
export function clearFileReview(scope: FileReviewScope): boolean {
  return writeStoredReview(scope, undefined)
}
