/**
 * Client-only display settings keyed by the canonical Git working-tree path.
 */

import { localBranchNameFromRef, MAX_BRANCH_FILTER, MAX_COMMITS, remoteTrackingNameFromRef } from '../domain.ts'

export type GraphDateFormat = 'short' | 'full' | 'local'
export type GraphStyle = 'compact' | 'full'
export type GraphLineStyle = 'curved' | 'straight'
export type GraphPalette = 'classic' | 'accessible'
export type ReferenceAlignment = 'normal' | 'tags-right' | 'graph'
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
  readonly lineStyle: GraphLineStyle
  readonly palette: GraphPalette
  readonly columnWidths: Readonly<Record<CommitColumn, number>>
  /** Fill available space until the description column is explicitly resized. */
  readonly fitDescription: boolean
  readonly referenceAlignment: ReferenceAlignment
  readonly combineReferences: boolean
  readonly dateSource: DateSource
  readonly richText: boolean
  readonly showAvatars: boolean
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
  readonly dimMerges: boolean
  readonly dimNonHeadAncestors: boolean
  /** Which commit context-menu commands are offered. */
  readonly menuCopyHash: boolean
  readonly menuCopySubject: boolean
  readonly menuCompare: boolean
  readonly menuCompareWorktree: boolean
  readonly menuHide: boolean
}

export const DEFAULT_DISPLAY_SETTINGS: GitGraphDisplaySettings = {
  showDate: true,
  showAuthor: true,
  showHash: true,
  dateFormat: 'short',
  graphStyle: 'full',
  lineStyle: 'curved',
  palette: 'classic',
  columnWidths: { description: 360, date: 112, author: 140, hash: 88 },
  fitDescription: true,
  referenceAlignment: 'normal',
  combineReferences: true,
  dateSource: 'author',
  richText: true,
  showAvatars: true,
  avatarSource: 'auto',
  historyInitial: 100,
  historyIncrement: 100,
  historyAuto: false,
  historyReflog: false,
  showTags: true,
  showBranches: true,
  showStashes: true,
  dimMerges: false,
  dimNonHeadAncestors: false,
  menuCopyHash: true,
  menuCopySubject: true,
  menuCompare: true,
  menuCompareWorktree: true,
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
      lineStyle: parsed.lineStyle === 'straight' ? 'straight' : 'curved',
      palette: parsed.palette === 'accessible' ? 'accessible' : 'classic',
      columnWidths: { description: width('description'), date: width('date'), author: width('author'), hash: width('hash') },
      fitDescription: bool(parsed.fitDescription, DEFAULT_DISPLAY_SETTINGS.fitDescription),
      referenceAlignment: parsed.referenceAlignment === 'tags-right' || parsed.referenceAlignment === 'graph'
        ? parsed.referenceAlignment : 'normal',
      combineReferences: bool(parsed.combineReferences, DEFAULT_DISPLAY_SETTINGS.combineReferences),
      dateSource: parsed.dateSource === 'committer' ? 'committer' : 'author',
      richText: bool(parsed.richText, DEFAULT_DISPLAY_SETTINGS.richText),
      showAvatars: bool(parsed.showAvatars, DEFAULT_DISPLAY_SETTINGS.showAvatars),
      avatarSource: parsed.avatarSource === 'gravatar' ? 'gravatar' : 'auto',
      historyInitial: bounded(parsed.historyInitial, DEFAULT_DISPLAY_SETTINGS.historyInitial, 1, MAX_COMMITS),
      historyIncrement: bounded(parsed.historyIncrement, DEFAULT_DISPLAY_SETTINGS.historyIncrement, 1, 500),
      historyAuto: bool(parsed.historyAuto, DEFAULT_DISPLAY_SETTINGS.historyAuto),
      historyReflog: bool(parsed.historyReflog, DEFAULT_DISPLAY_SETTINGS.historyReflog),
      showTags: bool(parsed.showTags, DEFAULT_DISPLAY_SETTINGS.showTags),
      showBranches: bool(parsed.showBranches, DEFAULT_DISPLAY_SETTINGS.showBranches),
      showStashes: bool(parsed.showStashes, DEFAULT_DISPLAY_SETTINGS.showStashes),
      dimMerges: bool(parsed.dimMerges, DEFAULT_DISPLAY_SETTINGS.dimMerges),
      dimNonHeadAncestors: bool(parsed.dimNonHeadAncestors, DEFAULT_DISPLAY_SETTINGS.dimNonHeadAncestors),
      menuCopyHash: bool(parsed.menuCopyHash, DEFAULT_DISPLAY_SETTINGS.menuCopyHash),
      menuCopySubject: bool(parsed.menuCopySubject, DEFAULT_DISPLAY_SETTINGS.menuCopySubject),
      menuCompare: bool(parsed.menuCompare, DEFAULT_DISPLAY_SETTINGS.menuCompare),
      menuCompareWorktree: bool(parsed.menuCompareWorktree, DEFAULT_DISPLAY_SETTINGS.menuCompareWorktree),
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
const MAX_PRESETS = 32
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
    if (name.length === 0 || name.length > MAX_PRESET_NAME || /[\r\n\u0000]/u.test(name)) continue
    if (glob.length === 0 || glob.length > MAX_GLOB_TEXT || glob.includes('\u0000')) continue
    if (names.has(name)) continue
    names.add(name)
    result.push({ name, glob })
    if (result.length >= MAX_PRESETS) break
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
