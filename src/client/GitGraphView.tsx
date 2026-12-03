import type { GitGraphStashTarget, GitGraphFetchBranchTarget, GitGraphPullTarget, GitGraphRemoteAction, GitGraphRemoteSettings } from '../domain.ts'
import { createContext, Fragment, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent as ReactFormEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type UIEvent as ReactUIEvent } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { GitGraphAvatar, GitGraphAvatarRequest, GitGraphAvatarResult } from '../domain.ts'
import type { GitGraphAddRepositoryRequest, GitGraphAddRepositoryResult, GitGraphRepositoriesRequest, GitGraphRepository, GitGraphRepositoryId, GitGraphRepositories } from '../domain.ts'
import type { GitGraphAddTagRequest, GitGraphAddTagResult, GitGraphBranch, GitGraphCommitTarget, GitGraphCheckoutRequest, GitGraphCheckoutResult, GitGraphCommit, GitGraphCommitDetails, GitGraphCommitInspection, GitGraphCompareRequest, GitGraphCompareResult, GitGraphCreateBranchRequest, GitGraphCreateBranchResult, GitGraphFileChange, GitGraphFileContent, GitGraphFileDiff, GitGraphFileDiffRequest, GitGraphFileRequest, GitGraphDeleteTagRequest, GitGraphArchiveTagRequest, GitGraphPushTagRequest, GitGraphDeleteTagResult, GitGraphArchiveTagResult, GitGraphPushTagResult, GitGraphQuery, GitGraphMetadata, GitGraphRef, GitGraphRenameBranchRequest, GitGraphRenameBranchResult, GitGraphSnapshot, GitGraphStash, GitGraphTag, GitGraphTrackingCheckoutRequest, GitGraphTrackingCheckoutResult, GitGraphWorkingTreeChanges, GitGraphWorkingTreeFileRequest } from '../domain.ts'
import { branchRef, localBranchNameFromRef, localBranchRefFromName, MAX_ADDED_REPOSITORIES, MAX_BRANCH_FILTER, MAX_COMMITS, MAX_REPOSITORY_SCAN_DEPTH, normalizeRepositoryPath, remoteTrackingNameFromRef, repositoryIgnoreKey, WORKTREE_HASH } from '../domain.ts'
import { layoutGraph, type GraphLayout } from './graph-layout.ts'
import { loadBranchPreferences, saveBranchPreferences, loadDisplaySettings, saveDisplaySettings, fileChangeReviewKey, DEFAULT_DISPLAY_SETTINGS, COLUMN_LIMITS, clampColumnWidth, type BranchStartup, type CommitColumn, type GitGraphBranchPreset, type GitGraphDisplaySettings, type GraphDateFormat, type GraphLineStyle, type GraphPalette, type GraphRefFilter } from './settings.ts'
import { DEFAULT_REPOSITORY_PREFERENCES, isRepositoryHidden, loadRepositoryPreferences, nextRepository, saveRepositoryPreferences, type RepositoryPreferences } from './repository-preferences.ts'
import { useFileReview, type FileReviewState } from './file-review.ts'
import { commitDate, graphDisplayWidth, graphRowHeight, referenceLabels, visibleColumns } from './presentation.ts'
import { avatarEmail, useAvatars } from './avatars.ts'
import { BUILD_ID } from './build-info.ts'
import { IssueContext } from './IssueLink.tsx'
import { IssueSettings } from './IssueSettings.tsx'
import { compileIssueRule, useIssueRules } from './issue-linking.ts'
import { MessageText, RichMessage } from './RichMessage.tsx'
import { highlightedLine, syntaxLanguage } from './highlight.tsx'
import { css } from './styles.ts'
import { FetchIcon, RemoteDialog, RemoteFeedback, RemoteSettings, useRemoteSettings, type MergeForm, type ReplayForm, type StashForm } from './RemoteSettings.tsx'
import { NS, type GitGraphTranslate } from './locales.ts'

interface GitGraphReaders {
  readonly avatars: (request: GitGraphAvatarRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphAvatarResult>>
  readonly read: (request: GitGraphQuery, signal: AbortSignal) => Promise<RemoteResult<GitGraphSnapshot>>
  readonly readCommit: (request: { hash: string; relationsOnly?: boolean }, signal: AbortSignal) => Promise<RemoteResult<GitGraphCommitDetails>>
  readonly readFile: (request: GitGraphFileRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphFileContent>>
  readonly readFileDiff: (request: GitGraphFileDiffRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>
  readonly readWorkingTree: (signal: AbortSignal) => Promise<RemoteResult<GitGraphWorkingTreeChanges>>
  readonly readWorkingTreeFile: (request: GitGraphWorkingTreeFileRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphFileDiff>>
  readonly compare: (request: GitGraphCompareRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphCompareResult>>
  readonly metadata: (signal: AbortSignal) => Promise<RemoteResult<GitGraphMetadata>>
  readonly checkout: (request: GitGraphCheckoutRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphCheckoutResult>>
  readonly checkoutCommit?: (request: GitGraphCommitTarget, signal: AbortSignal) => Promise<RemoteResult<GitGraphCommitTarget>>
  readonly remoteOperation?: (request: GitGraphRemoteAction, signal: AbortSignal) => Promise<RemoteResult<GitGraphRemoteSettings>>
  readonly trackingCheckout?: (request: GitGraphTrackingCheckoutRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphTrackingCheckoutResult>>
  readonly createBranch?: (request: GitGraphCreateBranchRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphCreateBranchResult>>
  readonly addTag?: (request: GitGraphAddTagRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphAddTagResult>>
  readonly deleteTag?: (request: GitGraphDeleteTagRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphDeleteTagResult>>
  readonly archiveTag?: (request: GitGraphArchiveTagRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphArchiveTagResult>>
  readonly pushTag?: (request: GitGraphPushTagRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphPushTagResult>>
  readonly renameBranch?: (request: GitGraphRenameBranchRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphRenameBranchResult>>
  readonly canOpenWorkspacePath?: ((signal: AbortSignal) => Promise<RemoteResult<boolean>>) | undefined
  readonly openWorkspacePath?: ((path: string, signal: AbortSignal) => Promise<RemoteResult<unknown>>) | undefined
}

export interface GitGraphViewInjected {
  readonly repositories: (request: GitGraphRepositoriesRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphRepositories>>
  readonly addRepository: (request: GitGraphAddRepositoryRequest, signal: AbortSignal) => Promise<RemoteResult<GitGraphAddRepositoryResult>>
  readonly forRepository: (repository: string | null) => GitGraphReaders
  readonly canOpenWorkspacePath?: ((signal: AbortSignal) => Promise<RemoteResult<boolean>>) | undefined
  readonly openWorkspacePath?: ((path: string, signal: AbortSignal) => Promise<RemoteResult<unknown>>) | undefined
}

type Props = PropsRuntime<'sidebar.right.pane.tab'> & PropsLocale<typeof NS> & GitGraphViewInjected
type RefFilter = GraphRefFilter
/** The secondary surfaces that cover the graph instead of stacking above it. */
type SheetKind = 'repository' | 'branch' | 'filter' | 'settings' | 'columns'

const PAGE_SIZE = 100
const NO_COMMITS: readonly GitGraphCommit[] = []

/** Share the slot-owned translator with the nested detail and diff panels. */
export const TextContext = createContext<GitGraphTranslate | undefined>(undefined)

function queryKey(request: GitGraphQuery): string {
  return JSON.stringify(request)
}

interface LoadOptions {
  /** Generation of an exact-branch action; stale replies must not paint. */
  readonly locate?: number
}

function useText(): GitGraphTranslate {
  const t = useContext(TextContext)
  if (t === undefined) throw new Error('Git Graph locale provider is missing')
  return t
}

interface FloatingPoint {
  readonly x: number
  readonly y: number
}

interface BranchMenuState {
  readonly aliasName?: string
  readonly branch: GitGraphBranch
  readonly source: HTMLButtonElement
  /** The top-bar trigger or graph section, if the source itself disappears. */
  readonly fallback: HTMLElement | null
  readonly point: FloatingPoint
}

type OpenBranchMenu = (branch: GitGraphBranch, source: HTMLButtonElement, point: FloatingPoint,
  fallback?: () => HTMLButtonElement | null) => boolean

type CopyState = 'copied' | 'failed'
interface CopyNotice {
  readonly state: CopyState
  readonly name: string
  readonly point: FloatingPoint
}
interface BranchCheckoutActions {
  readonly canCheckout: (branch: GitGraphBranch) => boolean
  readonly checkout: (branch: GitGraphBranch) => void
}
interface CheckoutNotice {
  readonly branch: string
  readonly head: string
  readonly alreadyCurrent: boolean
  readonly upstream?: string | null
  readonly created?: boolean
}
interface CommitMenuState {
  readonly commit: GitGraphCommit
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
  readonly point: FloatingPoint
}
interface ComparisonState {
  readonly targetHash: string
  /** Present for gesture/menu comparisons; undefined lets the details selector choose a base. */
  readonly baseHash?: string
  /** Selection restored when the transient comparison closes. */
  readonly returnHash?: string
}
interface TrackingDialogState {
  readonly branch: GitGraphBranch
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
}
interface CreateBranchDialogState {
  readonly commit: GitGraphCommit
  /** Session repository identity and snapshot path this confirmation belongs to. */
  readonly repository: GitGraphRepositoryId
  readonly repositoryPath: string
  readonly repositoryLabel: string
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
}
interface CreateBranchNotice {
  readonly branch: string
  readonly tip: string
  readonly head: string | null
  readonly checkedOut: boolean
}
interface AddTagDialogState {
  readonly commit: GitGraphCommit
  /** Session repository identity and snapshot path this confirmation belongs to. */
  readonly repository: GitGraphRepositoryId
  readonly repositoryPath: string
  readonly repositoryLabel: string
  readonly remotes: readonly string[]
  readonly config: import('../domain.ts').GitGraphTagConfig
  readonly recentTags: readonly string[]
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
}
interface TagCollisionState {
  readonly request: GitGraphAddTagRequest
  readonly pushRemote: string | null
  /** Fresh object read from Git after the collision was detected. */
  readonly tag: GitGraphTag
}
interface AddTagNotice {
  readonly name: string
  readonly targetHash: string
  readonly annotated: boolean
  /** Present when the create requested a push after the Git readback. */
  readonly push?: {
    readonly localCreated: true
    readonly remotes: readonly GitGraphPushTagResult['remotes'][number][]
  }
}
type TagCommand = 'details' | 'delete' | 'push' | 'archive' | 'copy'
type TagDialogAction = 'push' | 'delete' | 'archive'
interface TagActionDialogState {
  readonly action: TagDialogAction
  readonly tag: GitGraphTag
  readonly repository: GitGraphRepositoryId
  readonly repositoryPath: string
  readonly repositoryLabel: string
  readonly remotes: readonly string[]
  readonly defaultRemote: string | null
  readonly source: HTMLButtonElement
  readonly fallback: HTMLElement | null
}
interface TagPushNotice {
  readonly name: string
  readonly remotes: readonly GitGraphPushTagResult['remotes'][number][]
}
interface RenameBranchDialogState {
  readonly branch: GitGraphBranch
  /** Exact full local ref and tip captured by the branch menu. */
  readonly ref: string
  readonly tip: string
  readonly repository: GitGraphRepositoryId
  readonly repositoryPath: string
  readonly repositoryLabel: string
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
}
interface RenameBranchNotice {
  readonly oldRef: string
  readonly ref: string
  readonly branch: string
  readonly tip: string
  readonly head: string | null
}
interface PendingCheckoutLocate {
  readonly head: string
  readonly ref: string | null
  attempts: number
}
type SnapshotRead =
  | { readonly kind: 'ok'; readonly sequence: number; readonly value: GitGraphSnapshot }
  | { readonly kind: 'superseded' }
  | { readonly kind: 'error'; readonly sequence: number }

interface TrackingCheckoutActions {
  readonly canTrack: (branch: GitGraphBranch) => boolean
  readonly open: (branch: GitGraphBranch, source: HTMLElement | SVGElement,
    fallback?: () => HTMLElement | null) => void
}

interface FileMenuScope {
  /** Commit whose file list opened the menu. */
  readonly hash?: string | undefined
  /** Historical base used by a worktree or stash diff. */
  readonly baseHash?: string | undefined
  readonly origin: 'commit' | 'worktree' | 'compare' | 'stash' | 'worktree-compare'
  readonly stashHash?: string | undefined
  /** Exact side shown by "historical source". */
  readonly historyHash?: string | undefined
  readonly historyPath?: string | undefined
  readonly historySide?: 'old' | 'new' | undefined
  readonly compareBaseHash?: string | undefined
  /** The row's own left-click action, reused by the menu's Diff command. */
  readonly openDiff?: (() => void) | undefined
  readonly review?: { readonly reviewed: boolean; readonly mark: (reviewed: boolean) => void } | undefined
}

interface FileMenuState extends FileMenuScope {
  readonly change: GitGraphFileChange
  readonly source: HTMLElement
  readonly fallback: HTMLElement | null
  readonly point: FloatingPoint
}

interface TagDetailState {
  readonly tag: GitGraphTag
}

/** One tag label's push action, bound to the same commit and object snapshot. */
interface TagMenuState {
  readonly tag: GitGraphTag
  readonly source: HTMLButtonElement
  readonly fallback: HTMLElement | null
  readonly point: FloatingPoint
}

type OpenTagMenu = (name: string, commitHash: string, source: HTMLButtonElement, point: FloatingPoint,
  fallback?: () => HTMLElement | null) => boolean

interface CommitHover {
  readonly hash: string
  readonly point: FloatingPoint
}

type OpenFileMenu = (change: GitGraphFileChange, source: HTMLElement, point: FloatingPoint,
  scope: FileMenuScope, fallback?: () => HTMLElement | null) => boolean
type OpenTag = (name: string) => boolean
type OpenStash = (hash: string) => void

const BranchMenuContext = createContext<OpenBranchMenu | undefined>(undefined)
const BranchCheckoutContext = createContext<BranchCheckoutActions | undefined>(undefined)
const TrackingCheckoutContext = createContext<TrackingCheckoutActions | undefined>(undefined)
const FileMenuContext = createContext<OpenFileMenu | undefined>(undefined)
const TagOpenContext = createContext<OpenTag | undefined>(undefined)
const TagMenuContext = createContext<OpenTagMenu | undefined>(undefined)
const StashOpenContext = createContext<OpenStash | undefined>(undefined)
const MENU_WIDTH = 192
const MENU_ITEM_HEIGHT = 32
const FLOATING_MARGIN = 8
const COMMIT_HOVER_DELAY = 400

/** Convert an event position into a small fixed menu that never leaves the viewport. */
function floatingPoint(x: number, y: number, width: number, height: number): { readonly left: number; readonly top: number } {
  const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth || document.documentElement.clientWidth
  const viewportHeight = typeof window === 'undefined' ? 0 : window.innerHeight || document.documentElement.clientHeight
  return {
    left: Math.max(FLOATING_MARGIN, Math.min(x, viewportWidth - width - FLOATING_MARGIN)),
    top: Math.max(FLOATING_MARGIN, Math.min(y, viewportHeight - height - FLOATING_MARGIN)),
  }
}

/** A graph label proposes a target; openBranchMenu confirms it against the snapshot. */
function branchForRef(ref: GitGraphRef, hash: string, currentBranch: string | null): GitGraphBranch | undefined {
  if (ref.kind === 'tag') return undefined
  return {
    name: ref.name,
    hash,
    kind: ref.kind === 'head' ? 'local' : 'remote',
    isCurrent: ref.kind === 'head' && ref.name === currentBranch,
  }
}

interface BranchMenuHandlers {
  readonly onContextMenu: (event: ReactMouseEvent<HTMLButtonElement>) => void
  readonly onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
}

/** Only branch targets opt into the context menu; tags and commit rows keep native behavior. */
function branchMenuHandlers(open: OpenBranchMenu | undefined, branch: GitGraphBranch | undefined,
  fallback?: () => HTMLButtonElement | null): BranchMenuHandlers | undefined {
  if (open === undefined || branch === undefined) return undefined
  const openAt = (source: HTMLButtonElement, point: FloatingPoint): boolean => {
    if (!open(branch, source, point, fallback)) return false
    source.focus()
    return true
  }
  return {
    onContextMenu: event => {
      const box = event.currentTarget.getBoundingClientRect()
      if (!openAt(event.currentTarget, event.clientX === 0 && event.clientY === 0
        ? { x: box.left, y: box.bottom }
        : { x: event.clientX, y: event.clientY })) return
      event.preventDefault()
      event.stopPropagation()
    },
    onKeyDown: event => {
      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
      const box = event.currentTarget.getBoundingClientRect()
      if (!openAt(event.currentTarget, { x: box.left, y: box.bottom })) return
      event.preventDefault()
      event.stopPropagation()
    },
  }
}

interface TagMenuHandlers {
  readonly onContextMenu: (event: ReactMouseEvent<HTMLButtonElement>) => void
  readonly onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
}

/** Tag labels keep left-click details and gain only the explicit push menu. */
function tagMenuHandlers(open: OpenTagMenu | undefined, name: string | undefined, commitHash: string,
  fallback?: () => HTMLButtonElement | null): TagMenuHandlers | undefined {
  if (open === undefined || name === undefined) return undefined
  const openAt = (source: HTMLButtonElement, point: FloatingPoint): boolean => {
    if (!open(name, commitHash, source, point, fallback)) return false
    source.focus()
    return true
  }
  return {
    onContextMenu: event => {
      event.preventDefault()
      event.stopPropagation()
      const box = event.currentTarget.getBoundingClientRect()
      openAt(event.currentTarget, event.clientX === 0 && event.clientY === 0
        ? { x: box.left, y: box.bottom }
        : { x: event.clientX, y: event.clientY })
    },
    onKeyDown: event => {
      if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
      event.preventDefault()
      event.stopPropagation()
      const box = event.currentTarget.getBoundingClientRect()
      openAt(event.currentTarget, { x: box.left, y: box.bottom })
    },
  }
}

function shortHash(hash: string): string {
  return hash.slice(0, 8)
}

/** Read the stable Remote error code without depending on an Error subclass. */
function remoteErrorCode(value: unknown): string | undefined {
  return typeof value === 'object' && value !== null && 'code' in value
    && typeof (value as { code?: unknown }).code === 'string'
    ? (value as { code: string }).code : undefined
}

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString()
}

function formatDateValue(value: string, format: GraphDateFormat): string {
  const date = new Date(value)
  if (Number.isNaN(date.valueOf())) return value
  if (format === 'full') return date.toLocaleString()
  if (format === 'local') return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' })
  return date.toLocaleDateString()
}

/** Upstream default: remote.pushDefault, then origin, then the first configured remote. */
function defaultPushRemote(remotes: readonly string[], pushDefault: string | null): string | null {
  if (pushDefault !== null && remotes.includes(pushDefault)) return pushDefault
  if (remotes.includes('origin')) return 'origin'
  return remotes[0] ?? null
}

function refMatches(commit: GitGraphCommit, filter: RefFilter): boolean {
  return filter === 'all' || commit.refs.some(ref => ref.kind === filter)
}

function revealGraphRow(panel: HTMLDivElement | null, hash: string): HTMLElement | null {
  const row = panel?.querySelector<HTMLElement>(`[data-commit-hash="${hash}"]`)
  if (panel === null || row == null) return null
  const bounds = panel.getBoundingClientRect()
  const target = row.getBoundingClientRect()
  // Keep the sticky header clear and leave the graph's horizontal position alone.
  const top = bounds.top + 36
  if (target.top < top) panel.scrollTop += target.top - top
  else if (target.bottom > bounds.bottom) panel.scrollTop += target.bottom - bounds.bottom
  return row
}

/** One clipboard behavior for hashes, paths and refs, including denied access. */
function CopyButton({ value, label, iconOnly = false, className, children, hint, onContextMenu, onKeyDown, onDoubleClick, onClick, branch, copy = true, tagRef, stashRef }: {
  readonly value: string; readonly label: string; readonly className?: string; readonly children?: ReactNode; readonly hint?: string
  readonly iconOnly?: boolean
  readonly onContextMenu?: (event: ReactMouseEvent<HTMLButtonElement>) => void
  readonly onKeyDown?: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
  readonly onDoubleClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void
  readonly onClick?: () => void
  /** Graph labels being switched by double-click keep copy in the context menu. */
  readonly branch?: GitGraphBranch | undefined
  readonly copy?: boolean
  readonly tagRef?: string | undefined
  readonly stashRef?: string | undefined
}) {
  const t = useText()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => { setState('idle') }, [value])
  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(timer)
  }, [state])
  const feedback = state === 'copied' ? t('common.copied') : state === 'failed' ? t('common.copyFailed') : undefined
  const buttonClass = iconOnly
    ? `${css.copyIconButton}${className === undefined ? '' : ` ${className}`}`
    : className ?? css.secondaryButton
  return <button type="button" className={buttonClass} title={feedback ?? hint ?? `${label} · ${value}`} aria-label={label} data-copy-state={state}
    data-branch-ref={branch === undefined ? undefined : branchRef(branch)}
    data-tag-ref={tagRef} data-stash-ref={stashRef} data-stash-selector={stashRef ? value : undefined}
    onContextMenu={onContextMenu} onKeyDown={onKeyDown} onDoubleClick={onDoubleClick}
    onClick={event => {
      event.stopPropagation()
      if (onClick !== undefined) {
        event.preventDefault()
        onClick()
        return
      }
      if (!copy) {
        // A double-click is a checkout gesture, not a clipboard gesture. Both
        // preceding click events are stopped here so the commit row stays put.
        event.preventDefault()
        return
      }
      void (async () => {
        try { await navigator.clipboard.writeText(value); setState('copied') }
        catch { setState('failed') }
      })()
    }}>{iconOnly ? <>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {state === 'copied' ? <path d="m3 8 3 3 7-7" /> : state === 'failed' ? <path d="m4 4 8 8m0-8-8 8" /> : <>
          <rect x="5.5" y="5.5" width="7" height="8" rx="1" />
          <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2" />
        </>}
      </svg>
      <span className={css.visuallyHidden} aria-live="polite">{feedback}</span>
    </> : <span aria-live="polite">{feedback ?? children ?? label}</span>}</button>
}

/**
 * Branch actions for graph labels, details refs and list rows. It is
 * deliberately not a copy of the top-bar dropdown: the source label can live in
 * a wrapping row, so a fixed, measured surface is clamped inside the viewport
 * instead of inheriting row clipping.
 */
function BranchContextMenu({ menu, canCheckout, canTrack, canRename, onFetchBranch, onMerge, onPullBranch, onPushBranch, filterActive, checkoutPending, onFocus, onCheckout, onTrack, onRename, onFilter, onCopy, onClose }: {
  readonly menu: BranchMenuState
  readonly canCheckout: boolean
  readonly canTrack: boolean
  readonly onPushBranch: (() => void) | undefined
  readonly onMerge: (() => void) | undefined
  readonly onPullBranch: (() => void) | undefined
  readonly onFetchBranch: (() => void) | undefined
  readonly canRename: boolean
  readonly filterActive: boolean
  readonly checkoutPending: boolean
  readonly onFocus: () => void
  readonly onCheckout: () => void
  readonly onTrack: () => void
  readonly onRename: () => void
  readonly onFilter: () => void
  readonly onCopy: () => Promise<void>
  readonly onClose: (restoreFocus: boolean) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const firstItem = useRef<HTMLButtonElement>(null)
  const estimatedHeight = 12 + (3 + (canCheckout ? 1 : 0) + (canTrack ? 1 : 0) + (canRename ? 1 : 0) + (onFetchBranch ? 1 : 0) + (onPushBranch ? 1 : 0) + (onPullBranch ? 1 : 0) + (onMerge ? 1 : 0)) * MENU_ITEM_HEIGHT
  const [position, setPosition] = useState(() => floatingPoint(
    menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, estimatedHeight))

  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect()
    setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2,
      box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width,
      box?.height === undefined || box.height === 0 ? estimatedHeight : box.height))
  }, [menu, estimatedHeight])

  useLayoutEffect(() => { firstItem.current?.focus() }, [])

  const focusSource = () => {
    const target = menu.source.isConnected ? menu.source
      : menu.fallback?.isConnected === true ? menu.fallback
        : null
    target?.focus()
  }
  const closeToSource = () => {
    focusSource()
    onClose(false)
  }

  // Capture phase also sees clicks that a sibling dropdown would otherwise use
  // to close itself. Restore only when the click left focus on the body; a real
  // external control keeps the browser's own focus.
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target) === true) return
      onClose(false)
      window.setTimeout(() => {
        if (document.activeElement === null || document.activeElement === document.body) focusSource()
      }, 0)
    }
    document.addEventListener('mousedown', onPointerDown, true)
    return () => document.removeEventListener('mousedown', onPointerDown, true)
  }, [menu, onClose])

  useEffect(() => {
    const onResize = () => onClose(true)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [onClose])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // The graph's global keys must not move the selected commit under an open menu.
    event.stopPropagation()
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    // The key event starts on the focused command; prefer that target so the
    // same frame cannot re-read a focus change as the starting position.
    const index = items.findIndex(item => item === event.target || item === document.activeElement)
    if (event.key === 'Tab') {
      // Let the browser continue from the restored trigger, so one Tab leaves
      // the menu and lands on the actual next/previous control.
      closeToSource()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeToSource()
      return
    }
    if (items.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = index < 0
        ? (step > 0 ? 0 : items.length - 1)
        : (index + step + items.length) % items.length
      items[next]?.focus()
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    }
  }

  return (
    <div ref={root} className={css.contextMenu} role="menu" aria-label={t('branch.menuAria', { name: menu.aliasName ?? menu.branch.name })}
      data-git-graph-context-menu data-branch-menu data-branch-kind={menu.branch.kind} data-branch-name={menu.branch.name}
      style={{ left: position.left, top: position.top }} onKeyDown={onKeyDown}>
      <button ref={firstItem} type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="focus" data-menu-action="focus" onClick={onFocus}>{t('branch.focusAndLocate')}</button>
      {canCheckout && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="checkout" disabled={checkoutPending} onClick={onCheckout}>{checkoutPending ? t('branch.checkoutPendingShort') : t('branch.checkout')}</button>}
      {canTrack && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="track" disabled={checkoutPending} onClick={onTrack}>{t('branch.trackCheckout')}</button>}
      {onFetchBranch && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="fetch-local" disabled={checkoutPending} onClick={onFetchBranch}>{t('remote.fetchBranch')}</button>}
      {canRename && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="rename" disabled={checkoutPending} onClick={onRename}>{t('branch.rename')}</button>}
      {onMerge && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="merge" disabled={checkoutPending} onClick={onMerge}>{t('remote.merge')}</button>}
      {onPullBranch && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="pull" disabled={checkoutPending} onClick={onPullBranch}>{t('remote.pullBranch')}</button>}
      {onPushBranch && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="push" disabled={checkoutPending} onClick={onPushBranch}>{t('remote.pushBranch')}</button>}
      <button type="button" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="filter" onClick={onFilter}>{filterActive ? t('branch.filterRemove') : t('branch.filterAdd')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-branch-action="copy" data-menu-action="copy" onClick={() => {
          onClose(true)
          void onCopy()
        }}>{t('branch.copyName')}</button>
    </div>
  )
}

const CHECKOUT_CONFIRMATION_KEY = 'dsh-git-graph.alwaysAcceptCheckoutCommit'

function acceptsCommitCheckout() {
  try { return window.localStorage.getItem(CHECKOUT_CONFIRMATION_KEY) === 'true' }
  catch { return false }
}

function CheckoutCommitDialog({ hash, onCancel, onConfirm }: {
  readonly hash: string
  readonly onCancel: () => void
  readonly onConfirm: (alwaysAccept: boolean) => void
}) {
  const t = useText()
  const modal = useRef<HTMLDialogElement>(null)
  const [alwaysAccept, setAlwaysAccept] = useState(false)
  // Native modal ownership traps keyboard focus and keeps other DSH panes inert.
  useLayoutEffect(() => {
    const dialog = modal.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={modal} className={css.dialog} aria-label={t('commit.checkout')} data-checkout-commit-dialog
    onKeyDown={event => event.stopPropagation()} onCancel={event => { event.preventDefault(); onCancel() }}>
    <form className={css.dialogForm} onSubmit={event => { event.preventDefault(); onConfirm(alwaysAccept) }}>
      <div className={css.dialogTitle}>{t('commit.checkout')}</div>
      <div className={css.dialogBody}>
        <p>{t('commit.checkoutPrompt', { hash: shortHash(hash) })}</p>
        <label className={css.dialogCheck}><input type="checkbox" checked={alwaysAccept}
          onChange={event => setAlwaysAccept(event.target.checked)} />{t('commit.alwaysAccept')}</label>
      </div>
      <div className={css.dialogActions}>
        <button type="button" autoFocus className={css.secondaryButton} onClick={onCancel}>{t('tag.pushCancel')}</button>
        <button type="submit" className={css.primaryButton}>{t('commit.confirmCheckout')}</button>
      </div>
    </form>
  </dialog>
}

/**
 * Commit commands share one menu for a row and its SVG node. Opening never
 * selects the target, copies, or starts a read; copy targets the menu commit
 * and comparison always uses the still-selected commit as the baseline.
 */
function CommitContextMenu({ menu, compareAvailable, compareWorkingAvailable, showCopyHash, showCopySubject, showCompare, showCompareWorking, showHide, onCopyHash, onCopySubject, onCompare, onCompareWorking, onHide, onAddTag, onCreateBranch, onCherryPick, onRevert, onMerge, onCheckoutCommit, alwaysAccept, writePending, onClose }: {
  readonly menu: CommitMenuState
  readonly compareAvailable: boolean
  readonly compareWorkingAvailable: boolean
  readonly showCopyHash: boolean
  readonly showCopySubject: boolean
  readonly showCompare: boolean
  readonly showCompareWorking: boolean
  readonly showHide: boolean
  readonly onCopyHash: () => Promise<void>
  readonly onCopySubject: () => Promise<void>
  readonly onCompare: () => void
  readonly onCompareWorking: () => void
  readonly onHide: () => void
  readonly onMerge: (() => void) | undefined
  readonly onCherryPick: (() => void) | undefined
  readonly onRevert: (() => void) | undefined
  readonly onCheckoutCommit: (() => void) | undefined
  readonly alwaysAccept: boolean
  readonly writePending: boolean
  readonly onAddTag: () => void
  readonly onCreateBranch: () => void
  readonly onClose: (restoreFocus: boolean) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const firstItem = useRef<HTMLButtonElement>(null)
  const itemCount = 2 + Number(!!onCherryPick) + Number(!!onRevert) + Number(onMerge !== undefined) + Number(onCheckoutCommit !== undefined) + (showCopyHash ? 1 : 0) + (showCopySubject ? 1 : 0) + (showCompare && compareAvailable ? 1 : 0)
    + (showCompareWorking && compareWorkingAvailable ? 1 : 0) + (showHide ? 1 : 0)
  const addTagFirst = !showCopyHash && !showCopySubject
    && !(showCompare && compareAvailable) && !(showCompareWorking && compareWorkingAvailable) && !showHide
  const [position, setPosition] = useState(() => floatingPoint(
    menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, 12 + itemCount * MENU_ITEM_HEIGHT))

  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect()
    setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2,
      box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width,
      box?.height === undefined || box.height === 0 ? 12 + itemCount * MENU_ITEM_HEIGHT : box.height))
  }, [menu, itemCount])
  useLayoutEffect(() => { firstItem.current?.focus({ preventScroll: true }) }, [])

  const focusSource = () => {
    if (menu.source.isConnected) (menu.source as Element & { focus?: () => void }).focus?.()
    else menu.fallback?.focus()
  }
  const closeToSource = () => {
    focusSource()
    onClose(false)
  }

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target) === true) return
      onClose(false)
      window.setTimeout(() => {
        if (document.activeElement === null || document.activeElement === document.body) focusSource()
      }, 0)
    }
    const onResize = () => closeToSource()
    document.addEventListener('mousedown', onPointerDown, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onPointerDown, true)
      window.removeEventListener('resize', onResize)
    }
  }, [onClose])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation()
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    const index = items.findIndex(item => item === event.target || item === document.activeElement)
    if (event.key === 'Tab') {
      closeToSource()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeToSource()
      return
    }
    if (items.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length
      items[next]?.focus()
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    }
  }

  const runCopy = (copy: () => Promise<void>) => {
    onClose(true)
    void copy()
  }

  return (
    <div ref={root} className={css.contextMenu} role="menu" aria-label={t('commit.menuAria', { subject: menu.commit.subject })}
      data-git-graph-context-menu data-commit-menu data-commit-hash={menu.commit.hash}
      style={{ left: position.left, top: position.top }} onKeyDown={onKeyDown}>
      {showCopyHash && <button ref={firstItem} type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="copy-hash" onClick={() => runCopy(onCopyHash)}>{t('commit.copyHash')}</button>}
      {showCopySubject && <button ref={showCopyHash ? undefined : firstItem} type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="copy-subject" onClick={() => runCopy(onCopySubject)}>{t('commit.copySubject')}</button>}
      {showCompare && compareAvailable && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="compare" onClick={() => {
          onClose(true)
          onCompare()
        }}>{t('commit.compareWithSelected')}</button>}
      {showCompareWorking && compareWorkingAvailable && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-compare-working-tree data-commit-action="compare-working-tree" onClick={() => {
          onClose(true)
          onCompareWorking()
        }}>{t('commit.compareWorkingTree')}</button>}
      <button ref={addTagFirst ? firstItem : undefined} type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="add-tag" data-tag-action="create" onClick={() => {
          onClose(false)
          onAddTag()
        }}>{t('commit.addTag')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="create-branch" onClick={() => {
          onClose(false)
          onCreateBranch()
        }}>{t('commit.createBranch')}</button>
      {onCheckoutCommit && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="checkout" disabled={writePending} onClick={() => { onClose(false); onCheckoutCommit() }}>
        {t('commit.checkout')}{alwaysAccept ? '' : '…'}
      </button>}
      {onCherryPick && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="cherryPick" disabled={writePending} onClick={() => { onClose(false); onCherryPick() }}>{t('remote.cherryPick')}</button>}
      {onRevert && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="revert" disabled={writePending} onClick={() => { onClose(false); onRevert() }}>{t('remote.revert')}</button>}
      {onMerge && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="merge" disabled={writePending} onClick={() => { onClose(false); onMerge() }}>{t('remote.merge')}</button>}
      {showHide && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-commit-action="hide" onClick={() => {
          onClose(true)
          onHide()
        }}>{t('commit.hideObject')}</button>}
    </div>
  )
}

/** One command on a graph tag label. Left-click details stay untouched. */
function TagContextMenu({ menu, hasRemotes, onAction, onClose }: {
  readonly menu: TagMenuState
  readonly hasRemotes: boolean
  readonly onAction: (action: TagCommand) => void
  readonly onClose: (restoreFocus: boolean) => void
}) {
  const t = useText()
  const items: TagCommand[] = []
  if (menu.tag.annotated) items.push('details')
  items.push('delete')
  if (hasRemotes) items.push('push')
  items.push('archive', 'copy')
  return <ReferenceMenu menu={menu} label={t('tag.menuAria', { name: menu.tag.name })}
    attributes={{ 'data-tag-menu': '', 'data-tag-name': menu.tag.name, 'data-tag-object': menu.tag.objectHash }} onClose={onClose}
    items={items.map(action => ({ action, label: t(`tag.${action}Menu`), separator: action === 'archive',
      run: () => { onClose(action === 'copy' || action === 'details'); onAction(action) } }))} kind="tag" />
}

interface ReferenceMenuAnchor {
  readonly source: HTMLElement | SVGElement
  readonly fallback: HTMLElement | null
  readonly point: FloatingPoint
}
function ReferenceMenu({ menu, label, items, kind, attributes, onClose }: {
  menu: ReferenceMenuAnchor; label: string; kind: 'tag' | 'stash'; attributes?: Record<string, string>
  items: readonly { action: string; label: string; separator?: boolean; run: () => void }[]
  onClose: (restoreFocus: boolean) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const firstItem = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState(() => floatingPoint(
    menu.point.x + 2, menu.point.y + 2, MENU_WIDTH, 12 + MENU_ITEM_HEIGHT))

  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect()
    setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2,
      box?.width === undefined || box.width === 0 ? MENU_WIDTH : box.width,
      box?.height === undefined || box.height === 0 ? 12 + MENU_ITEM_HEIGHT : box.height))
  }, [menu])
  useLayoutEffect(() => { firstItem.current?.focus({ preventScroll: true }) }, [])

  const focusSource = () => {
    if (menu.source.isConnected) menu.source.focus()
    else menu.fallback?.focus()
  }
  const closeToSource = () => {
    focusSource()
    onClose(false)
  }

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target) === true) return
      onClose(false)
      window.setTimeout(() => {
        if (document.activeElement === null || document.activeElement === document.body) focusSource()
      }, 0)
    }
    const onResize = () => closeToSource()
    document.addEventListener('mousedown', onPointerDown, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onPointerDown, true)
      window.removeEventListener('resize', onResize)
    }
  }, [onClose])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation()
    if (event.key === 'Tab') { closeToSource(); return }
    if (event.key === 'Escape') { event.preventDefault(); closeToSource(); return }
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
    const index = buttons.findIndex(button => button === document.activeElement)
    const next = event.key === 'ArrowDown' ? index + 1 : event.key === 'ArrowUp' ? index - 1
      : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : undefined
    if (next === undefined) return
    event.preventDefault()
    buttons[(next + buttons.length) % buttons.length]?.focus()
  }

  return (
    <div ref={root} className={css.contextMenu} role="menu" aria-label={label}
      data-git-graph-context-menu {...attributes} style={{ left: position.left, top: position.top }} onKeyDown={onKeyDown}>
      {items.map((item, index) => <Fragment key={item.action}>
        {item.separator && <hr role="separator" />}
        <button ref={index === 0 ? firstItem : undefined} type="button" role="menuitem" tabIndex={-1}
          className={css.contextMenuItem} data-tag-action={kind === 'tag' ? item.action : undefined}
          data-stash-action={kind === 'stash' ? item.action : undefined} onClick={item.run}>{item.label}</button>
      </Fragment>)}
    </div>
  )
}

/** Commands for a changed-file row; every operation uses this row's exact side. */
function FileContextMenu({ menu, canOpenExternal, onDiff, onHistory, onCompareWorking, onOpenWorking, onOpenExternal, onCopyRelative, onCopyAbsolute, onClose }: {
  readonly menu: FileMenuState
  readonly canOpenExternal: boolean
  readonly onDiff: () => void
  readonly onHistory: () => void
  readonly onCompareWorking: () => void
  readonly onOpenWorking: () => void
  readonly onOpenExternal: () => void
  readonly onCopyRelative: () => void
  readonly onCopyAbsolute: () => void
  readonly onClose: (restoreFocus: boolean) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const firstItem = useRef<HTMLButtonElement>(null)
  const itemCount = 6 + Number(canOpenExternal) + Number(menu.review !== undefined)
  const [position, setPosition] = useState(() => floatingPoint(
    menu.point.x + 2, menu.point.y + 2, MENU_WIDTH + 48, 12 + itemCount * MENU_ITEM_HEIGHT))

  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect()
    setPosition(floatingPoint(menu.point.x + 2, menu.point.y + 2,
      box?.width === undefined || box.width === 0 ? MENU_WIDTH + 48 : box.width,
      box?.height === undefined || box.height === 0 ? 12 + itemCount * MENU_ITEM_HEIGHT : box.height))
  }, [menu])
  useLayoutEffect(() => { firstItem.current?.focus({ preventScroll: true }) }, [])

  const focusSource = () => {
    if (menu.source.isConnected) menu.source.focus()
    else menu.fallback?.focus()
  }
  const closeToSource = () => {
    focusSource()
    onClose(false)
  }
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target) === true) return
      onClose(false)
      window.setTimeout(() => {
        if (document.activeElement === null || document.activeElement === document.body) focusSource()
      }, 0)
    }
    const onResize = () => closeToSource()
    document.addEventListener('mousedown', onPointerDown, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onPointerDown, true)
      window.removeEventListener('resize', onResize)
    }
  }, [onClose])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation()
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
    const index = items.findIndex(item => item === event.target || item === document.activeElement)
    if (event.key === 'Tab') { closeToSource(); return }
    if (event.key === 'Escape') { event.preventDefault(); closeToSource(); return }
    if (items.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    }
  }
  const run = (action: () => void) => { onClose(true); action() }

  return (
    <div ref={root} className={`${css.contextMenu} ${css.fileMenu}`} role="menu" aria-label={t('file.menuAria', { path: menu.change.newPath })}
      data-git-graph-context-menu data-file-menu data-file-path={menu.change.newPath}
      style={{ left: position.left, top: position.top }} onKeyDown={onKeyDown}>
      <button ref={firstItem} type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="diff" onClick={() => run(onDiff)}>{t('file.menu.diff')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="history" onClick={() => run(onHistory)}>{t('file.menu.history')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="compare-working" onClick={() => run(onCompareWorking)}>{t('file.menu.compareWorking')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="open-working" onClick={() => run(onOpenWorking)}>{t('file.menu.openWorking')}</button>
      {canOpenExternal && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="open-external" onClick={() => run(onOpenExternal)}>{t('file.menu.openExternal')}</button>}
      {menu.review !== undefined && <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="review" onClick={() => run(() => menu.review?.mark(!menu.review.reviewed))}>
        {t(menu.review.reviewed ? 'review.markPending' : 'review.markReviewed')}
      </button>}
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="copy-relative" onClick={() => run(onCopyRelative)}>{t('file.menu.copyRelative')}</button>
      <button type="button" role="menuitem" tabIndex={-1} className={css.contextMenuItem}
        data-file-action="copy-absolute" onClick={() => run(onCopyAbsolute)}>{t('file.menu.copyAbsolute')}</button>
    </div>
  )
}

/** Prefer the bare remote short name, then avoid replacing an existing local branch. */
function defaultTrackingName(ref: string, branches: readonly GitGraphBranch[], remotes: readonly string[]): string {
  const name = remoteTrackingNameFromRef(ref) ?? ''
  const remote = [...remotes].sort((left, right) => right.length - left.length)
    .find(candidate => name.startsWith(`${candidate}/`))
  const base = (remote === undefined ? name : name.slice(remote.length + 1)).replaceAll('/', '-')
  const safe = base.length > 0 && base !== 'HEAD' && !base.endsWith('-HEAD') ? base : 'tracking-branch'
  const local = (candidate: string) => localBranchRefFromName(candidate) !== null
    && branches.some(branch => branch.kind === 'local' && branch.name === candidate)
  if (!local(safe)) return safe
  const stem = `${remote === undefined ? 'remote' : remote.replaceAll('/', '-')}-${safe}`
  let candidate = stem
  let suffix = 2
  while (local(candidate) || localBranchRefFromName(candidate) === null) {
    candidate = `${stem}-${suffix}`
    suffix += 1
  }
  return candidate
}

/**
 * A confirmation, not a write on open. It shows the exact remote ref and local
 * target, permits a rename, and offers the existing same-name branch as an
 * explicit choice that never rewrites that branch or its upstream.
 */
function TrackingCheckoutDialog({ branch, branches, remotes, pending, error, onCancel, onSubmit }: {
  readonly branch: GitGraphBranch
  readonly branches: readonly GitGraphBranch[]
  readonly remotes: readonly string[]
  readonly pending: boolean
  readonly error: string | undefined
  readonly onCancel: () => void
  readonly onSubmit: (request: GitGraphTrackingCheckoutRequest) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [localName, setLocalName] = useState(() => defaultTrackingName(branchRef(branch), branches, remotes))
  const [useExisting, setUseExisting] = useState(false)
  const localRef = localBranchRefFromName(localName)
  const existing = localRef === null ? undefined
    : branches.find(candidate => candidate.kind === 'local' && branchRef(candidate) === localRef)
  const effectiveExisting = useExisting && existing !== undefined
  const remoteName = remoteTrackingNameFromRef(branchRef(branch)) ?? branch.name

  useEffect(() => { nameRef.current?.focus(); nameRef.current?.select() }, [])
  useEffect(() => {
    if (existing === undefined) setUseExisting(false)
  }, [existing])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [])
    if (focusable.length === 0) return
    const index = focusable.findIndex(item => item === document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[next]?.focus()
  }

  const submit = () => {
    if (pending || localRef === null) return
    onSubmit({
      ref: branchRef(branch),
      localBranch: localName,
      expectedHash: branch.hash,
      mode: effectiveExisting ? 'existing' : 'create',
    })
  }

  return (
    <div className={css.dialogBackdrop} onMouseDown={event => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}>
      <div ref={root} className={css.dialog} role="dialog" aria-modal="true" aria-label={t('tracking.aria')}
        data-tracking-checkout data-tracking-ref={branchRef(branch)} data-tracking-pending={pending} onKeyDown={onKeyDown}>
        <div className={css.dialogTitle}>{t('tracking.title')}</div>
        <div className={css.dialogBody}>
          <div className={css.dialogField}>
            <span>{t('tracking.remoteRef')}</span>
            <code className={css.trackingRef} data-tracking-remote-ref>{branchRef(branch)}</code>
          </div>
          <label className={css.dialogField}>
            <span>{t('tracking.localName')}</span>
            <input ref={nameRef} type="text" value={localName} disabled={pending}
              aria-label={t('tracking.localName')} data-tracking-local-name
              onChange={event => setLocalName(event.target.value)} />
          </label>
          {existing !== undefined && (
            <label className={css.dialogCheck}>
              <input type="checkbox" checked={useExisting} disabled={pending} data-tracking-existing
                onChange={event => setUseExisting(event.target.checked)} />
              <span>{t('tracking.existing', { name: localName })}</span>
            </label>
          )}
          <p className={css.sheetNote}>
            {effectiveExisting
              ? t('tracking.existingHint', { name: localName })
              : t('tracking.createHint', { name: localName, upstream: remoteName })}
          </p>
          {existing !== undefined && !effectiveExisting && <p className={css.sheetNote} role="status">{t('tracking.nameOccupied', { name: localName })}</p>}
          {pending && <p className={css.sheetNote} role="status">{t('tracking.pending')}</p>}
          {error !== undefined && <div className={css.dialogError} role="alert" data-tracking-error>{t('tracking.failed', { message: error })}</div>}
        </div>
        <div className={css.dialogActions}>
          <button type="button" className={css.secondaryButton} disabled={pending} onClick={onCancel}>{t('tracking.cancel')}</button>
          <button type="button" className={css.primaryButton} disabled={pending || localRef === null}
            data-tracking-submit onClick={submit}>
            {effectiveExisting ? t('tracking.selectExisting') : t('tracking.create')}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Create one local branch at the commit that opened the menu. The form carries
 * the exact session repository and full commit hash captured on open; the Host
 * re-resolves both before writing. Keep the native form (Enter works) but stop
 * an IME confirmation key from submitting a half-composed branch name.
 */
function CreateBranchDialog({ dialog, pending, error, onCancel, onSubmit }: {
  readonly dialog: CreateBranchDialogState
  readonly pending: boolean
  readonly error: string | undefined
  readonly onCancel: () => void
  readonly onSubmit: (request: GitGraphCreateBranchRequest) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const compositionGuardUntil = useRef(0)
  const [branchName, setBranchName] = useState('')
  const [checkout, setCheckout] = useState(false)
  const nameId = 'dsh-git-graph-create-branch-name'
  const checkoutId = 'dsh-git-graph-create-branch-checkout'

  useEffect(() => { nameRef.current?.focus(); nameRef.current?.select() }, [])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
      || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)') ?? [])
    if (focusable.length === 0) return
    const index = focusable.findIndex(item => item === document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[next]?.focus()
  }

  const submit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || composing.current || Date.now() < compositionGuardUntil.current) return
    const name = branchName.trim()
    if (name.length === 0) return
    onSubmit({ commitHash: dialog.commit.hash, branchName: name, checkout })
  }

  return (
    <div className={css.dialogBackdrop} onMouseDown={event => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}>
      <div ref={root} className={css.dialog} role="dialog" aria-modal="true" aria-label={t('createBranch.aria')}
        data-create-branch data-create-branch-hash={dialog.commit.hash}
        data-create-branch-repository={dialog.repositoryPath} data-create-branch-pending={pending} onKeyDown={onKeyDown}>
        <form className={css.dialogForm} onSubmit={submit} data-create-branch-form
          onCompositionStart={() => { composing.current = true }}
          onCompositionEnd={() => {
            composing.current = false
            // Some IMEs emit the form submit in the same task as compositionend.
            compositionGuardUntil.current = Date.now() + 50
          }}>
          <div className={css.dialogTitle} id="dsh-git-graph-create-branch-title">{t('createBranch.title')}</div>
          <div className={css.dialogBody}>
            <div className={css.dialogField}>
              <span>{t('createBranch.repository')}</span>
              <code className={css.trackingRef} data-create-branch-repository-label
                title={dialog.repositoryPath}>{dialog.repositoryLabel}</code>
            </div>
            <div className={css.dialogField}>
              <span>{t('createBranch.commit')}</span>
              <code className={css.trackingRef} data-create-branch-commit title={dialog.commit.hash}>
                {shortHash(dialog.commit.hash)}
              </code>
            </div>
            <label className={css.dialogField} htmlFor={nameId}>
              <span>{t('createBranch.name')}</span>
              <input ref={nameRef} id={nameId} type="text" value={branchName} disabled={pending}
                aria-label={t('createBranch.name')} data-create-branch-name
                onChange={event => setBranchName(event.target.value)} />
            </label>
            <label className={css.dialogCheck} htmlFor={checkoutId}>
              <input id={checkoutId} type="checkbox" checked={checkout} disabled={pending} data-create-branch-checkout
                onChange={event => setCheckout(event.target.checked)} />
              <span>{t('createBranch.checkout')}</span>
            </label>
            <p className={css.sheetNote}>
              {checkout ? t('createBranch.checkoutHint') : t('createBranch.createHint')}
            </p>
            {pending && <p className={css.sheetNote} role="status" data-create-branch-pending-label>{t('createBranch.pending')}</p>}
            {error !== undefined && <div className={css.dialogError} role="alert" data-create-branch-error>
              {t('createBranch.failed', { message: error })}
            </div>}
          </div>
          <div className={css.dialogActions}>
            <button type="button" className={css.secondaryButton} disabled={pending}
              data-create-branch-cancel onClick={onCancel}>{t('createBranch.cancel')}</button>
            <button type="submit" className={css.primaryButton} disabled={pending || branchName.trim().length === 0}
              data-create-branch-submit>{t('createBranch.create')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

/**
 * Create one tag at the commit that opened the menu. The repository, commit and
 * full hash are fixed on open; defaults and push options come from the selected
 * repository's Git config. A collision is a second explicit confirmation that
 * keeps every form value intact when the user chooses another name.
 *
 * Adapted from mhutchie/vscode-git-graph (MIT), web/main.ts addTagAction at
 * 881a9e613045bacbbadf8940f6b6c5b8bd699335.
 */
function AddTagDialog({ dialog, collision, pending, error, onCancel, onSubmit, onOverwrite, onRename }: {
  readonly dialog: AddTagDialogState
  readonly collision: TagCollisionState | undefined
  readonly pending: boolean
  readonly error: string | undefined
  readonly onCancel: () => void
  readonly onSubmit: (request: GitGraphAddTagRequest, pushRemote: string | null) => void
  readonly onOverwrite: (pushRemote: string | null) => void
  readonly onRename: () => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const compositionGuardUntil = useRef(0)
  const typeEdited = useRef(false)
  const pushEdited = useRef(false)
  const [tagName, setTagName] = useState('')
  const [tagType, setTagType] = useState<'annotated' | 'lightweight'>(dialog.config.dialogAddTagType)
  const [message, setMessage] = useState('')
  const initialPush = dialog.remotes.length === 0 ? null
    : dialog.config.dialogAddTagPushToRemote ? defaultPushRemote(dialog.remotes, dialog.config.pushDefault) : null
  const [pushRemote, setPushRemote] = useState(initialPush ?? '')
  const pushRemoteRef = useRef(initialPush ?? '')
  const nameId = 'dsh-git-graph-add-tag-name'
  const typeId = 'dsh-git-graph-add-tag-type'
  const messageId = 'dsh-git-graph-add-tag-message'
  const pushId = 'dsh-git-graph-add-tag-push'
  const multipleRemotes = dialog.remotes.length > 1
  const selectedPush = dialog.remotes.includes(pushRemote) ? pushRemote : null
  const currentPushRemote = (): string | null => dialog.remotes.includes(pushRemoteRef.current)
    ? pushRemoteRef.current : null

  useEffect(() => { nameRef.current?.focus(); nameRef.current?.select() }, [])
  // Metadata is read in parallel with the graph. If it lands after the dialog
  // opened, apply the repository-bound defaults unless the user already chose.
  useEffect(() => {
    if (!typeEdited.current) setTagType(dialog.config.dialogAddTagType)
  }, [dialog.config.dialogAddTagType])
  useEffect(() => {
    if (pushEdited.current) return
    const next = dialog.remotes.length === 0 ? '' : dialog.config.dialogAddTagPushToRemote
      ? defaultPushRemote(dialog.remotes, dialog.config.pushDefault) ?? '' : ''
    pushRemoteRef.current = next
    setPushRemote(next)
  }, [dialog.config.dialogAddTagPushToRemote, dialog.config.pushDefault, dialog.remotes])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
      || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)') ?? [])
    if (focusable.length === 0) return
    const index = focusable.findIndex(item => item === document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[next]?.focus()
  }

  const submit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (collision !== undefined || pending || composing.current || Date.now() < compositionGuardUntil.current
      || tagName.length === 0) return
    const annotated = tagType === 'annotated'
    // Native select/checkbox state is authoritative at submit time, including
    // immediately after a select change and before a collision re-render.
    const control = root.current?.querySelector<HTMLInputElement | HTMLSelectElement>('[data-add-tag-push]')
    if (control instanceof HTMLSelectElement && dialog.remotes.includes(control.value)) {
      pushRemoteRef.current = control.value
    } else if (control instanceof HTMLInputElement && control.checked && dialog.remotes[0] !== undefined) {
      pushRemoteRef.current = dialog.remotes[0]
    } else {
      pushRemoteRef.current = ''
    }
    onSubmit({
      commitHash: dialog.commit.hash,
      tagName,
      annotated,
      ...(annotated ? { message } : {}),
      // The push target is deliberately not part of addTag. The parent first
      // reads the created tag from Git, then calls the separate push operation.
    }, currentPushRemote())
  }

  return (
    <div className={css.dialogBackdrop} onMouseDown={event => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}>
      <div ref={root} className={css.dialog} role="dialog" aria-modal="true" aria-label={t('addTag.aria')}
        data-add-tag data-create-tag data-add-tag-hash={dialog.commit.hash}
        data-add-tag-repository={dialog.repositoryPath} data-add-tag-pending={pending} onKeyDown={onKeyDown}>
        <form className={css.dialogForm} onSubmit={submit} data-add-tag-form
          onCompositionStart={() => { composing.current = true }}
          onCompositionEnd={() => {
            composing.current = false
            compositionGuardUntil.current = Date.now() + 50
          }}>
          <div className={css.dialogTitle} id="dsh-git-graph-add-tag-title">{t('addTag.title')}</div>
          <div className={css.dialogBody}>
            <div className={css.dialogField}>
              <span>{t('addTag.repository')}</span>
              <code className={css.trackingRef} data-add-tag-repository-label
                title={dialog.repositoryPath}>{dialog.repositoryLabel}</code>
            </div>
            <div className={css.dialogField}>
              <span>{t('addTag.commit')}</span>
              <code className={css.trackingRef} data-add-tag-commit title={dialog.commit.hash}>
                {shortHash(dialog.commit.hash)}
              </code>
            </div>
            {collision === undefined ? <>
              <label className={css.dialogField} htmlFor={nameId}>
                <span>{t('addTag.name')}</span>
                <input ref={nameRef} id={nameId} type="text" value={tagName} disabled={pending}
                  aria-label={t('addTag.name')} data-add-tag-name data-create-tag-name
                  onChange={event => setTagName(event.target.value)} />
              </label>
              {dialog.recentTags.length > 0 && <p className={css.sheetNote} data-add-tag-recent>
                {t('addTag.recentTags', { tags: dialog.recentTags.map(name => `"${name}"`).join(', ') })}
              </p>}
              <label className={css.dialogField} htmlFor={typeId}>
                <span>{t('addTag.type')}</span>
                <select id={typeId} className={css.select} value={tagType} disabled={pending}
                  aria-label={t('addTag.type')} data-add-tag-type data-create-tag-type
                  data-add-tag-sign={dialog.config.signTags}
                  onChange={event => {
                    typeEdited.current = true
                    setTagType(event.target.value === 'lightweight' ? 'lightweight' : 'annotated')
                  }}>
                  <option value="annotated">{t('addTag.annotated')}</option>
                  <option value="lightweight">{t('addTag.lightweight')}</option>
                </select>
              </label>
              {tagType === 'annotated' && <label className={css.dialogField} htmlFor={messageId}>
                <span>{t('addTag.message')}</span>
                <textarea id={messageId} value={message} disabled={pending} rows={4}
                  aria-label={t('addTag.message')} data-add-tag-message data-create-tag-message
                  onChange={event => setMessage(event.target.value)} />
              </label>}
              <p className={css.sheetNote}>{tagType === 'annotated'
                ? t(dialog.config.signTags ? 'addTag.annotatedSignedHint' : 'addTag.annotatedHint')
                : t('addTag.lightweightHint')}</p>
              {dialog.remotes.length === 1 && <label className={css.dialogCheck} htmlFor={pushId}>
                <input id={pushId} type="checkbox" checked={selectedPush !== null} disabled={pending}
                  aria-label={t('addTag.pushToRemote')} data-add-tag-push
                  onChange={event => {
                    pushEdited.current = true
                    const value = event.target.checked ? dialog.remotes[0]! : ''
                    pushRemoteRef.current = value
                    setPushRemote(value)
                  }} />
                <span>{t('addTag.pushToRemote')}</span>
              </label>}
              {multipleRemotes && <label className={css.dialogField} htmlFor={pushId}>
                <span>{t('addTag.pushToRemote')}</span>
                <select id={pushId} className={css.select} value={selectedPush ?? ''} disabled={pending}
                  aria-label={t('addTag.pushToRemote')} data-add-tag-push
                  onChange={event => {
                    pushEdited.current = true
                    pushRemoteRef.current = event.target.value
                    setPushRemote(event.target.value)
                  }}>
                  <option value="">{t('addTag.noPush')}</option>
                  {dialog.remotes.map(remote => <option key={remote} value={remote}>{remote}</option>)}
                </select>
              </label>}
              {dialog.remotes.length > 0 && <p className={css.sheetNote} data-add-tag-push-hint>
                {selectedPush === null
                  ? t('addTag.pushLocalHint')
                  : t('addTag.pushHint', { remote: selectedPush })}
              </p>}
              {pending && <p className={css.sheetNote} role="status" data-add-tag-pending-label>{t('addTag.pending')}</p>}
            </> : (
              <div className={css.dialogError} role="alert" data-add-tag-conflict
                data-add-tag-existing-object={collision.tag.objectHash}
                data-add-tag-conflict-push={collision.pushRemote ?? ''}>
                <p>{t('addTag.conflict', { name: collision.request.tagName })}</p>
                <p className={css.mono}>{t('addTag.conflictObject', {
                  object: shortHash(collision.tag.objectHash),
                  target: shortHash(collision.tag.targetHash ?? collision.tag.objectHash),
                })}</p>
                {error !== undefined && <p data-add-tag-conflict-error>{error}</p>}
                {pending && <p role="status" data-add-tag-overwrite-pending>{t('addTag.overwritePending')}</p>}
                <div className={css.dialogActions}>
                  <button type="button" className={css.secondaryButton} disabled={pending}
                    data-add-tag-rename onClick={onRename}>{t('addTag.chooseAnother')}</button>
                  <button type="button" className={css.primaryButton} disabled={pending}
                    data-add-tag-overwrite onClick={() => onOverwrite(currentPushRemote())}>{t('addTag.overwrite')}</button>
                </div>
              </div>
            )}
            {collision === undefined && error !== undefined && <div className={css.dialogError} role="alert" data-add-tag-error>
              {t('addTag.failed', { message: error })}
            </div>}
          </div>
          {collision === undefined && <div className={css.dialogActions}>
            <button type="button" className={css.secondaryButton} disabled={pending}
              data-add-tag-cancel onClick={onCancel}>{t('addTag.cancel')}</button>
            <button type="submit" className={css.primaryButton} disabled={pending || tagName.length === 0}
              data-add-tag-submit data-create-tag-submit>{t('addTag.create')}</button>
          </div>}
        </form>
      </div>
    </div>
  )
}

/**
 * Confirm and run the explicit Tag push. One remote is a simple confirmation;
 * multiple remotes use native checkboxes with the repository's default target
 * preselected. Results stay visible per remote when any push fails.
 */
function TagActionDialog({ dialog, pending, error, results, onCancel, onSubmit, onDelete, onArchive }: {
  readonly dialog: TagActionDialogState
  readonly pending: boolean
  readonly error: string | undefined
  readonly results: readonly GitGraphPushTagResult['remotes'][number][] | undefined
  readonly onCancel: () => void
  readonly onDelete: (remote: string | null) => void
  readonly onArchive: (format: 'zip' | 'tar') => void
  readonly onSubmit: (request: GitGraphPushTagRequest) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const [deleteRemote, setDeleteRemote] = useState('')
  const [format, setFormat] = useState<'zip' | 'tar'>('zip')
  const { action } = dialog
  const title = t(action === 'push' ? 'tag.pushTitle' : action === 'delete' ? 'tag.deleteMenu' : 'tag.archiveMenu')
  const multiple = dialog.remotes.length > 1
  const initial = multiple
    ? new Set(dialog.defaultRemote !== null && dialog.remotes.includes(dialog.defaultRemote)
      ? [dialog.defaultRemote] : dialog.remotes.slice(0, 1))
    : new Set(dialog.remotes.slice(0, 1))
  const [selected, setSelected] = useState(initial)

  useEffect(() => { submitRef.current?.focus() }, [])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled)') ?? [])
    if (focusable.length === 0) return
    const index = focusable.findIndex(item => item === document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[next]?.focus()
  }

  const toggle = (remote: string, checked: boolean) => {
    setSelected(current => {
      const next = new Set(current)
      if (checked) next.add(remote)
      else next.delete(remote)
      return next
    })
  }

  const submit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    if (action === 'delete') { onDelete(deleteRemote || null); return }
    if (action === 'archive') { onArchive(format); return }
    const remotes = dialog.remotes.filter(remote => selected.has(remote))
    if (remotes.length === 0) return
    onSubmit({ ref: `refs/tags/${dialog.tag.name}`, objectHash: dialog.tag.objectHash, remotes })
  }

  return (
    <div className={css.dialogBackdrop} onMouseDown={event => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}>
      <div ref={root} className={css.dialog} role="dialog" aria-modal="true" aria-label={title}
        data-tag-dialog={action} data-tag-push-dialog={action === 'push' || undefined} data-tag-push-ref={`refs/tags/${dialog.tag.name}`}
        data-tag-push-object={dialog.tag.objectHash} data-tag-push-pending={pending} onKeyDown={onKeyDown}>
        <form className={css.dialogForm} onSubmit={submit} data-tag-push-form>
          <div className={css.dialogTitle}>{title}</div>
          <div className={css.dialogBody}>
            <div className={css.dialogField}>
              <span>{t('tag.pushTag')}</span>
              <code className={css.trackingRef} data-tag-push-name>{dialog.tag.name}</code>
            </div>
            {action === 'push' && !multiple && <div className={css.dialogField}>
              <span>{t('tag.pushRemote')}</span>
              <code className={css.trackingRef} data-tag-push-remote={dialog.remotes[0]}>
                {dialog.remotes[0]}
              </code>
            </div>}
            {action === 'push' && multiple && <div className={css.dialogField} role="group" aria-label={t('tag.pushRemotes')} data-tag-push-remotes>
              <span>{t('tag.pushRemotes')}</span>
              {dialog.remotes.map(remote => <label key={remote} className={css.dialogCheck}>
                <input type="checkbox" checked={selected.has(remote)} disabled={pending}
                  aria-label={remote} data-tag-push-remote={remote}
                  onChange={event => toggle(remote, event.target.checked)} />
                <span>{remote}</span>
              </label>)}
            </div>}
            {action === 'delete' && dialog.remotes.length === 1 && <label className={css.dialogCheck}>
              <input type="checkbox" checked={deleteRemote !== ''} disabled={pending}
                onChange={event => setDeleteRemote(event.target.checked ? dialog.remotes[0]! : '')} />
              {t('tag.deleteFrom', { remote: dialog.remotes[0]! })}
            </label>}
            {action === 'delete' && multiple && <label className={css.dialogField}>{t('tag.deleteRemote')}
              <select value={deleteRemote} disabled={pending} onChange={event => setDeleteRemote(event.target.value)}>
                <option value="">{t('tag.localOnly')}</option>
                {dialog.remotes.map(remote => <option key={remote}>{remote}</option>)}
              </select>
            </label>}
            {action === 'archive' && <label className={css.dialogField}>{t('tag.archiveFormat')}
              <select value={format} disabled={pending} onChange={event => setFormat(event.target.value === 'zip' ? 'zip' : 'tar')}>
                <option value="zip">ZIP</option><option value="tar">TAR</option>
              </select>
            </label>}
            {results !== undefined && <div role="status" data-tag-push-results>
              {results.map(result => <p key={result.remote} data-tag-push-result-remote={result.remote}
                data-tag-push-result-ok={result.ok}>
                {result.ok ? t('tag.pushRemoteSuccess', { remote: result.remote })
                  : t('tag.pushRemoteFailed', { remote: result.remote, message: result.reason ?? t('common.unknown') })}
              </p>)}
            </div>}
            {error !== undefined && <div className={css.dialogError} role="alert" data-tag-push-error>
              {action === 'push' ? t('tag.pushFailed', { message: error }) : error}
            </div>}
            {pending && action === 'push' && <p className={css.sheetNote} role="status" data-tag-push-pending-label>{t('tag.pushPending')}</p>}
          </div>
          <div className={css.dialogActions}>
            <button type="button" className={css.secondaryButton} disabled={pending}
              data-tag-push-cancel onClick={onCancel}>{t('tag.pushCancel')}</button>
            <button ref={submitRef} type="submit" className={css.primaryButton}
              disabled={pending || (action === 'push' && selected.size === 0)} data-tag-push-submit>{t(action === 'push' ? 'tag.pushSubmit' : action === 'delete' ? 'tag.deleteSubmit' : 'tag.archiveSubmit')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

/**
 * Rename one exact local branch. The old ref and tip are bound when the menu
 * opens; the Host rechecks them and Git performs the rename without force.
 */
function RenameBranchDialog({ dialog, pending, error, onCancel, onSubmit }: {
  readonly dialog: RenameBranchDialogState
  readonly pending: boolean
  readonly error: string | undefined
  readonly onCancel: () => void
  readonly onSubmit: (request: GitGraphRenameBranchRequest) => void
}) {
  const t = useText()
  const root = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const compositionGuardUntil = useRef(0)
  const [newName, setNewName] = useState('')
  const nameId = 'dsh-git-graph-rename-branch-name'

  useEffect(() => { nameRef.current?.focus() }, [])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || composing.current
      || event.nativeEvent.keyCode === 229 || Date.now() < compositionGuardUntil.current)) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (!pending) onCancel()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = Array.from(root.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled)') ?? [])
    if (focusable.length === 0) return
    const index = focusable.findIndex(item => item === document.activeElement)
    const next = event.shiftKey ? (index <= 0 ? focusable.length - 1 : index - 1) : (index + 1) % focusable.length
    event.preventDefault()
    focusable[next]?.focus()
  }

  const submit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || composing.current || Date.now() < compositionGuardUntil.current || newName.length === 0) return
    onSubmit({ ref: dialog.ref, expectedHash: dialog.tip, newBranchName: newName })
  }

  return (
    <div className={css.dialogBackdrop} onMouseDown={event => {
      if (event.target === event.currentTarget && !pending) onCancel()
    }}>
      <div ref={root} className={css.dialog} role="dialog" aria-modal="true" aria-label={t('renameBranch.aria')}
        data-rename-branch data-rename-local-branch data-rename-branch-ref={dialog.ref}
        data-rename-branch-hash={dialog.tip} data-rename-branch-repository={dialog.repositoryPath}
        data-rename-branch-pending={pending} onKeyDown={onKeyDown}>
        <form className={css.dialogForm} onSubmit={submit} data-rename-branch-form
          onCompositionStart={() => { composing.current = true }}
          onCompositionEnd={() => {
            composing.current = false
            compositionGuardUntil.current = Date.now() + 50
          }}>
          <div className={css.dialogTitle} id="dsh-git-graph-rename-branch-title">{t('renameBranch.title')}</div>
          <div className={css.dialogBody}>
            <div className={css.dialogField}>
              <span>{t('renameBranch.repository')}</span>
              <code className={css.trackingRef} data-rename-branch-repository-label
                title={dialog.repositoryPath}>{dialog.repositoryLabel}</code>
            </div>
            <div className={css.dialogField}>
              <span>{t('renameBranch.oldBranch')}</span>
              <code className={css.trackingRef} data-rename-branch-old-name>{dialog.branch.name}</code>
            </div>
            <div className={css.dialogField}>
              <span>{t('renameBranch.oldRef')}</span>
              <code className={css.trackingRef} data-rename-branch-old-ref title={dialog.ref}>{dialog.ref}</code>
            </div>
            <label className={css.dialogField} htmlFor={nameId}>
              <span>{t('renameBranch.name')}</span>
              <input ref={nameRef} id={nameId} type="text" value={newName} disabled={pending}
                aria-label={t('renameBranch.name')} data-rename-branch-name
                onChange={event => setNewName(event.target.value)} />
            </label>
            <p className={css.sheetNote}>{t('renameBranch.hint')}</p>
            {pending && <p className={css.sheetNote} role="status" data-rename-branch-pending-label>{t('renameBranch.pending')}</p>}
            {error !== undefined && <div className={css.dialogError} role="alert" data-rename-branch-error>
              {t('renameBranch.failed', { message: error })}
            </div>}
          </div>
          <div className={css.dialogActions}>
            <button type="button" className={css.secondaryButton} disabled={pending}
              data-rename-branch-cancel onClick={onCancel}>{t('renameBranch.cancel')}</button>
            <button type="submit" className={css.primaryButton} disabled={pending || newName.length === 0}
              data-rename-branch-submit>{t('renameBranch.rename')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

/**
 * Draws every reference on the commit, never a "+N" summary: the row trades
 * subject width for reference width, and each chip ellipsizes its own name when
 * the row is too narrow, so no reference is silently hidden.
 */
function RefBadges({ refs, commitHash, currentBranch, remotes, combine, checkoutOnDoubleClick = false }: {
  readonly refs: readonly GitGraphRef[]; readonly commitHash: string; readonly currentBranch?: string | null
  readonly remotes: readonly string[]; readonly combine: boolean
  /** Only graph labels opt into the write gesture; details keep single-click copy. */
  readonly checkoutOnDoubleClick?: boolean
}) {
  const t = useText()
  const openBranchMenu = useContext(BranchMenuContext)
  const checkoutActions = useContext(BranchCheckoutContext)
  const trackingActions = useContext(TrackingCheckoutContext)
  const openTag = useContext(TagOpenContext)
  const openTagMenu = useContext(TagMenuContext)
  const openStash = useContext(StashOpenContext)
  const ordered = referenceLabels(refs, remotes, combine, currentBranch ?? null)
  return refs.length === 0 ? null : (
    <span className={css.refs} aria-label={t('refs.aria')}>
      {ordered.map(({ ref, remotes: joined }) => {
        const stashTarget = ref.kind === 'stash' && openStash !== undefined
        const branch = ref.kind === 'stash' ? undefined : branchForRef(ref, commitHash, currentBranch ?? null)
        const branchHandlers = branchMenuHandlers(openBranchMenu, branch)
        const checkoutTarget = checkoutOnDoubleClick && branch !== undefined && checkoutActions?.canCheckout(branch) === true
          ? branch : undefined
        const trackingTarget = checkoutOnDoubleClick && branch !== undefined && branch.kind === 'remote'
          && trackingActions?.canTrack(branch) === true ? branch : undefined
        const tagHandlers = ref.kind === 'tag' ? tagMenuHandlers(openTagMenu, ref.name, commitHash) : undefined
        return (
          <span key={`${ref.kind}:${ref.name}`} className={css.ref} data-kind={ref.kind} data-combined={joined.length > 0} title={[ref.name, ...joined.map(remote => remote.name)].join('\n')}>
            <CopyButton value={ref.name} label={stashTarget ? t('stash.open', { selector: ref.name.replace(/^refs\//u, '') })
              : checkoutTarget !== undefined ? t('branch.checkoutLabel', { name: ref.name }) : t('refs.copy', { name: ref.name })} className={css.refCopy}
              copy={checkoutTarget === undefined && !stashTarget && !(ref.kind === 'tag' && openTag !== undefined)} branch={branch}
              tagRef={ref.kind === 'tag' ? ref.name : undefined}
              stashRef={stashTarget ? commitHash : undefined}
              {...(ref.kind === 'tag' && openTag !== undefined ? { onClick: () => { openTag(ref.name) } } : {})}
              {...(stashTarget ? { onClick: () => { openStash?.(commitHash) } } : {})}
              {...(checkoutTarget === undefined ? {} : { onDoubleClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
                event.preventDefault()
                event.stopPropagation()
                checkoutActions?.checkout(checkoutTarget)
              } })}
              {...(trackingTarget === undefined ? {} : { onDoubleClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
                event.preventDefault()
                event.stopPropagation()
                trackingActions?.open(trackingTarget, event.currentTarget)
              } })}
              {...(branchHandlers ?? {})}
              {...(tagHandlers ?? {})}
              hint={`${ref.kind === 'remote' ? t('refs.remoteHint') : ref.kind === 'head' ? t('toolbar.localBranches') : t('metadata.tags')} · ${ref.name}${ref.kind === 'head' && ref.name === currentBranch ? ` · ${t('refs.current')}` : ''}${checkoutTarget !== undefined ? ` · ${t('branch.doubleClickCheckout')}` : ''}${trackingTarget !== undefined ? ` · ${t('branch.trackCheckout')}` : ''}`}>
              <svg className={css.refIcon} viewBox="0 0 16 16" aria-hidden="true">
                {ref.kind === 'tag' ? (
                  <>
                    <path d="M3 3h4.1L13 8.9 8.9 13 3 7.1V3Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    <circle cx="5.2" cy="5.2" r="1" fill="currentColor" />
                  </>
                ) : (
                  <>
                    <path d="M5 4.4v7.2M5 8h3a2.5 2.5 0 0 1 2.5 2.5V12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="5" cy="3" r="1.7" fill="currentColor" />
                    <circle cx="5" cy="13" r="1.7" fill="currentColor" />
                    <circle cx="10.5" cy="13" r="1.7" fill="currentColor" />
                  </>
                )}
              </svg>
              <span className={css.refName}>{ref.kind === 'stash' ? ref.name.replace(/^refs\//u, '') : ref.name}</span>
              {ref.kind === 'head' && ref.name === currentBranch && <span className={css.currentBranch}>{t('refs.current')}</span>}
            </CopyButton>
            {joined.map(remote => {
              const remoteBranch = branchForRef(remote, commitHash, currentBranch ?? null)
              const remoteHandlers = branchMenuHandlers(openBranchMenu, remoteBranch)
              const remoteTracking = checkoutOnDoubleClick && remoteBranch !== undefined
                && trackingActions?.canTrack(remoteBranch) === true ? remoteBranch : undefined
              return <CopyButton key={remote.name} value={remote.name} label={t('refs.copy', { name: remote.name })} className={css.remoteJoined}
                {...(remoteHandlers ?? {})}
                {...(remoteTracking === undefined ? {} : { onDoubleClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
                  event.preventDefault()
                  event.stopPropagation()
                  trackingActions?.open(remoteTracking, event.currentTarget)
                } })}
                hint={`${t('refs.remoteHint')} · ${remote.name}${remoteTracking === undefined ? '' : ` · ${t('branch.trackCheckout')}`}`}>{remote.name.slice(0, -ref.name.length - 1)}</CopyButton>
            })}
          </span>
        )
      })}
    </span>
  )
}

/** One rendered row's vertical box inside the commit list. */
interface RowBox {
  readonly top: number
  readonly height: number
}

/**
 * Measured boxes of the rendered rows. `rows[0]` is the first commit row and
 * `workingTree` the uncommitted-changes row above it; rows grow when a commit
 * carries enough references to wrap the labels onto a second line.
 */
interface RowMetrics {
  readonly workingTree: RowBox | undefined
  readonly rows: readonly RowBox[]
  readonly total: number
}

function rowBox(metrics: RowMetrics, row: number, rowHeight: number): RowBox {
  const box = row < 0 ? metrics.workingTree : metrics.rows[row]
  if (box !== undefined) return box
  const shift = metrics.workingTree === undefined ? 0 : rowHeight
  return row < 0 ? { top: 0, height: rowHeight } : { top: shift + row * rowHeight, height: rowHeight }
}

/** Geometry to draw with before the first measurement lands. */
function uniformRowMetrics(rowCount: number, workingTreeChanged: boolean, rowHeight: number): RowMetrics {
  const shift = workingTreeChanged ? rowHeight : 0
  return {
    workingTree: workingTreeChanged ? { top: 0, height: rowHeight } : undefined,
    rows: Array.from({ length: rowCount }, (_, index) => ({ top: shift + index * rowHeight, height: rowHeight })),
    total: shift + rowCount * rowHeight,
  }
}

/** Same geometry within half a pixel, so the measuring effect settles. */
function sameRowBox(left: RowBox | undefined, right: RowBox | undefined): boolean {
  if (left === undefined || right === undefined) return left === right
  return Math.abs(left.top - right.top) < 0.5 && Math.abs(left.height - right.height) < 0.5
}

function sameRowMetrics(left: RowMetrics, right: RowMetrics): boolean {
  if (!sameRowBox(left.workingTree, right.workingTree) || Math.abs(left.total - right.total) >= 0.5) return false
  if (left.rows.length !== right.rows.length) return false
  return left.rows.every((box, index) => sameRowBox(box, right.rows[index]))
}

interface GraphSvgProps {
  readonly layout: GraphLayout
  readonly workingTreeChanged: boolean
  readonly selectedHash: string | undefined
  /** Measured vertical box of every row, so wrapping reference labels stay aligned. */
  readonly metrics: RowMetrics
  readonly onSelect: (hash: string) => void
  readonly rowHeight: number
  readonly lineStyle: GraphLineStyle
  readonly palette: GraphPalette
  readonly hoveredHash: string | undefined
  readonly onHover: (hover: CommitHover | undefined) => void
  readonly onCommitMenu: (commit: GitGraphCommit, source: SVGElement, point: FloatingPoint) => void
  readonly onCompare: (hash: string) => boolean
}

function GraphSvg({ layout, workingTreeChanged, selectedHash, metrics, onSelect, rowHeight, lineStyle, palette, hoveredHash, onHover, onCommitMenu, onCompare }: GraphSvgProps) {
  const t = useText()
  const laneWidth = 16
  const graphPadding = 16
  const graphWidth = graphDisplayWidth(layout.laneCount)
  const graphHeight = Math.max(rowHeight, metrics.total)
  const colours = palette === 'accessible' ? ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9'] : ['#0085d9', '#d9008f', '#00a86b', '#d98500', '#7b4bc4', '#e138e8', '#00a7a0', '#dc5b23', '#6f24d6', '#b38b00']
  const headNode = layout.nodes.find(node => node.commit.isHead)
  const pointX = (lane: number) => graphPadding + lane * laneWidth
  const pointY = (row: number) => {
    const box = rowBox(metrics, row, rowHeight)
    return box.top + box.height / 2
  }
  const pathForEdge = (edge: GraphLayout['edges'][number]) => {
    const x1 = pointX(edge.fromLane)
    const x2 = pointX(edge.toLane)
    const y1 = pointY(edge.row)
    const y2 = edge.row + 1 === layout.nodes.length ? metrics.total : pointY(edge.row + 1)
    if (x1 === x2) return `M ${x1} ${y1} L ${x2} ${y2}`
    if (lineStyle === 'straight') return `M ${x1} ${y1} L ${x2} ${y2}`
    const from = rowBox(metrics, edge.row, rowHeight)
    const to = rowBox(metrics, edge.row + 1, rowHeight)
    const span = y2 - y1
    // A tall row (wrapped labels) or an open inline panel gets a longer, gentler
    // curve instead of a fixed radius measured in rows.
    const curve = span > Math.min(from.height, to.height) * 1.5 ? span * 0.4 : Math.min(from.height, to.height) * 0.8
    return `M ${x1} ${y1} C ${x1} ${y1 + curve}, ${x2} ${y2 - curve}, ${x2} ${y2}`
  }

  return (
    <svg
      className={css.graph}
      width={graphWidth}
      height={graphHeight}
      viewBox={`0 0 ${graphWidth} ${graphHeight}`}
      role="img"
      aria-label={t('graph.aria')}
    >
      {workingTreeChanged && headNode !== undefined && (
        <path
          className={css.workingTreeEdge}
          d={`M ${pointX(0)} ${pointY(-1)} C ${pointX(0)} ${pointY(-1) + rowBox(metrics, -1, rowHeight).height * 0.8}, ${pointX(headNode.lane)} ${pointY(headNode.row) - rowBox(metrics, headNode.row, rowHeight).height * 0.8}, ${pointX(headNode.lane)} ${pointY(headNode.row)}`}
        />
      )}
      {layout.edges.map((edge, index) => {
        const colour = colours[edge.colour % colours.length] ?? colours[0]
        const path = pathForEdge(edge)
        return (
          <g key={`${edge.row}-${edge.fromLane}-${edge.toLane}-${edge.colour}-${index}`}>
            <path className={css.graphShadow} d={path} />
            <path className={css.graphLine} d={path} stroke={colour} strokeDasharray={edge.missingParent ? '3 3' : undefined} data-missing-parent={edge.missingParent} />
          </g>
        )
      })}
      {layout.nodes.map(node => {
        const x = pointX(node.lane)
        const y = pointY(node.row)
        const colour = colours[node.colour % colours.length] ?? colours[0]
        const selected = node.commit.hash === selectedHash
        return (
          <g
            key={node.commit.hash}
            className={selected ? css.graphNodeSelected : css.graphNode}
            aria-current={node.commit.isHead}
            data-hovered={node.commit.hash === hoveredHash}
            onMouseEnter={event => onHover({ hash: node.commit.hash, point: { x: event.clientX, y: event.clientY } })}
            onMouseLeave={() => onHover(undefined)}
            role="button"
            tabIndex={selected ? 0 : -1}
            data-commit-node={node.commit.hash}
            aria-pressed={selected}
            aria-label={t('graph.selectCommit', { hash: shortHash(node.commit.hash), subject: node.commit.subject })}
            onClick={event => {
              if ((event.ctrlKey || event.metaKey) && onCompare(node.commit.hash)) {
                event.preventDefault()
                event.stopPropagation()
                return
              }
              onSelect(node.commit.hash)
            }}
            onContextMenu={event => {
              event.preventDefault()
              event.stopPropagation()
              const box = event.currentTarget.getBoundingClientRect()
              onCommitMenu(node.commit, event.currentTarget, event.clientX === 0 && event.clientY === 0
                ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY })
            }}
            onKeyDown={event => {
              if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                const box = event.currentTarget.getBoundingClientRect()
                event.preventDefault()
                event.stopPropagation()
                onCommitMenu(node.commit, event.currentTarget, { x: box.left, y: box.bottom })
              } else if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onSelect(node.commit.hash)
              }
            }}
          >
            <circle className={css.graphHitArea} cx={x} cy={y} r={9} />
            <circle cx={x} cy={y} r={selected ? 5.5 : 4} fill={node.commit.isHead ? 'var(--git-graph-bg)' : colour} stroke={node.commit.isHead ? colour : 'var(--git-graph-bg)'} />
          </g>
        )
      })}
      {workingTreeChanged && <circle className={css.workingTreeNode} cx={pointX(0)} cy={pointY(-1)} r={5} />}
    </svg>
  )
}

function commitMatchesFind(commit: GitGraphCommit, text: string, caseSensitive: boolean, pattern?: RegExp): boolean {
  const haystack = [commit.subject, commit.body ?? '', commit.author, commit.email, commit.hash, commit.date, commit.committerDate, ...commit.refs.map(ref => ref.name)].join(' ')
  return pattern?.test(haystack) ?? (caseSensitive ? haystack.includes(text) : haystack.toLocaleLowerCase().includes(text.toLocaleLowerCase()))
}

/**
 * Labels use the same measured row boxes as the SVG and follow their own node.
 * They report how far right their widest row reaches, so the graph column can
 * reserve exactly that much room and keep every label at its natural size.
 */
function GraphReferenceLabels({ layout, metrics, remotes, currentBranch, combine, showBranches, showStashes, onExtent }: {
  readonly layout: GraphLayout; readonly metrics: RowMetrics; readonly remotes: readonly string[]
  readonly currentBranch: string | null; readonly combine: boolean
  readonly showBranches: boolean; readonly showStashes: boolean
  readonly onExtent: (extent: number) => void
}) {
  const layerRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const layer = layerRef.current
    if (layer === null) return
    let extent = 0
    for (const row of layer.querySelectorAll<HTMLElement>(`.${css.graphRefRow}`)) {
      const container = row.querySelector<HTMLElement>(`.${css.refs}`)
      if (container === null) continue
      // The chips never shrink here, so this is the natural label width.
      extent = Math.max(extent, Number.parseFloat(row.style.left) + container.getBoundingClientRect().width)
    }
    onExtent(extent)
  }, [layout, combine, remotes, onExtent])
  return <div className={css.graphRefs} ref={layerRef} style={{ width: 'calc(var(--git-graph-svg-width) + var(--git-graph-ref-width))',
    height: metrics.total }} data-graph-reference-labels>
    {layout.nodes.map(node => <div key={node.commit.hash} className={css.graphRefRow} data-ref-commit={node.commit.hash}
      style={{ left: 30 + node.lane * 16, top: (metrics.rows[node.row] ?? metrics.workingTree)?.top ?? 0, height: (metrics.rows[node.row] ?? metrics.workingTree)?.height }}>
      <RefBadges refs={node.commit.refs.filter(ref => ref.kind !== 'tag'
        && ((ref.kind !== 'head' && ref.kind !== 'remote') || showBranches)
        && (ref.kind !== 'stash' || showStashes))} commitHash={node.commit.hash} remotes={remotes} combine={combine} currentBranch={currentBranch} checkoutOnDoubleClick />
    </div>)}
  </div>
}

function CommitRow({ commit, selected, tabbable, display, findActive, findCurrent, dimmed = false, onSelect, onCompare, onCommitMenu, currentBranch, hovered, remotes, avatar }: {
  readonly commit: GitGraphCommit
  readonly selected: boolean
  readonly tabbable: boolean
  readonly display: GitGraphDisplaySettings
  readonly findActive: boolean
  readonly findCurrent: boolean
  readonly dimmed?: boolean
  readonly onSelect: () => void
  readonly onCompare: () => boolean
  readonly onCommitMenu: (source: HTMLElement, point: FloatingPoint) => boolean
  readonly currentBranch: string | null
  readonly hovered: boolean
  readonly remotes: readonly string[]
  readonly avatar: GitGraphAvatar | undefined
}) {
  const t = useText()
  const visibleRefs = commit.refs.filter(ref =>
    (ref.kind !== 'tag' || display.showTags)
    && ((ref.kind !== 'head' && ref.kind !== 'remote') || display.showBranches)
    && (ref.kind !== 'stash' || display.showStashes))
  return (
    <div role="button" tabIndex={tabbable ? 0 : -1} data-commit-hash={commit.hash} data-head={commit.isHead || undefined} data-hovered={hovered} data-find-current={findCurrent || undefined} data-dimmed={dimmed || undefined} className={`${selected ? `${css.commit} ${css.commitSelected}` : css.commit}${dimmed ? ` ${css.dimmed}` : ''}`} aria-pressed={selected}
      onClick={event => {
        if ((event.ctrlKey || event.metaKey) && onCompare()) {
          event.preventDefault()
          event.stopPropagation()
          return
        }
        onSelect()
      }}
      onContextMenu={event => {
        // Inline reference/copy buttons own their right-click behavior.
        if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea') !== null) return
        const box = event.currentTarget.getBoundingClientRect()
        const point = event.clientX === 0 && event.clientY === 0 ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY }
        if (!onCommitMenu(event.currentTarget, point)) return
        event.preventDefault()
        event.stopPropagation()
      }}
      onKeyDown={event => {
        if (event.target === event.currentTarget && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
          const box = event.currentTarget.getBoundingClientRect()
          if (!onCommitMenu(event.currentTarget, { x: box.left, y: box.bottom })) return
          event.preventDefault()
          event.stopPropagation()
        } else if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          onSelect()
        }
      }}>
      <span className={css.commitDescription}>
        {/* The head dot and avatar stay centred beside the whole two-line body:
            when the references wrap, the subject drops below them as one block. */}
        <span className={css.commitLead}>
          {commit.isHead && <span className={css.headDot} title={t('graph.head')} aria-label={t('graph.head')} />}
          <Avatar email={commit.email} name={commit.author} avatar={avatar} />
        </span>
        <span className={css.commitBody}>
          {display.referenceAlignment !== 'graph' && <RefBadges refs={display.referenceAlignment === 'normal' ? visibleRefs : visibleRefs.filter(ref => ref.kind !== 'tag')} commitHash={commit.hash} currentBranch={currentBranch} remotes={remotes} combine={display.combineReferences} checkoutOnDoubleClick />}
          <span className={findActive ? `${css.subject} ${css.findHighlight}` : css.subject} title={commit.subject}>{commit.subject ? <MessageText text={commit.subject} subject markdown={display.richText} /> : t('common.noSubject')}</span>
          {display.showTags && display.referenceAlignment !== 'normal' && <span className={css.tagsRight}><RefBadges refs={visibleRefs.filter(ref => ref.kind === 'tag')} commitHash={commit.hash} currentBranch={currentBranch} remotes={remotes} combine={false} /></span>}
        </span>
      </span>
      {display.showDate && <span className={css.commitDate} title={`${t(display.dateSource === 'author' ? 'details.authorDate' : 'details.committerDate')} · ${formatDate(commitDate(commit, display.dateSource))}`}>{formatDateValue(commitDate(commit, display.dateSource), display.dateFormat)}</span>}
      {display.showAuthor && <span className={css.commitAuthor} title={`${commit.author} <${commit.email}>`}>{commit.author}</span>}
      {display.showHash && <span className={`${css.hash} ${css.commitHash}`} title={commit.hash}>{shortHash(commit.hash)}</span>}
    </div>
  )
}

function FileGlyph() {
  return (
    <svg className={css.fileGlyph} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 1.8h4.8l3.2 3.2v9.2H4V1.8Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M8.8 1.8v3.2H12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

function FolderGlyph({ open }: { readonly open: boolean }) {
  return (
    <svg className={css.fileGlyph} viewBox="0 0 16 16" aria-hidden="true">
      {open ? (
        <>
          <path d="M1.8 3.2h4.2l1.6 1.8h6.6v2.2H1.8V3.2Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M1.8 7.2h12.4l-1.7 5.6H3.5L1.8 7.2Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      ) : (
        <path d="M1.8 3.2h4.2l1.6 1.8h6.6v7.8H1.8V3.2Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      )}
    </svg>
  )
}

function FileChangeStatus({ type }: { readonly type: GitGraphCommitDetails['fileChanges'][number]['type'] }) {
  const t = useText()
  const label = t(`file.status.${type}`)
  return <code className={`${css.hash} ${css.fileStatus}`} data-status={type} title={label}>{type}</code>
}

type FileTreeNode =
  | { readonly kind: 'folder'; readonly name: string; readonly fullPath: string; readonly children: FileTreeNode[] }
  | { readonly kind: 'file'; readonly name: string; readonly change: GitGraphFileChange }

function pathSegments(path: string): string[] {
  return path.split(/[/\\]+/u).filter(segment => segment.length > 0)
}

/**
 * Group changed file paths into a directory tree (like vscode-git-graph).
 * Directory nodes collect nested folders; leaves carry the file change.
 */
function buildFileTree(changes: readonly GitGraphFileChange[]): FileTreeNode[] {
  interface Group { readonly children: Map<string, Group>; readonly files: Map<string, GitGraphFileChange> }
  const rootGroup: Group = { children: new Map(), files: new Map() }
  for (const change of changes) {
    const segments = pathSegments(change.newPath)
    let group = rootGroup
    for (const segment of segments.slice(0, -1)) {
      let next = group.children.get(segment)
      if (next === undefined) {
        next = { children: new Map(), files: new Map() }
        group.children.set(segment, next)
      }
      group = next
    }
    const name = segments[segments.length - 1] ?? change.newPath
    group.files.set(name, change)
  }
  const build = (group: Group, prefix: string): FileTreeNode[] => {
    const nodes: FileTreeNode[] = []
    for (const [name, child] of [...group.children].sort(([a], [b]) => a.localeCompare(b))) {
      // Compact chains of folders that contain nothing but a single subfolder
      // into one row ("a / b"), like vscode-git-graph's compact folders.
      let displayName = name
      let fullPath = prefix.length === 0 ? name : `${prefix}/${name}`
      let current = child
      while (current.files.size === 0 && current.children.size === 1) {
        const entry = [...current.children][0]
        if (entry === undefined) break
        displayName += ` / ${entry[0]}`
        fullPath += `/${entry[0]}`
        current = entry[1]
      }
      nodes.push({ kind: 'folder', name: displayName, fullPath, children: build(current, fullPath) })
    }
    for (const [name, change] of [...group.files].sort(([a], [b]) => a.localeCompare(b))) {
      nodes.push({ kind: 'file', name, change })
    }
    return nodes
  }
  return build(rootGroup, '')
}

/** A single changed-file row, shared by the tree leaves and the flat list. */
function FileLeaf({ change, name, onOpenFile, scope, review }: {
  readonly change: GitGraphFileChange
  readonly name: string
  readonly onOpenFile: (change: GitGraphFileChange) => void
  readonly scope?: FileMenuScope | undefined
  readonly review?: FileReviewState | undefined
}) {
  const t = useText()
  const openFileMenu = useContext(FileMenuContext)
  const textFile = change.additions !== null && change.additions !== undefined && change.deletions !== null && change.deletions !== undefined
  const showStats = textFile
  const reviewAction = review?.active === true ? {
    reviewed: review.checked.has(fileChangeReviewKey(change)),
    mark: (reviewed: boolean) => review.onToggle(change, reviewed),
  } : undefined
  const openDiff = () => {
    reviewAction?.mark(true)
    onOpenFile(change)
  }
  const menuScope: FileMenuScope = { ...(scope ?? { origin: 'commit' }), openDiff, review: reviewAction }
  return (
    <li className={css.fileLeaf}>
      <button
        type="button"
        className={css.fileRecord}
        title={t('file.openDiff', { path: change.newPath })}
        data-graph-file={change.newPath}
        data-file-review={reviewAction === undefined ? undefined : reviewAction.reviewed ? 'reviewed' : 'pending'}
        aria-description={reviewAction === undefined ? undefined : t(reviewAction.reviewed ? 'review.reviewed' : 'review.pending')}
        onClick={openDiff}
        onContextMenu={event => {
          if (openFileMenu === undefined) return
          const box = event.currentTarget.getBoundingClientRect()
          if (!openFileMenu(change, event.currentTarget,
            event.clientX === 0 && event.clientY === 0 ? { x: box.left, y: box.bottom } : { x: event.clientX, y: event.clientY },
            menuScope)) return
          event.preventDefault()
          event.stopPropagation()
        }}
        onKeyDown={event => {
          if (openFileMenu === undefined || (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10'))) return
          const box = event.currentTarget.getBoundingClientRect()
          if (!openFileMenu(change, event.currentTarget, { x: box.left, y: box.bottom }, menuScope)) return
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <FileGlyph />
        <FileChangeStatus type={change.type} />
        <span className={css.fileName} data-status={change.type}>{name}</span>
        {change.type === 'R' && <span className={css.renamePath} title={`${change.oldPath} → ${change.newPath}`}>← {change.oldPath}</span>}
        {!textFile && <span className={css.fileChangeStat}>{t('file.noStats')}</span>}
        {showStats && (
          <span className={css.fileAddDel}>
            (<span className={css.fileAdd}>+{change.additions}</span>|<span className={css.fileDel}>−{change.deletions}</span>)
          </span>
        )}
      </button>
      <CopyButton value={change.newPath} label={t('common.copyPath')} className={css.fileCopy} iconOnly />
    </li>
  )
}

function FileTree({ changes, onOpenFile, scope, review }: {
  readonly changes: readonly GitGraphFileChange[]
  readonly onOpenFile: (change: GitGraphFileChange) => void
  readonly scope?: FileMenuScope | undefined
  readonly review?: FileReviewState | undefined
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const nodes = useMemo(() => buildFileTree(changes), [changes])
  const pendingFolders = useMemo(() => {
    const folders = new Set<string>()
    if (review?.active !== true) return folders
    const visit = (node: FileTreeNode): boolean => {
      if (node.kind === 'file') return !review.checked.has(fileChangeReviewKey(node.change))
      // Visit every child so nested folders retain their own pending state.
      const pending = node.children.map(visit).some(Boolean)
      if (pending) folders.add(node.fullPath)
      return pending
    }
    nodes.forEach(visit)
    return folders
  }, [nodes, review?.active, review?.checked])
  const toggle = (fullPath: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(fullPath)) next.delete(fullPath)
      else next.add(fullPath)
      return next
    })
  }
  const renderNode = (node: FileTreeNode): ReactNode => {
    if (node.kind === 'folder') {
      const isCollapsed = collapsed.has(node.fullPath)
      return (
        <li key={node.fullPath} className={css.treeFolder}>
          <button type="button" className={css.treeFolderToggle} onClick={() => toggle(node.fullPath)} aria-expanded={!isCollapsed} title={node.fullPath}
            data-file-review={pendingFolders.has(node.fullPath) ? 'pending' : undefined}>
            <FolderGlyph open={!isCollapsed} />
            <span className={css.treeFolderName}>{node.name}</span>
          </button>
          {!isCollapsed && <ul className={css.treeChildren}>{node.children.map(renderNode)}</ul>}
        </li>
      )
    }
    return <FileLeaf key={node.change.newPath} change={node.change} name={node.name} onOpenFile={onOpenFile} scope={scope} review={review} />
  }
  return <ul className={css.tree} role="tree">{nodes.map(renderNode)}</ul>
}

type FileListKind = 'list' | 'tree'

/** Flat path list rendering, kept as an alternative to the tree view. */
function FlatFileList({ changes, onOpenFile, scope, review, expanded }: {
  readonly changes: readonly GitGraphFileChange[]
  readonly onOpenFile: (change: GitGraphFileChange) => void
  readonly scope?: FileMenuScope | undefined
  readonly review?: FileReviewState | undefined
  readonly expanded?: { readonly change: GitGraphFileChange; readonly content: ReactNode } | undefined
}) {
  return (
    <ul className={css.fileList}>
      {changes.map((change, index) => (
        <Fragment key={`${change.type}-${change.oldPath}-${change.newPath}-${index}`}>
          <FileLeaf change={change} name={change.newPath} onOpenFile={onOpenFile} scope={scope} review={review} />
          {expanded?.change === change && <li>{expanded.content}</li>}
        </Fragment>
      ))}
    </ul>
  )
}

function ViewToggle({ view, onChange }: {
  readonly view: FileListKind
  readonly onChange: (view: FileListKind) => void
}) {
  const t = useText()
  return (
    <span className={css.viewToggle} role="group" aria-label={t('file.viewMode')}>
      <button type="button" aria-pressed={view === 'list'} className={view === 'list' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => onChange('list')}>{t('file.list')}</button>
      <button type="button" aria-pressed={view === 'tree'} className={view === 'tree' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => onChange('tree')}>{t('file.tree')}</button>
    </span>
  )
}

/** Renders the changed-file area in either the flat list or the folder tree. */
function FileChangesView({ changes, view, onOpenFile, scope, review }: {
  readonly changes: readonly GitGraphFileChange[]
  readonly view: FileListKind
  readonly onOpenFile: (change: GitGraphFileChange) => void
  readonly scope?: FileMenuScope | undefined
  readonly review?: FileReviewState | undefined
}) {
  return view === 'tree'
    ? <FileTree changes={changes} onOpenFile={onOpenFile} scope={scope} review={review} />
    : <FlatFileList changes={changes} onOpenFile={onOpenFile} scope={scope} review={review} />
}

function FileReviewControls({ review }: { readonly review: FileReviewState }) {
  const t = useText()
  const label = t(review.active ? 'review.end' : 'review.start')
  return (
    <span className={css.fileReviewControls} data-file-review-controls>
      {review.active && <span className={css.fileReviewCount} role="status" data-file-review-count>
        {t('review.count', { count: review.count, total: review.total })}
      </span>}
      <button type="button" className={css.iconButton} data-file-review-toggle
        data-file-review-action={review.active ? 'end' : 'start'}
        aria-label={label} title={label} onClick={review.active ? review.end : review.start}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <path d="M7 4h7M7 8h7M7 12h7M2 4l1 1 2-2M2 8l1 1 2-2M2 12l1 1 2-2" />
        </svg>
      </button>
      {review.storageUnavailable && <span className={css.fileReviewHint} role="status">
        {t('review.storageUnavailable')}
      </span>}
    </span>
  )
}

function CommitDetails({ commit, repository, readCommit, compareActive, onCompare, onOpenFile, onParentJump, onChildJump, children, parentState, childState, currentBranch, remotes, display, avatar, readRevision }: {
  readonly commit: GitGraphCommit | undefined
  readonly repository: string
  readonly readCommit: GitGraphReaders['readCommit']
  readonly compareActive: boolean
  readonly onCompare: () => void
  readonly onOpenFile: (hash: string, change: GitGraphFileChange) => void
  readonly onParentJump: (hash: string) => void
  readonly onChildJump: (hash: string) => void
  readonly children: readonly string[]
  readonly parentState: (hash: string) => 'visible' | 'hidden' | 'unloaded'
  readonly childState: (hash: string) => 'visible' | 'hidden' | 'unloaded'
  readonly currentBranch: string | null
  readonly remotes: readonly string[]
  readonly display: GitGraphDisplaySettings
  readonly avatar: GitGraphAvatar | undefined
  readonly readRevision: number
}) {
  const t = useText()
  const [revision, setRevision] = useState(0)
  const [details, setDetails] = useState<GitGraphCommitDetails>()
  const [detailsError, setDetailsError] = useState<string>()
  const [view, setView] = useState<FileListKind>('tree')
  const review = useFileReview(repository, 'commit', commit?.parents[0] ?? '', commit?.hash ?? '',
    details?.fileChanges ?? [])

  useEffect(() => {
    setDetails(undefined)
    setDetailsError(undefined)
    if (commit === undefined) return
    let cancelled = false
    const controller = new AbortController()
    void readCommit({ hash: commit.hash }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setDetails(result.value)
      else setDetailsError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setDetailsError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [commit?.hash, readCommit, revision, readRevision])

  if (commit === undefined) return <div className={css.emptyDetails}>{t('details.select')}</div>

  const signatureText = details?.signature
    ? `${t(`signature.${details.signature.status}`)}${details.signature.signer ? ` · ${details.signature.signer}` : ''}`
    : t('details.unsigned')

  return (
    <aside className={css.detailsPanel} aria-label={t('details.aria')}>
      <div className={css.detailsHeading}>
        <strong>{commit.subject ? <MessageText text={commit.subject} subject markdown={display.richText} /> : t('common.noSubject')}</strong>
        <span className={css.detailsActions}>
          <CopyButton value={commit.hash} label={t('common.copyHash')} />
          <button type="button" className={css.secondaryButton} onClick={onCompare}>
            {compareActive ? t('compare.close') : t('compare.open')}
          </button>
        </span>
      </div>
      <dl className={css.detailsList}>
        <dt>Hash</dt><dd className={css.mono}>{commit.hash}</dd>
        <dt>{t('details.author')}</dt><dd><Avatar email={commit.email} name={commit.author} avatar={avatar} /> {commit.author} &lt;{commit.email}&gt;</dd>
        <dt>{t('details.authorDate')}</dt><dd>{formatDate(commit.date)}</dd>
        <dt>{t('details.committerDate')}</dt><dd>{formatDate(commit.committerDate)}</dd>
        {details !== undefined && (
          <>
            <dt>{t('details.committer')}</dt><dd>{details.committer} &lt;{details.committerEmail}&gt;</dd>
            <dt>{t('details.signature')}</dt><dd title={signatureText} data-signature-status={details.signature?.status}>{signatureText}</dd>
            {details.signature !== null && <><dt>{t('details.key')}</dt><dd className={css.mono}>{details.signature.key === null ? t('common.unknown')
              : <CopyButton value={details.signature.key} label={t('details.copyKey')} className={css.linkButton}>{details.signature.key}</CopyButton>}</dd></>}
          </>
        )}
        <dt>{t('details.parents')}</dt>
        <dd className={css.parentList}>
          {commit.parents.length === 0 ? t('details.root') : commit.parents.map(parent => {
            const state = parentState(parent)
            return (
              <span key={parent} className={css.parentRow} data-parent-row={parent} data-parent-state={state}>
                {state === 'visible'
                  ? <button type="button" className={`${css.relatedHash} ${css.mono}`} data-parent-jump={parent}
                    aria-label={t('details.parentJump', { hash: parent })} title={t('details.parentJump', { hash: parent })} onClick={() => onParentJump(parent)}>{parent}</button>
                  : <code className={`${css.mono} ${css.relatedHash}`} title={parent}>{parent}</code>}
                <CopyButton value={parent} label={t('details.parentCopy')} iconOnly />
                {state !== 'visible' && <span className={css.parentState} role="status">{t(state === 'hidden' ? 'details.parentHidden' : 'details.parentUnloaded')}</span>}
              </span>
            )
          })}
        </dd>
        {children.length > 0 && <>
          <dt>{t('details.children')}</dt>
          <dd className={css.parentList} data-child-list>
            {children.map(child => {
              const state = childState(child)
              return <span key={child} className={css.parentRow} data-child-row={child} data-child-state={state}>
                {state === 'visible'
                  ? <button type="button" className={`${css.relatedHash} ${css.mono}`} data-child-jump={child}
                    aria-label={t('details.childJump', { hash: child })} title={t('details.childJump', { hash: child })} onClick={() => onChildJump(child)}>{child}</button>
                  : <code className={`${css.mono} ${css.relatedHash}`} title={child}>{child}</code>}
                <CopyButton value={child} label={t('common.copyHash')} iconOnly />
                {state !== 'visible' && <span className={css.parentState} role="status">{t(state === 'hidden' ? 'details.childHidden' : 'details.childUnloaded')}</span>}
              </span>
            })}
          </dd>
        </>}
        <dt>{t('details.refs')}</dt><dd><RefBadges refs={commit.refs} commitHash={commit.hash} currentBranch={currentBranch} remotes={remotes} combine={display.combineReferences} /></dd>
      </dl>

      {details === undefined && detailsError === undefined && <div className={css.pending}>{t('details.loading')}</div>}
      {details === undefined && detailsError === undefined && (commit.body ?? '').length > 0 && (
        <div className={css.message} data-provisional-body>
          <RichMessage text={commit.body ?? ''} formatted={display.richText} />
        </div>
      )}
      {detailsError !== undefined && <div className={css.error} role="alert">{t('details.error', { message: detailsError })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}

      {details !== undefined && details.body.length > 0 && (
        <details className={css.message} open={details.body.length < 600 && details.body.split('\n').length <= 8}>
          <summary>{t('details.message')}</summary><RichMessage text={details.body} formatted={display.richText} />
        </details>
      )}

      {details !== undefined && details.fileChanges.length > 0 && (
        <div className={css.fileChanges}>
          <div className={css.fileChangesHeaderRow}>
            <span className={css.fileChangesTitle}>{t('file.changedCount', { count: details.fileChanges.length })}</span>
            <FileReviewControls review={review} />
            <ViewToggle view={view} onChange={setView} />
          </div>
          <FileChangesView
            changes={details.fileChanges}
            view={view}
            onOpenFile={change => onOpenFile(commit.hash, change)}
            review={review}
            scope={{ origin: 'commit', hash: commit.hash, baseHash: commit.parents[0], historyHash: commit.hash, historySide: 'new', compareBaseHash: commit.hash }}
          />
        </div>
      )}
    </aside>
  )
}

function DiffStatusBadge({ status }: { readonly status: GitGraphFileDiff['status'] }) {
  return <FileChangeStatus type={status} />
}

/** Shared line-by-line diff table used by commit and working-tree file views. */
type DiffLayout = 'unified' | 'split'

function useDiffLayout(): { readonly layout: DiffLayout; readonly toggle: () => void } {
  const [layout, setLayout] = useState<DiffLayout>('unified')
  useEffect(() => {
    const narrow = () => {
      if (typeof window !== 'undefined' && window.innerWidth <= 900) setLayout('unified')
    }
    narrow()
    window.addEventListener('resize', narrow)
    return () => window.removeEventListener('resize', narrow)
  }, [])
  return { layout, toggle: () => setLayout(current => current === 'unified' ? 'split' : 'unified') }
}

function DiffLineRow({ line, path, side = 'both' }: {
  readonly line: GitGraphFileDiff['hunks'][number]['lines'][number]
  readonly path?: string | undefined
  readonly side?: 'both' | 'old' | 'new'
}) {
  return (
    <div className={`${css.diffLine} ${line.type === 'added' ? css.diffAdded : line.type === 'removed' ? css.diffRemoved : css.diffContext}`} data-diff-type={line.type}>
      {side !== 'new' && <span className={css.diffLineNo}>{line.oldLine ?? ''}</span>}
      {side !== 'old' && <span className={css.diffLineNo}>{line.newLine ?? ''}</span>}
      <span className={css.diffMarker}>{line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' '}</span>
      <span className={css.diffContent}>{highlightedLine(path ?? '', line.content)}</span>
    </div>
  )
}

function DiffBody({ diff, path, layout }: { readonly diff: GitGraphFileDiff; readonly path?: string; readonly layout: DiffLayout }) {
  const t = useText()
  const language = syntaxLanguage(path ?? diff.path)
  if (layout === 'split') {
    return (
      <div className={css.diffViewer} data-diff-viewer data-diff-layout="split" data-syntax-language={language}>
        <div className={css.diffSplit}>
          {(['old', 'new'] as const).map(side => <div key={side} className={css.diffPane} data-diff-side={side}>
            <div className={css.diffHeader} aria-hidden="true">
              <span className={css.diffLineNo}>{side === 'old' ? t('diff.old') : t('diff.new')}</span>
              {side === 'old' ? <span className={css.diffLineNo} /> : <span className={css.diffLineNo} />}
              <span className={css.diffMarker} />
              <span>{t('diff.content')}</span>
            </div>
            {diff.hunks.map((hunk, hunkIndex) => <Fragment key={hunkIndex}>
              <div className={css.hunkHeader}>{hunk.header}</div>
              {hunk.lines.filter(line => side === 'old' ? line.type !== 'added' : line.type !== 'removed')
                .map((line, index) => <DiffLineRow key={index} line={line} path={path} side={side === 'old' ? 'old' : 'new'} />)}
            </Fragment>)}
          </div>)}
        </div>
      </div>
    )
  }
  return (
    <div className={css.diffViewer} data-diff-viewer data-diff-layout="unified" data-syntax-language={language}>
      <div className={css.diffHeader} aria-hidden="true">
        <span className={css.diffLineNo}>{t('diff.old')}</span>
        <span className={css.diffLineNo}>{t('diff.new')}</span>
        <span className={css.diffMarker} />
        <span>{t('diff.content')}</span>
      </div>
      <div className={css.diffBody}>
        {diff.hunks.map((hunk, hunkIndex) => <Fragment key={hunkIndex}>
          <div className={css.hunkHeader}>{hunk.header}</div>
          {hunk.lines.map((line, index) => <DiffLineRow key={index} line={line} path={path} />)}
        </Fragment>)}
      </div>
    </div>
  )
}

/** Read the whole Git blob on demand; switching versions discards late replies. */
export function FileSource({ hash, path, readFile }: {
  readonly hash: string
  readonly path: string
  readonly readFile: GitGraphReaders['readFile']
}) {
  const t = useText()
  const [content, setContent] = useState<GitGraphFileContent>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setContent(undefined)
    setError(undefined)
    void readFile({ hash, path }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setContent(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [hash, path, readFile, revision])

  // Two text nodes keep even a many-line, bounded blob from creating a DOM
  // element per line. Copy uses the untouched text, including its final newline.
  const lineNumbers = useMemo(() => {
    const text = content?.text
    if (text === undefined || text === null || text.length === 0) return ''
    const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    return Array.from({ length: count }, (_, index) => index + 1).join('\n')
  }, [content?.text])

  return <div data-source-file data-source-hash={hash} data-source-path={path}>
    <div className={css.fileViewerToolbar}>
      <span className={`${css.fileViewerMeta} ${css.mono}`}>{t('source.version', { hash: shortHash(hash), path })}</span>
      {content !== undefined && <span className={css.fileViewerMeta}>{t('source.size', { size: content.size.toLocaleString() })}</span>}
      {content?.kind === 'text' && content.text !== null && <CopyButton value={content.text} label={t('source.copy')} hint={t('source.copy')} />}
    </div>
    {error !== undefined && <div className={css.error} role="alert">{t('source.error', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
    {content === undefined && error === undefined && <div className={css.pending}>{t('source.loading')}</div>}
    {content?.truncated === true && <div className={css.pending}>{t('source.tooLarge', { size: content.size.toLocaleString() })}</div>}
    {content !== undefined && !content.truncated && (content.kind === 'binary' || content.text === null) && <div className={css.pending}>{t('source.binary')}</div>}
    {content?.kind === 'text' && !content.truncated && content.text !== null && (
      content.text.length === 0 ? <div className={css.pending}>{t('source.empty')}</div> :
        <div className={css.sourceViewer} data-source-viewer role="region" aria-label={t('source.aria')}>
          <pre className={css.sourceLineNumbers} aria-hidden="true">{lineNumbers}</pre>
          <pre className={css.sourceText} data-source-text tabIndex={0}>{content.text}</pre>
        </div>
    )}
  </div>
}

/** Read actual working-tree bytes; this is the no-host-opener fallback. */
function WorktreeSource({ path, readFile, onClose }: {
  readonly path: string
  readonly readFile: GitGraphReaders['readFile']
  readonly onClose: () => void
}) {
  const t = useText()
  const [content, setContent] = useState<GitGraphFileContent>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setContent(undefined)
    setError(undefined)
    void readFile({ hash: WORKTREE_HASH, path }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setContent(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [path, readFile, revision])

  const lineNumbers = useMemo(() => {
    const text = content?.text
    if (text === undefined || text === null || text.length === 0) return ''
    const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    return Array.from({ length: count }, (_, index) => index + 1).join('\n')
  }, [content?.text])
  const lineEnding = content?.text?.includes('\r\n') === true ? 'CRLF' : content?.text?.includes('\n') === true ? 'LF' : ''
  return <div data-current-file data-source-path={path}>
    <div className={css.fileViewerToolbar}>
      <span className={`${css.fileViewerMeta} ${css.mono}`}>{t('worktree.current')} · {path}</span>
      {lineEnding.length > 0 && <span className={css.fileViewerMeta} data-line-ending={lineEnding}>{lineEnding}</span>}
      {content !== undefined && <span className={css.fileViewerMeta}>{t('source.size', { size: content.size.toLocaleString() })}</span>}
      {content?.kind === 'text' && content.text !== null && <CopyButton value={content.text} label={t('source.copy')} hint={t('source.copy')} />}
      <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
    </div>
    {error !== undefined && <div className={css.error} role="alert">{t('worktree.currentError', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
    {content === undefined && error === undefined && <div className={css.pending}>{t('worktree.currentLoading')}</div>}
    {content?.truncated === true && <div className={css.pending}>{t('source.tooLarge', { size: content.size.toLocaleString() })}</div>}
    {content !== undefined && !content.truncated && (content.kind === 'binary' || content.text === null) && <div className={css.pending}>{t('source.binary')}</div>}
    {content?.kind === 'text' && !content.truncated && content.text !== null && (content.text.length === 0
      ? <div className={css.pending}>{t('source.empty')}</div>
      : <div className={css.sourceViewer} data-source-viewer role="region" aria-label={t('worktree.current')} data-line-ending={lineEnding}>
        <pre className={css.sourceLineNumbers} aria-hidden="true">{lineNumbers}</pre>
        <pre className={css.sourceText} data-source-text tabIndex={0}>{content.text}</pre>
      </div>)}
  </div>
}

/** One historical viewer shared by a commit's changes and any selected pair. */
function FileViewer({ hash, baseHash, change, readFileDiff, readFile, onClose }: {
  readonly hash: string
  readonly baseHash: string | undefined
  readonly change: GitGraphFileChange
  readonly readFileDiff: GitGraphReaders['readFileDiff']
  readonly readFile: GitGraphReaders['readFile']
  readonly onClose: () => void
}) {
  const t = useText()
  const [diff, setDiff] = useState<GitGraphFileDiff>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)
  const [mode, setMode] = useState<'diff' | 'source'>('diff')
  const [side, setSide] = useState<'base' | 'target'>('target')
  const diffLayout = useDiffLayout()
  const path = change.newPath

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setDiff(undefined)
    setError(undefined)
    void readFileDiff({ hash, path, ...(baseHash === undefined ? {} : { baseHash }) }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setDiff(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [hash, baseHash, path, readFileDiff, revision])

  const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0)
  const binaryLike = diff?.binary === true
  const baseExists = baseHash !== undefined && change.type !== 'A'
  const targetExists = change.type !== 'D'
  // A deletion has no target blob. Its complete source belongs to the base;
  // renamed files read the matching old/new path for each selected version.
  const sourceSide = targetExists ? side : 'base'
  const sourceHash = sourceSide === 'base' ? baseHash : hash
  const sourcePath = sourceSide === 'base' ? change.oldPath : change.newPath

  return (
    <div className={css.fileViewer} data-file-viewer>
      <div className={css.fileViewerHeader}>
        <span className={css.fileViewerTitle}>
          <DiffStatusBadge status={change.type} />
          <span className={css.mono} title={change.type === 'R' ? `${change.oldPath} → ${path}` : path}>{change.type === 'R' ? `${change.oldPath} → ${path}` : path}</span>
        </span>
        <span className={css.fileViewerMeta}>
          {mode === 'diff' && diff !== undefined && !diff.binary && `+${diff.additions} −${diff.deletions}`}
        </span>
        <CopyButton value={mode === 'source' ? sourcePath : path} label={t('common.copyPath')} />
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      <div className={css.fileViewerToolbar}>
        <span className={css.viewToggle} role="group" aria-label={t('file.contentMode')}>
          <button type="button" aria-pressed={mode === 'diff'} className={mode === 'diff' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => setMode('diff')}>{t('file.diffMode')}</button>
          <button type="button" aria-pressed={mode === 'source'} className={mode === 'source' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => setMode('source')}>{t('source.mode')}</button>
        </span>
        {mode === 'source' && <span className={css.viewToggle} role="group" aria-label={t('source.side')}>
          <button type="button" aria-pressed={sourceSide === 'base'} disabled={!baseExists} title={!baseExists ? t('source.absent') : baseHash} className={sourceSide === 'base' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => setSide('base')}>{t('source.old')}</button>
          <button type="button" aria-pressed={sourceSide === 'target'} disabled={!targetExists} title={!targetExists ? t('source.absent') : hash} className={sourceSide === 'target' ? `${css.viewToggleBtn} ${css.viewToggleActive}` : css.viewToggleBtn} onClick={() => setSide('target')}>{t('source.new')}</button>
        </span>}
        {mode === 'diff' && <button type="button" className={css.secondaryButton} data-diff-layout-toggle
          aria-pressed={diffLayout.layout === 'split'} aria-label={t('diff.layout')} title={t('diff.layout')}
          onClick={diffLayout.toggle}>{diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split')}</button>}
      </div>
      {mode === 'source' && (sourceHash === undefined ? <div className={css.pending}>{t('source.absent')}</div> :
        <FileSource key={`${sourceHash}:${sourcePath}`} hash={sourceHash} path={sourcePath} readFile={readFile} />)}
      {mode === 'diff' && error !== undefined && <div className={css.error} role="alert">{t('diff.error', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {mode === 'diff' && diff === undefined && error === undefined && <div className={css.pending}>{t('diff.loading')}</div>}
      {mode === 'diff' && diff !== undefined && !hasChange && binaryLike && (
        <div className={css.pending}>{t('diff.binary')}</div>
      )}
      {mode === 'diff' && diff !== undefined && !hasChange && !binaryLike && (
        <div className={css.pending}>{t('diff.noChanges')}</div>
      )}
      {mode === 'diff' && diff !== undefined && hasChange && <DiffBody diff={diff} path={path} layout={diffLayout.layout} />}
    </div>
  )
}

function WorkingTreeChangesPanel({ changes, error, commits, headHash, onCompareBase, onClose, onOpenFile, onRetry }: {
  readonly changes: GitGraphWorkingTreeChanges | undefined
  readonly error: string | undefined
  readonly commits: readonly GitGraphCommit[]
  readonly headHash: string | null | undefined
  readonly onCompareBase: (hash: string) => void
  readonly onClose: () => void
  readonly onOpenFile: (path: string) => void
  readonly onRetry: () => void
}) {
  const t = useText()
  const [view, setView] = useState<FileListKind>('tree')
  const [baseline, setBaseline] = useState('')
  return (
    <div className={css.workingTreePanel} data-working-tree-panel>
      <div className={css.workingTreeHeader}>
        <span className={css.fileViewerTitle}>{t('worktree.title')}{changes !== undefined ? ` (${changes.changes.length})` : ''}</span>
        <ViewToggle view={view} onChange={setView} />
        <select className={css.select} value={baseline} aria-label={t('worktree.baseline')} data-worktree-baseline-select
          onChange={event => setBaseline(event.target.value)}>
          <option value="">{t('worktree.chooseBaseline')}</option>
          {commits.map(commit => <option key={commit.hash} value={commit.hash}>{shortHash(commit.hash)} · {commit.subject}</option>)}
        </select>
        <button type="button" className={css.secondaryButton} disabled={baseline.length === 0} data-worktree-baseline-compare
          onClick={() => { if (baseline.length > 0) onCompareBase(baseline) }}>{t('worktree.compareBaseline')}</button>
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      {error !== undefined && <div className={css.error} role="alert">{t('worktree.error', { message: error })}<button type="button" className={css.secondaryButton} onClick={onRetry}>{t('common.retry')}</button></div>}
      {changes === undefined && error === undefined && <div className={css.pending}>{t('worktree.loading')}</div>}
      {changes !== undefined && changes.changes.length === 0 && <div className={css.pending}>{t('worktree.empty')}</div>}
      {changes !== undefined && changes.changes.length > 0 && (
        <FileChangesView
          changes={changes.changes}
          view={view}
          onOpenFile={change => onOpenFile(change.newPath)}
          scope={{ origin: 'worktree', ...(headHash == null ? {} : { hash: headHash, historyHash: headHash, historySide: 'old', compareBaseHash: headHash }) }}
        />
      )}
    </div>
  )
}

function WorkingTreeFileViewer({ path, readWorkingTreeFile, onClose }: {
  readonly path: string
  readonly readWorkingTreeFile: GitGraphReaders['readWorkingTreeFile']
  readonly onClose: () => void
}) {
  const t = useText()
  const [diff, setDiff] = useState<GitGraphFileDiff>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)
  const diffLayout = useDiffLayout()

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setDiff(undefined)
    setError(undefined)
    void readWorkingTreeFile({ path }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setDiff(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [path, readWorkingTreeFile, revision])

  const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0)
  const binaryLike = diff?.binary === true

  return (
    <div className={css.fileViewer} data-working-tree-file-viewer>
      <div className={css.fileViewerHeader}>
        <span className={css.fileViewerTitle}>
          {diff !== undefined && <DiffStatusBadge status={diff.status} />}
          <span className={css.mono} title={path}>{diff?.status === 'R' ? `${diff.oldPath} → ${path}` : path}</span>
        </span>
        <span className={css.fileViewerMeta}>
          {diff !== undefined && !diff.binary && `${t('worktree.label')} · +${diff.additions} −${diff.deletions}`}
        </span>
        <CopyButton value={path} label={t('common.copyPath')} />
        {diff !== undefined && !diff.binary && hasChange && <button type="button" className={css.secondaryButton} data-diff-layout-toggle
          aria-pressed={diffLayout.layout === 'split'} aria-label={t('diff.layout')} title={t('diff.layout')}
          onClick={diffLayout.toggle}>{diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split')}</button>}
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      {error !== undefined && <div className={css.error} role="alert">{t('worktree.diffError', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {diff === undefined && error === undefined && <div className={css.pending}>{t('worktree.diffLoading')}</div>}
      {diff !== undefined && !hasChange && binaryLike && (
        <div className={css.pending}>{t('diff.binary')}</div>
      )}
      {diff !== undefined && !hasChange && !binaryLike && (
        <div className={css.pending}>{t('worktree.noChanges')}</div>
      )}
      {diff !== undefined && hasChange && <DiffBody diff={diff} path={path} layout={diffLayout.layout} />}
    </div>
  )
}

/** Diffs one file between an explicitly selected historical commit and disk. */
function WorktreeCompareFileViewer({ baseHash, change, readWorkingTreeFile, onClose }: {
  readonly baseHash: string
  readonly change: GitGraphFileChange
  readonly readWorkingTreeFile: GitGraphReaders['readWorkingTreeFile']
  readonly onClose: () => void
}) {
  const t = useText()
  const [diff, setDiff] = useState<GitGraphFileDiff>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)
  const diffLayout = useDiffLayout()
  const path = change.newPath

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setDiff(undefined)
    setError(undefined)
    void readWorkingTreeFile({ path, baseHash, oldPath: change.oldPath }, controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setDiff(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [baseHash, change.oldPath, path, readWorkingTreeFile, revision])

  const hasChange = diff !== undefined && (diff.additions > 0 || diff.deletions > 0)
  return (
    <div className={css.fileViewer} data-worktree-file-viewer>
      <div className={css.fileViewerHeader}>
        <span className={css.fileViewerTitle}>
          {diff !== undefined && <DiffStatusBadge status={diff.status} />}
          <span className={css.mono} title={path}>{diff?.status === 'R' ? `${diff.oldPath} → ${path}` : path}</span>
        </span>
        <span className={css.fileViewerMeta}>{t('worktree.compareBase')} · {shortHash(baseHash)}</span>
        <CopyButton value={path} label={t('common.copyPath')} />
        {diff !== undefined && !diff.binary && hasChange && <button type="button" className={css.secondaryButton} data-diff-layout-toggle
          aria-pressed={diffLayout.layout === 'split'} aria-label={t('diff.layout')} title={t('diff.layout')}
          onClick={diffLayout.toggle}>{diffLayout.layout === 'split' ? t('diff.unified') : t('diff.split')}</button>}
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      {error !== undefined && <div className={css.error} role="alert">{t('worktree.diffError', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {diff === undefined && error === undefined && <div className={css.pending}>{t('worktree.diffLoading')}</div>}
      {diff !== undefined && !hasChange && diff.binary && <div className={css.pending}>{t('diff.binary')}</div>}
      {diff !== undefined && !hasChange && !diff.binary && <div className={css.pending}>{t('worktree.noChanges')}</div>}
      {diff !== undefined && hasChange && <DiffBody diff={diff} path={path} layout={diffLayout.layout} />}
    </div>
  )
}

/** Compare one historical commit against the actual on-disk working tree. */
function WorktreeComparisonPanel({ baseHash, compare, readWorkingTreeFile, onClose, readRevision }: {
  readonly baseHash: string
  readonly compare: GitGraphReaders['compare']
  readonly readWorkingTreeFile: GitGraphReaders['readWorkingTreeFile']
  readonly onClose: () => void
  readonly readRevision: number
}) {
  const t = useText()
  const [result, setResult] = useState<GitGraphCompareResult>()
  const [error, setError] = useState<string>()
  const [file, setFile] = useState<GitGraphFileChange>()
  const [view, setView] = useState<FileListKind>('list')
  const [revision, setRevision] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  // Reader identities may be re-created by the slot owner; keep the effect tied
  // to the exact repository/base generation so a stable response cannot be
  // aborted by an unrelated parent render.
  const readCompare = useRef(compare)
  readCompare.current = compare

  useEffect(() => {
    root.current?.scrollIntoView({ block: 'nearest' })
  }, [baseHash])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setResult(undefined)
    setError(undefined)
    void readCompare.current({ baseHash, targetHash: WORKTREE_HASH }, controller.signal).then(response => {
      if (cancelled) return
      if (response.ok) setResult(response.value)
      else setError(response.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [baseHash, readRevision, revision])

  return (
    <div className={css.comparePanel} data-worktree-compare ref={root}>
      <div className={css.compareRow}>
        <span className={css.fileViewerTitle}>{t('worktree.compareTitle')}</span>
        <span className={`${css.compareHint} ${css.mono}`} data-worktree-baseline>{t('worktree.compareBase')} {baseHash}</span>
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      {error !== undefined && <div className={css.error} role="alert">{t('worktree.compareError', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {result === undefined && error === undefined && <div className={css.pending}>{t('worktree.compareLoading')}</div>}
      {result !== undefined && (
        <div className={css.fileChanges}>
          <div className={css.fileChangesHeaderRow}>
            <span className={css.fileChangesTitle}>{t('worktree.compareFiles', { count: result.changes.length })}</span>
            <ViewToggle view={view} onChange={setView} />
          </div>
          <FileChangesView changes={result.changes} view={view} onOpenFile={setFile}
            scope={{ origin: 'worktree-compare', baseHash, historyHash: baseHash, historySide: 'old', compareBaseHash: baseHash }} />
          {file !== undefined && <WorktreeCompareFileViewer key={`${baseHash}:${file.newPath}:${readRevision}`}
            baseHash={baseHash} change={file} readWorkingTreeFile={readWorkingTreeFile} onClose={() => setFile(undefined)} />}
        </div>
      )}
    </div>
  )
}

type CompareRead =
  | { readonly baseHash: string; readonly targetHash: string; readonly kind: 'ok'; readonly result: GitGraphCompareResult }
  | { readonly baseHash: string; readonly targetHash: string; readonly kind: 'error'; readonly message: string }

function ComparePanel({ targetHash, repository, initialBaseHash, commits, compare, readFileDiff, readFile, onClose, readRevision }: {
  readonly targetHash: string
  readonly repository: string
  readonly initialBaseHash?: string | undefined
  readonly commits: readonly GitGraphCommit[]
  readonly compare: GitGraphReaders['compare']
  readonly readFileDiff: GitGraphReaders['readFileDiff']
  readonly readFile: GitGraphReaders['readFile']
  readonly onClose: () => void
  readonly readRevision: number
}) {
  const t = useText()
  const candidates = commits.filter(commit => commit.hash !== targetHash)
  const [preferredBase, setPreferredBase] = useState(() => initialBaseHash ?? candidates[0]?.hash)
  const baseHash = (candidates.some(commit => commit.hash === preferredBase) ? preferredBase : candidates[0]?.hash) ?? ''
  const [read, setRead] = useState<CompareRead>()
  const [file, setFile] = useState<GitGraphFileChange>()
  const [view, setView] = useState<FileListKind>('list')
  const [revision, setRevision] = useState(0)
  const readSequence = useRef(0)
  // A resolved old request may land after the selector changed. Reading the
  // state through the current base/target pair keeps that reply and its review
  // controls out of the new range; the sequence stops it replacing a newer one.
  const currentRead = read?.baseHash === baseHash && read.targetHash === targetHash ? read : undefined
  const result = currentRead?.kind === 'ok' ? currentRead.result : undefined
  const error = currentRead?.kind === 'error' ? currentRead.message : undefined
  const review = useFileReview(repository, 'comparison', baseHash, targetHash, result?.changes ?? [])

  useEffect(() => {
    const requestBase = baseHash
    const requestTarget = targetHash
    const sequence = ++readSequence.current
    setRead(undefined)
    setFile(undefined)
    if (requestBase.length === 0 || requestBase === requestTarget) return
    let cancelled = false
    const controller = new AbortController()
    const current = (): boolean => !cancelled && sequence === readSequence.current
    void compare({ baseHash: requestBase, targetHash: requestTarget }, controller.signal).then(res => {
      if (!current()) return
      if (res.ok) setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'ok', result: res.value })
      else setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'error', message: res.error.message })
    }).catch((cause: unknown) => {
      if (current()) {
        setRead({ baseHash: requestBase, targetHash: requestTarget, kind: 'error',
          message: cause instanceof Error ? cause.message : String(cause) })
      }
    })
    return () => { cancelled = true; controller.abort() }
  }, [baseHash, targetHash, compare, revision, readRevision])

  return (
    <div className={css.comparePanel} data-compare-panel>
      <div className={css.compareRow}>
        <span className={css.fileViewerTitle}>{t('compare.title')}</span>
        <select className={`${css.select} ${css.selectWide}`} value={baseHash} onChange={event => {
          // Remove old-range files and controls immediately, before the next request effect.
          setFile(undefined)
          setRead(undefined)
          setPreferredBase(event.target.value)
        }} aria-label={t('compare.base')}>
          {baseHash.length === 0 && <option value="">{t('compare.selectDifferent')}</option>}
          {candidates.map(commit => (
            <option key={commit.hash} value={commit.hash}>
              {shortHash(commit.hash)} · {commit.subject || t('common.noSubject')}
            </option>
          ))}
        </select>
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
      {baseHash.length > 0 && baseHash !== targetHash && <div className={`${css.compareHint} ${css.mono}`} data-compare-range>{t('compare.range', { base: shortHash(baseHash), target: shortHash(targetHash) })}</div>}
      {baseHash.length > 0 && baseHash !== targetHash && result === undefined && error === undefined && <div className={css.pending}>{t('compare.loading')}</div>}
      {error !== undefined && <div className={css.error} role="alert">{t('compare.error', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {result !== undefined && (
        <div className={css.fileChanges}>
          <div className={css.fileChangesHeaderRow}>
            <span className={css.fileChangesTitle}>{t('file.changedCount', { count: result.changes.length })}</span>
            {result.changes.length > 0 && <FileReviewControls review={review} />}
            <ViewToggle view={view} onChange={setView} />
          </div>
          {result.changes.length === 0 && <div className={css.compareHint}>{t('compare.empty')}</div>}
          <FileChangesView changes={result.changes} view={view} onOpenFile={change => setFile(change)}
            review={review}
            scope={{ origin: 'compare', hash: targetHash, baseHash, historyHash: targetHash, historySide: 'new', compareBaseHash: baseHash }} />
          {file !== undefined && <FileViewer key={`${baseHash}:${targetHash}:${file.newPath}`} hash={targetHash} baseHash={baseHash}
            change={file} readFileDiff={readFileDiff} readFile={readFile} onClose={() => setFile(undefined)} />}
        </div>
      )}
    </div>
  )
}

function Avatar({ email, name, avatar }: { readonly email: string; readonly name: string; readonly avatar: GitGraphAvatar | undefined }) {
  const t = useText()
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [avatar?.image])
  // The deterministic initials remain visible while loading and after failure.
  const palette = ['#0085d9', '#d9008f', '#00a86b', '#d98500', '#7b4bc4', '#d9a800', '#008a7a']
  let seed = 0
  for (const char of email) seed = (seed * 31 + char.charCodeAt(0)) >>> 0
  const colour = palette[seed % palette.length]
  const initial = (name.trim().charAt(0) || '?').toLocaleUpperCase()
  const image = !failed && avatar?.image ? avatar.image : undefined
  // "Not loaded yet" and "this email has no public avatar" look the same on
  // screen, so only the second one explains itself on hover.
  const missing = image === undefined && avatar !== undefined && avatar.image === null && !avatar.unavailable
  const provider = avatar?.provider === 'github' ? 'GitHub' : avatar?.provider === 'host' ? t('avatar.providerHost') : 'Gravatar'
  const title = image !== undefined
    ? t('avatar.source', { provider })
    : missing ? t('avatar.missing', { email, name }) : name
  return <span className={css.avatar} style={{ background: colour }} aria-hidden="true" title={title}
    data-avatar-provider={image === undefined ? 'initials' : avatar?.provider}>
    {image === undefined ? initial : <img src={image} alt="" loading="lazy" onError={() => setFailed(true)} />}
  </span>
}

export function MetadataStrip({ readMetadata, readRevision, onOpenTag, onOpenStash, showTags = true, showStashes = true }: {
  readonly readMetadata: GitGraphReaders['metadata']
  readonly readRevision: number
  readonly onOpenTag?: (name: string) => void
  readonly onOpenStash?: (stash: GitGraphStash) => void
  readonly showTags?: boolean
  readonly showStashes?: boolean
}) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const [metadata, setMetadata] = useState<GitGraphMetadata>()
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setMetadata(undefined)
    setError(undefined)
    void readMetadata(controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (result.ok) setMetadata(result.value)
      else setError(result.error.message)
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => controller.abort()
  }, [open, readMetadata, readRevision, revision])

  return (
    <details className={css.metadataStrip} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{t('metadata.tags')}{metadata === undefined ? '' : ` (${metadata.tags.length})`} · {t('metadata.stashes')}{metadata === undefined ? '' : ` (${metadata.stashes.length})`}</summary>
      {error !== undefined && <div role="status">{t('metadata.error', { message: error })}<button type="button" className={css.linkButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button></div>}
      {metadata === undefined && error === undefined && <div>{t('metadata.loading')}</div>}
      {metadata !== undefined && metadata.tags.length === 0 && metadata.stashes.length === 0 && <div>{t('metadata.empty')}</div>}
      {metadata !== undefined && <>
        {showTags && metadata.tags.length > 0 && (
          <div className={css.metadataGroup}>
            <span className={css.metadataLabel}>{t('metadata.tags')}</span>
            {metadata.tags.map(tag => (
              <span key={tag.name} className={css.metaTag} title={tag.annotated ? `${tag.detail?.objectHash ?? ''} · ${tag.detail?.tagger ?? ''}` : t('metadata.lightweight')}>
                <CopyButton value={tag.name} label={t('refs.copy', { name: tag.name })} className={css.metaCopy}
                  tagRef={tag.name} copy={onOpenTag === undefined}
                  {...(onOpenTag === undefined ? {} : { onClick: () => { onOpenTag(tag.name) } })}>{tag.name}{tag.annotated ? ' ⚑' : ''}</CopyButton>
              </span>
            ))}
          </div>
        )}
        {showStashes && metadata.stashes.length > 0 && (
          <div className={css.metadataGroup}>
            <span className={css.metadataLabel}>{t('metadata.stashes')}</span>
            {metadata.stashes.map(stash => (
              <span key={stash.selector} className={css.metaStash} title={`${stash.message} · ${stash.author}`}>
                <CopyButton value={stash.selector} label={onOpenStash === undefined ? t('refs.copy', { name: stash.selector })
                  : t('stash.open', { selector: stash.selector.replace(/^refs\//u, '') })} className={css.metaCopy}
                  stashRef={stash.hash} copy={onOpenStash === undefined}
                  {...(onOpenStash === undefined ? {} : { onClick: () => { onOpenStash(stash) } })}>{stash.selector.replace(/^refs\//u, '')}</CopyButton>
              </span>
            ))}
          </div>
        )}
      </>}
    </details>
  )
}

/** Shared precise tag detail for graph labels and the bottom metadata list. */
function TagDetailsPanel({ tag, markdown, onClose, onLocate }: {
  readonly markdown: boolean
  readonly tag: GitGraphTag
  readonly onClose: () => void
  readonly onLocate: (hash: string) => void
}) {
  const t = useText()
  const detail = tag.detail
  const targetHash = detail?.targetHash ?? tag.targetHash
  const signature = detail?.signature
  const signatureText = signature === null || signature === undefined
    ? t('details.unsigned')
    : signature.status === 'E'
      ? t('tag.signaturePending')
      : `${t(`signature.${signature.status}`)}${signature.signer === null || signature.signer === undefined ? '' : ` · ${signature.signer}`}`
  return (
    <section className={css.tagDetails} data-tag-details aria-label={t('tag.detailsAria', { name: tag.name })}>
      <div className={css.detailsHeading}>
        <strong>{tag.name}</strong>
        <span className={css.detailsActions}>
          <CopyButton value={tag.name} label={t('refs.copy', { name: tag.name })} />
          {targetHash !== undefined && <CopyButton value={targetHash} label={t('tag.copyTarget')} />}
          <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
        </span>
      </div>
      <dl className={css.detailsList}>
        <dt>{t('metadata.tags')}</dt><dd>{tag.annotated ? t('tag.annotated') : t('tag.lightweight')}</dd>
        {tag.annotated && detail !== null && <>
          <dt>{t('tag.object')}</dt><dd className={css.mono} data-tag-object>{detail.objectHash}</dd>
          <dt>{t('tag.tagger')}</dt><dd>{detail.tagger} &lt;{detail.taggerEmail}&gt;</dd>
          <dt>{t('tag.date')}</dt><dd>{formatDate(detail.taggerDate)}</dd>
        </>}
        <dt>{t('tag.target')}</dt>
        <dd className={css.mono} data-tag-target>
          {targetHash ?? <span role="status">{t('tag.unreachable')}</span>}
          {targetHash !== undefined && <button type="button" className={css.linkButton} onClick={() => onLocate(targetHash)}>{t('tag.locate')}</button>}
        </dd>
        <dt>{t('tag.signature')}</dt><dd data-tag-signature={signature?.status ?? 'none'}>{signatureText}</dd>
      </dl>
      {tag.annotated && detail !== null && detail.message.length > 0 && (
        <div className={css.stashSection}>
          <div className={css.fileChangesTitle}>{t('tag.message')}</div>
          <RichMessage text={detail.message} formatted={false} markdown={markdown} />
        </div>
      )}
    </section>
  )
}

interface StashView {
  readonly stash: GitGraphStash
  readonly baseHash: string
  readonly indexHash: string | null
  readonly untrackedHash: string | null
  readonly worktreeChanges: readonly GitGraphFileChange[]
  readonly indexChanges: readonly GitGraphFileChange[]
  readonly untrackedChanges: readonly GitGraphFileChange[]
}

function StashDetailsPanel({ hash, metadata, readCommit, compare, readFileDiff, readFile, readRevision, onClose }: {
  readonly hash: string
  readonly metadata: GitGraphReaders['metadata']
  readonly readCommit: GitGraphReaders['readCommit']
  readonly compare: GitGraphReaders['compare']
  readonly readFileDiff: GitGraphReaders['readFileDiff']
  readonly readFile: GitGraphReaders['readFile']
  readonly readRevision: number
  readonly onClose: () => void
}) {
  const t = useText()
  const [details, setDetails] = useState<StashView>()
  const [error, setError] = useState<string>()
  const [file, setFile] = useState<{ readonly change: GitGraphFileChange; readonly hash: string; readonly baseHash?: string }>()
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    setDetails(undefined)
    setError(undefined)
    setFile(undefined)
    void (async () => {
      // Reflog selectors can be renumbered. Verify the selected full hash on every open.
      const entries = await metadata(controller.signal)
      if (cancelled) return
      if (!entries.ok) throw new Error(entries.error.message)
      const stash = entries.value.stashes.find(entry => entry.hash === hash)
      if (stash === undefined) throw new Error(t('stash.missing'))
      const stashCommit = await readCommit({ hash: stash.hash }, controller.signal)
      if (cancelled) return
      if (!stashCommit.ok) throw new Error(stashCommit.error.message)
      const baseHash = stashCommit.value.parents[0] ?? stash.baseHash
      const indexHash = stashCommit.value.parents[1] ?? null
      const untrackedHash = stashCommit.value.parents[2] ?? stash.untrackedFilesHash
      const [worktree, index, untracked] = await Promise.all([
        // A staged-only edit belongs under the index, so compare the saved worktree to that index.
        indexHash === null ? Promise.resolve(undefined) : compare({ baseHash: indexHash, targetHash: stash.hash }, controller.signal),
        indexHash === null ? Promise.resolve(undefined) : compare({ baseHash, targetHash: indexHash }, controller.signal),
        untrackedHash === null ? Promise.resolve(undefined) : readCommit({ hash: untrackedHash }, controller.signal),
      ])
      if (cancelled) return
      if (worktree !== undefined && !worktree.ok) throw new Error(worktree.error.message)
      if (index !== undefined && !index.ok) throw new Error(index.error.message)
      if (untracked !== undefined && !untracked.ok) throw new Error(untracked.error.message)
      setDetails({
        stash,
        baseHash,
        indexHash,
        untrackedHash,
        worktreeChanges: worktree !== undefined && worktree.ok ? worktree.value.changes : stashCommit.value.fileChanges,
        indexChanges: index !== undefined && index.ok ? index.value.changes : [],
        untrackedChanges: untracked !== undefined && untracked.ok ? untracked.value.fileChanges : [],
      })
    })().catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [compare, hash, metadata, readCommit, readRevision, revision, t])

  if (error !== undefined) return <div className={css.error} role="alert" data-stash-error>
    {t('details.error', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => setRevision(current => current + 1)}>{t('common.retry')}</button>
  </div>
  if (details === undefined) return <div className={css.pending} role="status" data-stash-loading>{t('details.loading')}</div>

  const { stash, baseHash, indexHash, untrackedHash, worktreeChanges, indexChanges, untrackedChanges } = details
  const selector = stash.selector.replace(/^refs\//u, '')
  const section = (title: string, changes: readonly GitGraphFileChange[], base: string | undefined, target: string) => changes.length > 0 && (
    <div className={css.stashSection}>
      <div className={css.fileChangesTitle}>{title}</div>
      <FlatFileList changes={changes} scope={{ origin: 'stash', stashHash: hash,
        ...(base === undefined ? {} : { baseHash: base, compareBaseHash: base }), historyHash: target, historySide: 'new' }}
        onOpenFile={change => setFile({ change, hash: target, ...(base === undefined ? {} : { baseHash: base }) })}
        expanded={file?.hash === target ? { change: file.change, content: <FileViewer key={`${target}:${file.change.newPath}`}
          hash={target} baseHash={file.baseHash} change={file.change} readFileDiff={readFileDiff} readFile={readFile}
          onClose={() => setFile(undefined)} /> } : undefined} />
    </div>
  )
  const hashFields = [
    [t('stash.hash'), hash, t('stash.copyHash')],
    [t('stash.base'), baseHash, t('common.copyHash')],
    [t('stash.index'), indexHash, t('common.copyHash')],
    [t('stash.untracked'), untrackedHash, t('common.copyHash')],
  ] as const

  return (
    <section className={css.detailsPanel} data-stash-details aria-label={t('stash.detailsAria', { selector })}>
      <div className={css.detailsHeading}>
        <strong>{selector}</strong>
        <span className={css.detailsActions}>
          <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
        </span>
      </div>
      {section(indexChanges.length + untrackedChanges.length === 0 ? t('file.changedCount', { count: worktreeChanges.length })
        : t('stash.worktreeChanges'), worktreeChanges, indexHash ?? baseHash, hash)}
      {indexHash !== null && section(t('stash.indexChanges'), indexChanges, baseHash, indexHash)}
      {untrackedHash !== null && section(t('stash.untrackedChanges'), untrackedChanges, undefined, untrackedHash)}
      {worktreeChanges.length + indexChanges.length + untrackedChanges.length === 0 && <div className={css.pending}>{t('stash.noFiles')}</div>}
      <details className={css.message}>
        <summary>{t('stash.more')}</summary>
        <dl className={css.detailsList}>
          <dt>{t('details.author')}</dt><dd>{stash.author} &lt;{stash.email}&gt; · {formatDate(stash.date)}</dd>
          <dt>{t('details.message')}</dt><dd>{stash.message}</dd>
          <dt>{t('stash.selector')}</dt><dd><CopyButton value={stash.selector} label={t('stash.copySelector')}>{selector}</CopyButton></dd>
          {hashFields.map(([label, value, copyLabel]) => value === null ? null : <Fragment key={label}>
            <dt>{label}</dt><dd className={css.parentRow}><code className={`${css.mono} ${css.relatedHash}`} title={value}>{value}</code><CopyButton value={value} label={copyLabel} iconOnly /></dd>
          </Fragment>)}
        </dl>
      </details>
    </section>
  )
}

/** Pointer capture keeps a drag local and cleans up when this header unmounts. */
function ColumnResizer({ column, width, onChange }: {
  readonly column: CommitColumn; readonly width: number; readonly onChange: (column: CommitColumn, width: number) => void
}) {
  const t = useText()
  const drag = useRef<{ x: number; width: number }>()
  const handleRef = useRef<HTMLSpanElement>(null)
  const [actualWidth, setActualWidth] = useState(width)
  useLayoutEffect(() => {
    const cell = handleRef.current?.parentElement
    if (cell === undefined || cell === null) return
    const measure = () => setActualWidth(Math.round(cell.getBoundingClientRect().width))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(cell)
    return () => observer.disconnect()
  }, [width])
  const label = t(column === 'hash' ? 'column.commit' : `column.${column}`)
  return <span ref={handleRef} className={css.columnResize} role="separator" tabIndex={0} aria-orientation="vertical"
    aria-label={t('column.resize', { column: label })} title={t('column.resize', { column: label })}
    aria-valuemin={COLUMN_LIMITS[column][0]} aria-valuemax={COLUMN_LIMITS[column][1]} aria-valuenow={actualWidth}
    onPointerDown={event => { event.preventDefault(); drag.current = { x: event.clientX, width: actualWidth }; event.currentTarget.setPointerCapture(event.pointerId) }}
    onPointerMove={event => { if (drag.current !== undefined) onChange(column, drag.current.width + event.clientX - drag.current.x) }}
    onPointerUp={event => { drag.current = undefined; event.currentTarget.releasePointerCapture(event.pointerId) }}
    onPointerCancel={() => { drag.current = undefined }} onLostPointerCapture={() => { drag.current = undefined }}
    onDoubleClick={() => onChange(column, DEFAULT_DISPLAY_SETTINGS.columnWidths[column])}
    onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); onChange(column, actualWidth + (event.key === 'ArrowRight' ? 10 : -10)) } }} />
}

/**
 * Settings are grouped by the question they answer, not by the order the fields
 * happen to exist: one section per decision keeps a flat run of fifteen
 * controls from reading as a wall.
 */
function SettingsSection({ title, className = '', children }: {
  readonly title: string
  readonly className?: string
  readonly children: ReactNode
}) {
  return (
    <div className={`${css.settingsSection} ${className}`.trim()} role="group" aria-label={title}>
      <span className={css.settingsSectionTitle}>{title}</span>
      {children}
    </div>
  )
}

/** One labelled select: the caption keeps a shared width, the control fills the rest. */
function SettingsSelect<T extends string>({ label, value, options, onChange }: {
  readonly label: string
  readonly value: T
  readonly options: ReadonlyArray<readonly [T, string]>
  readonly onChange: (value: T) => void
}) {
  return (
    <label className={css.settingsField}>
      <span className={css.settingsLabel}>{label}</span>
      <select className={`${css.select} ${css.settingsControl}`} value={value} onChange={event => onChange(event.target.value as T)}>
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
    </label>
  )
}

function SettingsToggle({ label, checked, onChange }: {
  readonly label: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => void
}) {
  return (
    <label className={css.settingsCheck}>
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

function SettingsPanel({ settings, onChange, diagnostics, hiddenHashes = [], onUnhide }: {
  readonly settings: GitGraphDisplaySettings
  readonly onChange: (next: GitGraphDisplaySettings) => void
  /** Which bundle is running and what geometry it measured; `undefined` hides it. */
  readonly diagnostics?: string
  readonly hiddenHashes?: readonly string[]
  readonly onUnhide?: (hash?: string) => void
}) {
  const t = useText()
  return (
    <div className={css.settingsPanel} data-settings-panel>
      <SettingsSection title={t('settings.groupRefs')}>
        <SettingsSelect label={t('settings.referenceAlignment')} value={settings.referenceAlignment}
          options={[['normal', t('settings.refsNormal')], ['tags-right', t('settings.refsTagsRight')], ['graph', t('settings.refsGraph')]] as const}
          onChange={referenceAlignment => onChange({ ...settings, referenceAlignment })} />
        <SettingsToggle label={t('settings.combineReferences')} checked={settings.combineReferences}
          onChange={combineReferences => onChange({ ...settings, combineReferences })} />
      </SettingsSection>
      <SettingsSection title={t('history.group')}>
        <label className={css.settingsField}>
          <span className={css.settingsLabel}>{t('history.initial')}</span>
          <input className={`${css.search} ${css.settingsControl}`} type="number" min={1} max={MAX_COMMITS}
            value={settings.historyInitial} data-history-initial aria-label={t('history.initial')}
            onChange={event => {
              const value = Number.parseInt(event.target.value, 10)
              if (Number.isSafeInteger(value) && value >= 1 && value <= MAX_COMMITS) {
                onChange({ ...settings, historyInitial: value })
              }
            }} />
        </label>
        <label className={css.settingsField}>
          <span className={css.settingsLabel}>{t('history.increment')}</span>
          <input className={`${css.search} ${css.settingsControl}`} type="number" min={1} max={500}
            value={settings.historyIncrement} data-history-increment aria-label={t('history.increment')}
            onChange={event => {
              const value = Number.parseInt(event.target.value, 10)
              if (Number.isSafeInteger(value) && value >= 1 && value <= 500) {
                onChange({ ...settings, historyIncrement: value })
              }
            }} />
        </label>
        <div className={css.settingsToggles}>
          <label className={css.settingsCheck}>
            <input type="checkbox" checked={settings.historyAuto} data-history-auto
              onChange={event => onChange({ ...settings, historyAuto: event.target.checked })} />
            <span>{t('history.auto')}</span>
          </label>
          <label className={css.settingsCheck}>
            <input type="checkbox" checked={settings.historyReflog} data-history-reflog
              onChange={event => onChange({ ...settings, historyReflog: event.target.checked })} />
            <span>{t('history.reflog')}</span>
          </label>
          <label className={css.settingsCheck}>
            <input type="checkbox" checked={settings.showTags} data-history-show-tags
              onChange={event => onChange({ ...settings, showTags: event.target.checked })} />
            <span>{t('history.showTags')}</span>
          </label>
          <label className={css.settingsCheck}>
            <input type="checkbox" checked={settings.showBranches} data-history-show-branches
              onChange={event => onChange({ ...settings, showBranches: event.target.checked })} />
            <span>{t('history.showBranches')}</span>
          </label>
          <label className={css.settingsCheck}>
            <input type="checkbox" checked={settings.showStashes} data-history-show-stashes
              onChange={event => onChange({ ...settings, showStashes: event.target.checked })} />
            <span>{t('history.showStashes')}</span>
          </label>
        </div>
      </SettingsSection>
      <SettingsSection title={t('settings.groupVisibility')}>
        <div className={css.settingsToggles}>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.dimMerges}
            onChange={event => onChange({ ...settings, dimMerges: event.target.checked })} /><span>{t('settings.dimMerges')}</span></label>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.dimNonHeadAncestors}
            onChange={event => onChange({ ...settings, dimNonHeadAncestors: event.target.checked })} /><span>{t('settings.dimNonHead')}</span></label>
        </div>
        {hiddenHashes.length > 0 && <div className={css.settingsToggles} data-hidden-objects>
          <span className={css.settingsNote}>{t('settings.hiddenCount', { count: hiddenHashes.length })}</span>
          {hiddenHashes.map(hash => <button key={hash} type="button" className={css.secondaryButton} data-unhide-hash={hash}
            title={hash} onClick={() => onUnhide?.(hash)}>{t('settings.unhide', { hash: shortHash(hash) })}</button>)}
          <button type="button" className={css.secondaryButton} data-unhide-all onClick={() => onUnhide?.()}>{t('settings.unhideAll')}</button>
        </div>}
      </SettingsSection>
      <SettingsSection title={t('settings.groupMenu')}>
        <div className={css.settingsToggles}>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.menuCopyHash}
            onChange={event => onChange({ ...settings, menuCopyHash: event.target.checked })} /><span>{t('settings.menuCopyHash')}</span></label>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.menuCopySubject}
            onChange={event => onChange({ ...settings, menuCopySubject: event.target.checked })} /><span>{t('settings.menuCopySubject')}</span></label>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.menuCompare}
            onChange={event => onChange({ ...settings, menuCompare: event.target.checked })} /><span>{t('settings.menuCompare')}</span></label>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.menuCompareWorktree}
            onChange={event => onChange({ ...settings, menuCompareWorktree: event.target.checked })} /><span>{t('settings.menuCompareWorktree')}</span></label>
          <label className={css.settingsCheck}><input type="checkbox" checked={settings.menuHide} data-graph-menu-hide
            onChange={event => onChange({ ...settings, menuHide: event.target.checked })} /><span>{t('settings.menuHide')}</span></label>
        </div>
      </SettingsSection>
      <SettingsSection title={t('settings.groupDate')}>
        <SettingsSelect label={t('settings.dateSource')} value={settings.dateSource}
          options={[['author', t('details.authorDate')], ['committer', t('details.committerDate')]] as const}
          onChange={dateSource => onChange({ ...settings, dateSource })} />
        <SettingsSelect label={t('settings.dateFormat')} value={settings.dateFormat}
          options={[['short', t('settings.short')], ['full', t('settings.full')], ['local', t('settings.local')]] as const}
          onChange={dateFormat => onChange({ ...settings, dateFormat })} />
      </SettingsSection>
      <SettingsSection title={t('settings.groupAuthor')}>
        <SettingsToggle label={t('settings.showAvatars')} checked={settings.showAvatars}
          onChange={showAvatars => onChange({ ...settings, showAvatars })} />
        <SettingsSelect label={t('settings.avatarSource')} value={settings.avatarSource}
          options={[['auto', t('settings.avatarAuto')], ['gravatar', t('settings.avatarGravatar')]] as const}
          onChange={avatarSource => onChange({ ...settings, avatarSource })} />
      </SettingsSection>
      <SettingsSection title={t('settings.groupColumns')}>
        <div className={css.settingsToggles}>
          <SettingsToggle label={t('settings.showDate')} checked={settings.showDate}
            onChange={showDate => onChange({ ...settings, showDate })} />
          <SettingsToggle label={t('settings.showAuthor')} checked={settings.showAuthor}
            onChange={showAuthor => onChange({ ...settings, showAuthor })} />
          <SettingsToggle label={t('settings.showHash')} checked={settings.showHash}
            onChange={showHash => onChange({ ...settings, showHash })} />
          <SettingsToggle label={t('settings.richText')} checked={settings.richText}
            onChange={richText => onChange({ ...settings, richText })} />
        </div>
      </SettingsSection>
      <SettingsSection title={t('settings.groupGraph')} className={css.settingsWide}>
        <div className={css.settingsInline}>
          <SettingsSelect label={t('settings.graphStyle')} value={settings.graphStyle}
            options={[['full', t('settings.full')], ['compact', t('settings.compact')]] as const}
            onChange={graphStyle => onChange({ ...settings, graphStyle })} />
          <SettingsSelect label={t('settings.lineStyle')} value={settings.lineStyle}
            options={[['curved', t('settings.curved')], ['straight', t('settings.straight')]] as const}
            onChange={lineStyle => onChange({ ...settings, lineStyle })} />
          <SettingsSelect label={t('settings.palette')} value={settings.palette}
            options={[['classic', t('settings.classic')], ['accessible', t('settings.accessible')]] as const}
            onChange={palette => onChange({ ...settings, palette })} />
        </div>
      </SettingsSection>
      <p className={css.settingsNote}>{t('settings.avatarHint')}</p>
      {diagnostics !== undefined && <p className={`${css.settingsNote} ${css.mono}`} data-build-id>{diagnostics}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Chrome: icons, one sheet shell, and the panels that replace the old
 * inline control wall. Sheets cover the graph instead of pushing it down.
 * ------------------------------------------------------------------ */

function BranchGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <path d="M4.5 4.4v7.2" />
        <path d="M4.5 8.2h3a2.4 2.4 0 0 1 2.4 2.4v.6" />
      </g>
      <circle cx="4.5" cy="3" r="1.6" fill="currentColor" />
      <circle cx="4.5" cy="13" r="1.6" fill="currentColor" />
      <circle cx="9.9" cy="13" r="1.6" fill="currentColor" />
    </svg>
  )
}

function ChevronGlyph({ direction = 'down' }: { readonly direction?: 'up' | 'down' }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d={direction === 'up' ? 'M2 6.5 5 3.5 8 6.5' : 'M2 3.5 5 6.5 8 3.5'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CloseGlyph() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.6 2.6 9.4 9.4M9.4 2.6 2.6 9.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function FunnelGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 3.2h12L9.4 8.4v4.2l-2.8 1.2V8.4L2 3.2Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  )
}

function SearchGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.2 10.2 13.4 13.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function RefreshGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M13 8a5 5 0 1 1-1.7-3.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13.2 2.6v3.2H10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SlidersGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M2.6 4.6h10.8M2.6 11.4h10.8" />
      </g>
      <circle cx="6" cy="4.6" r="1.9" fill="var(--git-graph-bg)" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10.4" cy="11.4" r="1.9" fill="var(--git-graph-bg)" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

/**
 * A surface that hangs under the bar it belongs to.
 *
 * Nothing in this panel takes the graph over: a menu chooses one row, and the
 * settings form is a live preview — the list behind it is what the options act
 * on. `tall` only raises the height limit for the form.
 */
function Dropdown({ label, tall = false, repository = false, children }: {
  readonly label: string
  readonly tall?: boolean
  readonly children: ReactNode
  readonly repository?: boolean
}) {
  return (
    <div className={`${css.dropdown}${tall ? ` ${css.dropdownTall}` : ''}${repository ? ` ${css.repositoryDropdown}` : ''}`} role="dialog" aria-label={label} data-git-graph-dropdown>
      {children}
    </div>
  )
}

function RepositoryGlyph({ kind }: { readonly kind: GitGraphRepository['kind'] }) {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={kind === 'submodule' ? 'M2 5h4l1.2 1.3H14v6.1H2zM8 8v3m-1.5-1.5h3' : 'M3 3.3h10v9.5H3a1 1 0 0 1-1-1V4.3a1 1 0 0 1 1-1ZM2 10.5h11M5 5.9h4'} />
  </svg>
}

function repositoryName(path: string): string {
  return path.split(/[/\\]/u).filter(Boolean).at(-1) ?? path
}

function repositoryTitle(repository: GitGraphRepository): string {
  return repository.path
}

/** The top bar keeps the old basename for direct submodules, while workspace rows stay full paths. */
function repositoryTriggerLabel(repository: GitGraphRepository): string {
  if (repository.id?.startsWith('sub:') === true) return repositoryName(repository.path)
  return repository.label
}

function repositoryAddErrorText(t: GitGraphTranslate, code: string, message: string): string {
  if (code === 'gitGraph/invalid-repository-path') return t('repository.addErrorInvalid')
  if (code === 'gitGraph/repository-outside-workspace') return t('repository.addErrorOutside')
  if (code === 'gitGraph/repository-not-root') return t('repository.addErrorNotRoot')
  if (code === 'gitGraph/repository-permission') return t('repository.addErrorPermission')
  if (code === 'gitGraph/repository-unavailable') return t('repository.addErrorUnavailable')
  if (code === 'gitGraph/not-repository') return t('repository.addErrorNotGit')
  return t('repository.addErrorGeneric', { message })
}

/**
 * The repository surface reuses the existing dropdown and native form/buttons.
 * The list is a menu; depth and path inputs keep their own arrow-key behavior,
 * so keyboard navigation never moves between repository rows from a field.
 */
function RepositoryMenu({ repositories, current, ignored, scanDepth, scanning, addError, addPending,
  onDepth, onScan, onSelect, onRemove, onRestoreMain, onAdd, onClearAddError }: {
  readonly repositories: GitGraphRepositories
  readonly current: GitGraphRepositoryId | undefined
  readonly ignored: readonly string[]
  readonly scanDepth: number
  readonly scanning: boolean
  readonly addError: string | undefined
  readonly addPending: boolean
  readonly onDepth: (depth: number) => void
  readonly onScan: () => void
  readonly onSelect: (repository: GitGraphRepositoryId) => void
  readonly onRemove: (repository: GitGraphRepository) => void
  readonly onRestoreMain: () => void
  readonly onAdd: (path: string) => Promise<boolean>
  readonly onClearAddError: () => void
}) {
  const t = useText()
  const list = useRef<HTMLUListElement>(null)
  const depthInput = useRef<HTMLInputElement>(null)
  const [path, setPath] = useState('')
  const [localError, setLocalError] = useState<string>()
  const visible = repositories.repositories.filter(repository => !isRepositoryHidden(repository, ignored))
  const main = visible.filter(repository => repository.kind === 'main')
  const submodules = visible.filter(repository => repository.kind === 'submodule')
  const workspace = visible.filter(repository => repository.kind === 'workspace')
  const mainRecord = repositories.repositories.find(repository => repository.kind === 'main')
  const restoreMain = ignored.includes('main') && mainRecord?.available === true
  useLayoutEffect(() => {
    const target = list.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')
      ?? list.current?.querySelector<HTMLButtonElement>('[data-repository-select]:not(:disabled)')
      ?? depthInput.current
    target?.focus()
  }, [])
  const row = (repository: GitGraphRepository) => {
    const selected = repository.id === current
    return <li key={repositoryIgnoreKey(repository.id)} className={css.repositoryRowItem}>
      <button type="button" data-repository-select
        className={`${css.branchRow} ${css.repositoryRow}${selected ? ` ${css.branchRowActive}` : ''}`}
        aria-current={selected ? 'true' : undefined} disabled={!repository.available}
        title={repositoryTitle(repository)}
        onClick={() => onSelect(repository.id)}>
        <RepositoryGlyph kind={repository.kind} />
        <span className={css.branchRowName}>{repository.label}</span>
        {selected && <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" className={css.repositoryCheck} aria-hidden="true"><path d="m3.5 8 2.8 2.8 6.2-6.2" /></svg>}
        {!repository.available && <span className={css.repositoryUnavailable}>{t('repository.uninitialized')}</span>}
      </button>
      <button type="button" className={css.repositoryRemove}
        aria-label={t('repository.remove', { path: repository.label })}
        title={t('repository.remove', { path: repository.label })}
        onClick={() => {
          onRemove(repository)
          requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>('[data-repository-select]:not(:disabled)')?.focus())
        }}>
        <CloseGlyph />
      </button>
    </li>
  }
  const group = (title: string, entries: readonly GitGraphRepository[]) => entries.length === 0 ? null : <>
    <li className={css.sheetGroupTitle}>{title}</li>
    {entries.map(row)}
  </>
  return <Dropdown label={t('repository.switch')} repository>
    <div className={css.repositoryScan}>
      <label htmlFor="dsh-git-graph-scan-depth">{t('repository.scanDepth')}</label>
      <input ref={depthInput} id="dsh-git-graph-scan-depth" type="number" min={0} max={MAX_REPOSITORY_SCAN_DEPTH} step={1}
        value={scanDepth} disabled={scanning}
        onChange={event => onDepth(Number(event.target.value))} />
      <button type="button" className={css.secondaryButton} onClick={onScan} disabled={scanning}>
        {scanning ? t('repository.scanning') : t('repository.scan')}
      </button>
    </div>
    <ul className={css.branchList} ref={list} onKeyDown={event => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      if (!(event.target instanceof HTMLElement) || event.target.dataset.repositorySelect === undefined) return
      const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-repository-select]:not(:disabled)'))
      if (options.length === 0) return
      event.preventDefault()
      event.stopPropagation()
      const index = options.findIndex(option => option === document.activeElement)
      const step = event.key === 'ArrowDown' ? 1 : -1
      options[(index + step + options.length) % options.length]?.focus()
    }}>
      {visible.length === 0 && !restoreMain && <li className={css.repositoryEmpty}>{t('repository.empty')}</li>}
      {restoreMain && <>
        <li className={css.sheetGroupTitle}>{t('repository.main')}</li>
        <li className={css.repositoryRowItem}>
          <button type="button" data-repository-select className={`${css.branchRow} ${css.repositoryRow}`}
            onClick={onRestoreMain}>
            <RepositoryGlyph kind="main" />
            <span className={css.branchRowName}>{t('repository.restoreMain')}</span>
          </button>
        </li>
      </>}
      {group(t('repository.main'), main)}
      {group(t('repository.submodules'), submodules)}
      {group(t('repository.workspace'), workspace)}
    </ul>
    <form className={css.repositoryAdd} onSubmit={event => {
      event.preventDefault()
      const normalized = normalizeRepositoryPath(path)
      if (normalized === null) {
        setLocalError(t('repository.addErrorInvalid'))
        return
      }
      setLocalError(undefined)
      void onAdd(normalized)
    }}>
      <label htmlFor="dsh-git-graph-add-path">{t('repository.addPath')}</label>
      <div className={css.repositoryAddRow}>
        <input id="dsh-git-graph-add-path" type="text" value={path} disabled={addPending}
          placeholder="frontend/shared" autoComplete="off" spellCheck={false}
          onChange={event => {
            setPath(event.target.value)
            setLocalError(undefined)
            onClearAddError()
          }} />
        <button type="submit" className={css.secondaryButton} disabled={addPending}>
          {addPending ? t('repository.adding') : t('repository.add')}
        </button>
      </div>
      {(localError ?? addError) !== undefined && <div className={css.repositoryError} role="alert">{localError ?? addError}</div>}
    </form>
  </Dropdown>
}

/**
 * Branch navigation stays read-only. Selecting a branch focuses exactly that
 * branch and jumps to its tip; checkout is a separate explicit menu/double-click
 * action and never runs from a normal row click.
 */
function BranchMenu({ branches, focused, selectedRefs, presets, fallback, onSelect, onToggle, onShowAll, onApplyPreset }: {
  readonly branches: readonly GitGraphBranch[]
  readonly focused: string | undefined
  readonly selectedRefs: readonly string[]
  readonly presets: readonly GitGraphBranchPreset[]
  readonly fallback?: () => HTMLButtonElement | null
  readonly onSelect: (branch: GitGraphBranch) => void
  readonly onToggle: (branch: GitGraphBranch) => void
  readonly onShowAll: () => void
  readonly onApplyPreset: (preset: GitGraphBranchPreset) => void
}) {
  const t = useText()
  const openBranchMenu = useContext(BranchMenuContext)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase()
  const matches = (branch: GitGraphBranch) => needle.length === 0 || branch.name.toLocaleLowerCase().includes(needle)
  const local = branches.filter(branch => branch.kind === 'local' && matches(branch))
  const remote = branches.filter(branch => branch.kind === 'remote' && matches(branch))
  const row = (branch: GitGraphBranch) => {
    const ref = branchRef(branch)
    const selected = selectedRefs.includes(ref)
    return (
      <li key={`${branch.kind}:${branch.name}`} className={css.branchPickerRow} data-branch-selected={selected}>
        <label className={css.branchFilterCheck} title={t('branch.filterAria', { name: ref })}>
          <input type="checkbox" checked={selected} data-filter-ref={ref}
            aria-label={t('branch.filterAria', { name: ref })}
            onChange={() => onToggle(branch)} />
        </label>
        <button
          type="button"
          data-current={branch.isCurrent}
          data-branch-ref={ref}
          title={t('branch.jump', { name: branch.name })}
          className={ref === focused || selected ? `${css.branchRow} ${css.branchRowActive}` : css.branchRow}
          {...(branchMenuHandlers(openBranchMenu, branch, fallback) ?? {})}
          onClick={() => onSelect(branch)}
        >
          <span className={css.branchRowName}>{branch.name}</span>
          {branch.isCurrent && <span className={css.branchRowBadge}>{t('branch.current')}</span>}
          <span className={css.branchRowMeta}>{shortHash(branch.hash)}</span>
        </button>
      </li>
    )
  }
  return (
    <Dropdown label={t('branch.title')}>
      {branches.length > 0 && (
        <input className={css.branchSearch} type="search" value={query} onChange={event => setQuery(event.target.value)}
          placeholder={t('branch.search')} aria-label={t('branch.search')} autoFocus />
      )}
      <ul className={css.branchList}>
        <li>
          <button type="button" className={css.branchRow} onClick={onShowAll} title={t('branch.showAll')}>
            <span className={css.branchRowName}>{t('branch.showAll')}</span>
            <CloseGlyph />
          </button>
        </li>
        {local.length > 0 && <li className={css.sheetGroupTitle}>{t('branch.local')}</li>}
        {local.map(row)}
        {remote.length > 0 && <li className={css.sheetGroupTitle}>{t('branch.remote')}</li>}
        {remote.map(row)}
        {local.length === 0 && remote.length === 0 && (
          <li className={css.sheetNote}>{branches.length === 0 ? t('branch.empty') : t('find.noMatches')}</li>
        )}
      </ul>
      {presets.length > 0 && (
        <div className={css.branchPresetList} data-branch-presets>
          <span className={css.sheetGroupTitle}>{t('branch.presets')}</span>
          {presets.map(preset => (
            <button key={preset.name} type="button" className={css.secondaryButton} data-branch-preset={preset.name}
              title={t('branch.applyPreset', { name: preset.name })} onClick={() => onApplyPreset(preset)}>{preset.name}</button>
          ))}
        </div>
      )}
    </Dropdown>
  )
}

/** Ref type, ordering and the raw glob live together, away from the graph. */
function FilterMenu({ refFilter, startup, includeAll, firstParent, branchGlob, onRefFilter, onStartup, onIncludeAll, onFirstParent, onBranchGlob, onSavePreset, onReset, onClose }: {
  readonly refFilter: RefFilter
  readonly startup: BranchStartup
  readonly includeAll: boolean
  readonly firstParent: boolean
  readonly branchGlob: string
  readonly onRefFilter: (value: RefFilter) => void
  readonly onStartup: (value: BranchStartup) => void
  readonly onIncludeAll: (value: boolean) => void
  readonly onFirstParent: (value: boolean) => void
  readonly onBranchGlob: (value: string) => void
  readonly onSavePreset: (name: string) => string | undefined
  readonly onReset: () => void
  readonly onClose: () => void
}) {
  const t = useText()
  const [presetName, setPresetName] = useState('')
  const [presetFeedback, setPresetFeedback] = useState<string>()
  const savePreset = () => {
    const error = onSavePreset(presetName)
    if (error !== undefined) {
      setPresetFeedback(error)
      return
    }
    setPresetFeedback(t('filter.presetSaved', { name: presetName.trim() }))
    setPresetName('')
  }
  return (
    <Dropdown label={t('filter.title')}>
      <div className={css.dropdownBody}>
        <div className={css.sheetGroup}>
          <label className={css.sheetField}>
            <span className={css.sheetLabel}>{t('toolbar.refFilter')}</span>
            <select className={`${css.select} ${css.sheetControl}`} value={refFilter} onChange={event => onRefFilter(event.target.value as RefFilter)}>
              <option value="all">{t('toolbar.allRefs')}</option>
              <option value="head">{t('toolbar.localBranches')}</option>
              <option value="remote">{t('toolbar.remoteBranches')}</option>
              <option value="tag">{t('metadata.tags')}</option>
            </select>
          </label>
          <label className={css.sheetField}>
            <span className={css.sheetLabel}>{t('filter.startup')}</span>
            <select className={`${css.select} ${css.sheetControl}`} value={startup} aria-label={t('filter.startup')}
              data-branch-startup onChange={event => onStartup(event.target.value as BranchStartup)}>
              <option value="all">{t('filter.startupAll')}</option>
              <option value="current">{t('filter.startupCurrent')}</option>
              <option value="selected">{t('filter.startupSelected')}</option>
            </select>
          </label>
        </div>
        <div className={css.sheetGroup}>
          <label className={css.sheetField}>
            <span className={css.sheetLabel}>{t('filter.advanced')}</span>
            <input className={`${css.search} ${css.sheetControl}`} type="text" value={branchGlob}
              onChange={event => onBranchGlob(event.target.value)} placeholder={t('toolbar.branchPlaceholder')} aria-label={t('toolbar.branch')} />
          </label>
          <div className={css.presetRow}>
            <input className={`${css.search} ${css.sheetControl}`} type="text" value={presetName}
              onChange={event => setPresetName(event.target.value)} placeholder={t('filter.presetName')}
              aria-label={t('filter.presetName')} data-branch-preset-name />
            <button type="button" className={css.secondaryButton} data-save-branch-preset onClick={savePreset}>{t('filter.savePreset')}</button>
          </div>
          {presetFeedback !== undefined && <p className={css.sheetNote} role="status">{presetFeedback}</p>}
        </div>
        <div className={css.sheetGroup}>
          <label className={css.check}><input type="checkbox" checked={includeAll} onChange={event => onIncludeAll(event.target.checked)} />{t('toolbar.includeAll')}</label>
          <label className={css.check}><input type="checkbox" checked={firstParent} onChange={event => onFirstParent(event.target.checked)} />{t('toolbar.firstParent')}</label>
        </div>
        <p className={css.sheetNote}>{t('filter.hint')}</p>
      </div>
      <div className={css.sheetFooter}>
        <button type="button" className={css.secondaryButton} onClick={onReset}>{t('filter.reset')}</button>
        <button type="button" className={css.secondaryButton} onClick={onClose}>{t('common.close')}</button>
      </div>
    </Dropdown>
  )
}

/** Compact find controls: the count and three actions share one row. */
function FindBar({ count, index, onPrev, onNext, onClear }: {
  readonly count: number
  readonly index: number
  readonly onPrev: () => void
  readonly onNext: () => void
  readonly onClear: () => void
}) {
  const t = useText()
  return (
    <span className={css.findBar} data-find-bar>
      <span className={css.findCount}>{count === 0 ? t('find.noMatches') : `${index + 1}/${count}`}</span>
      <button type="button" className={css.iconButton} onClick={onPrev} disabled={count === 0} title={t('find.previous')} aria-label={t('find.previous')}><ChevronGlyph direction="up" /></button>
      <button type="button" className={css.iconButton} onClick={onNext} disabled={count === 0} title={t('find.next')} aria-label={t('find.next')}><ChevronGlyph direction="down" /></button>
      <button type="button" className={css.iconButton} onClick={onClear} title={t('find.clear')} aria-label={t('find.clear')}><CloseGlyph /></button>
    </span>
  )
}

const COLUMN_CHOICES = [['showDate', 'column.date'], ['showAuthor', 'column.author'], ['showHash', 'column.commit']] as const
const ORDER_CHOICES = [['date', 'toolbar.sortDate'], ['author-date', 'toolbar.sortAuthorDate'], ['topological', 'toolbar.sortTopological']] as const

function ColumnContextMenu({ point, display, sort, onDisplay, onSort, onClose }: {
  readonly point: FloatingPoint
  readonly display: GitGraphDisplaySettings
  readonly sort: (typeof ORDER_CHOICES)[number][0]
  readonly onDisplay: (key: (typeof COLUMN_CHOICES)[number][0]) => void
  readonly onSort: (value: (typeof ORDER_CHOICES)[number][0]) => void
  readonly onClose: () => void
}) {
  const t = useText()
  return <div className={css.contextMenu} role="menu" aria-label={t('column.settings')} data-git-graph-context-menu data-column-menu
    style={floatingPoint(point.x + 2, point.y + 2, MENU_WIDTH, 6 * MENU_ITEM_HEIGHT + 12)}
    onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key === 'Tab') { onClose(); return }
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      event.preventDefault()
      const items = Array.from(event.currentTarget.querySelectorAll('button'))
      const index = items.findIndex(item => item === event.target)
      items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    }}>
    {COLUMN_CHOICES.map(([key, label], index) => <button key={key} type="button" autoFocus={index === 0} tabIndex={-1} role="menuitemcheckbox"
      aria-checked={display[key]} className={css.contextMenuItem} onClick={() => { onDisplay(key); onClose() }}>
      <span aria-hidden="true">{display[key] ? '✓' : ' '}</span>{t(label)}
    </button>)}
    <hr />
    {ORDER_CHOICES.map(([value, label]) => <button key={value} type="button" tabIndex={-1} role="menuitemradio"
      aria-checked={sort === value} className={css.contextMenuItem} onClick={() => { onSort(value); onClose() }}>
      <span aria-hidden="true">{sort === value ? '✓' : ' '}</span>{t(label)}
    </button>)}
  </div>
}

export function GitGraphView(props: Props) {
  return <TextContext.Provider value={props.t}>
    <GitGraphRepositoriesView key={props.sessionId} repositories={props.repositories} addRepository={props.addRepository}
      forRepository={props.forRepository}
      canOpenWorkspacePath={props.canOpenWorkspacePath} openWorkspacePath={props.openWorkspacePath} />
  </TextContext.Provider>
}

/** A missing/foreign listing must never make the page itself unrenderable. */
function listedRepositories(listing: GitGraphRepositories | undefined): readonly GitGraphRepository[] {
  return Array.isArray(listing?.repositories) ? listing.repositories : []
}

function mergeRepository(entries: readonly GitGraphRepository[], entry: GitGraphRepository): GitGraphRepository[] {
  const index = entries.findIndex(repository => repository.id === entry.id)
  if (index < 0) return [...entries, entry]
  return entries.map((repository, current) => current === index ? entry : repository)
}

function GitGraphRepositoriesView({ repositories, addRepository, forRepository, canOpenWorkspacePath, openWorkspacePath }: GitGraphViewInjected) {
  const t = useText()
  const [listing, setListing] = useState<GitGraphRepositories>()
  const [workspace, setWorkspace] = useState<string>()
  const [preferences, setPreferences] = useState<RepositoryPreferences>()
  const preferencesRef = useRef<RepositoryPreferences>()
  preferencesRef.current = preferences
  const preferencesTouched = useRef(false)
  const [appliedDepth, setAppliedDepth] = useState(0)
  const [repository, setRepository] = useState<GitGraphRepositoryId | undefined>(undefined)
  const [revision, setRevision] = useState(0)
  const [listingError, setListingError] = useState<string>()
  const [listingPending, setListingPending] = useState(false)
  const [addError, setAddError] = useState<string>()
  const [addPending, setAddPending] = useState(false)
  const [focusRepository, setFocusRepository] = useState(0)
  const addController = useRef<AbortController>()
  const listingGeneration = useRef(0)
  const readers = useMemo(() => forRepository(repository ?? null), [forRepository, repository])

  // Bootstrap depth 0 once to learn the canonical workspace, then apply that
  // workspace's saved depth and explicit additions. Every later request is
  // bounded by the same request DTO the Host validates.
  useEffect(() => {
    const controller = new AbortController()
    const generation = ++listingGeneration.current
    let alive = true
    setListingError(undefined)
    setListingPending(true)
    const request: GitGraphRepositoriesRequest = workspace === undefined
      ? { scanDepth: 0, added: preferencesTouched.current ? preferencesRef.current?.added ?? [] : [] }
      : { scanDepth: appliedDepth, added: preferencesRef.current?.added ?? [] }
    void (async () => {
      try {
        const result = await repositories(request, controller.signal)
        if (!alive || controller.signal.aborted || generation !== listingGeneration.current) return
        if (!result.ok) throw new Error(result.error.message)
        setListing(result.value)
        let ignored = preferencesRef.current?.ignored ?? []
        if (workspace === undefined) {
          const stored = preferencesTouched.current && preferencesRef.current !== undefined
            ? preferencesRef.current : loadRepositoryPreferences(result.value.workspace)
          preferencesRef.current = stored
          setWorkspace(result.value.workspace)
          setPreferences(stored)
          setAppliedDepth(stored.scanDepth)
          // Select with the newly read ignore set, not the empty initial state.
          ignored = stored.ignored
        }
        setRepository(current => nextRepository(listedRepositories(result.value), current, ignored))
      } catch (cause: unknown) {
        if (alive && !controller.signal.aborted && generation === listingGeneration.current) {
          setListingError(cause instanceof Error ? cause.message : String(cause))
        }
      } finally {
        if (alive && !controller.signal.aborted && generation === listingGeneration.current) setListingPending(false)
      }
    })()
    return () => {
      alive = false
      controller.abort()
    }
  }, [repositories, revision, workspace, appliedDepth])

  // An explicit add outlives ordinary list refreshes. It is cancelled only when
  // this page/session unmounts, or when a newer add supersedes it.
  useEffect(() => () => {
    addController.current?.abort()
    addController.current = undefined
  }, [])

  useEffect(() => {
    if (workspace === undefined || preferences === undefined) return
    saveRepositoryPreferences(workspace, preferences)
  }, [workspace, preferences])

  // Ignored or unavailable selections fall to a valid repository, or to the
  // deliberate no-selection state. The Host still revalidates every read.
  useEffect(() => {
    if (listing === undefined || preferences === undefined) return
    setRepository(current => nextRepository(listedRepositories(listing), current, preferences.ignored))
  }, [listing, preferences])

  const refreshRepositories = useCallback(() => {
    setAppliedDepth(preferencesRef.current?.scanDepth ?? 0)
    setRevision(value => value + 1)
  }, [])

  const changeDepth = useCallback((depth: number) => {
    const bounded = Number.isFinite(depth)
      ? Math.max(0, Math.min(MAX_REPOSITORY_SCAN_DEPTH, Math.trunc(depth)))
      : 0
    preferencesTouched.current = true
    const base = preferencesRef.current ?? DEFAULT_REPOSITORY_PREFERENCES
    const next = { ...base, scanDepth: bounded }
    preferencesRef.current = next
    setPreferences(next)
  }, [])

  const add = useCallback(async (path: string): Promise<boolean> => {
    addController.current?.abort()
    const controller = new AbortController()
    addController.current = controller
    setAddError(undefined)
    setAddPending(true)
    try {
      const result = await addRepository({ path }, controller.signal)
      if (controller.signal.aborted) return false
      if (!result.ok) {
        setAddError(repositoryAddErrorText(t, result.error.code, result.error.message))
        return false
      }
      const entry = result.value.repository
      preferencesTouched.current = true
      const base = preferencesRef.current ?? DEFAULT_REPOSITORY_PREFERENCES
      const ignored = base.ignored.filter(key => key !== repositoryIgnoreKey(entry.id))
      const added = entry.kind === 'workspace'
        ? [...base.added.filter(item => item !== entry.path), entry.path].slice(0, MAX_ADDED_REPOSITORIES)
        : [...base.added]
      const next = { ...base, ignored, added }
      preferencesRef.current = next
      setPreferences(next)
      // Invalidate any list response already in flight before showing the
      // validated entry; the replacement list then includes it as well.
      listingGeneration.current += 1
      setListing(current => current === undefined ? current : { ...current, repositories: mergeRepository(listedRepositories(current), entry) })
      setRepository(entry.id)
      setFocusRepository(value => value + 1)
      setRevision(value => value + 1)
      return true
    } catch (cause: unknown) {
      if (!controller.signal.aborted && addController.current === controller) {
        setAddError(t('repository.addErrorGeneric', { message: cause instanceof Error ? cause.message : String(cause) }))
      }
      return false
    } finally {
      if (addController.current === controller) {
        addController.current = undefined
        setAddPending(false)
      }
    }
  }, [addRepository, t])

  const remove = useCallback((entry: GitGraphRepository) => {
    preferencesTouched.current = true
    const base = preferencesRef.current ?? DEFAULT_REPOSITORY_PREFERENCES
    const key = repositoryIgnoreKey(entry.id)
    const ignored = base.ignored.includes(key) ? [...base.ignored] : [...base.ignored, key]
    const added = entry.kind === 'workspace' ? base.added.filter(path => path !== entry.path) : [...base.added]
    const next = { ...base, ignored, added }
    preferencesRef.current = next
    setPreferences(next)
    if (listing !== undefined) {
      const fallback = nextRepository(listedRepositories(listing), repository, ignored, true)
      if (fallback !== repository) {
        setRepository(fallback)
        setFocusRepository(value => value + 1)
      }
    }
  }, [listing, repository])

  const select = useCallback((next: GitGraphRepositoryId) => {
    setRepository(next)
    setFocusRepository(value => value + 1)
  }, [])

  /** Restore the already discovered main repository without touching its worktree. */
  const restoreMain = useCallback(() => {
    const main = listedRepositories(listing).find(repository => repository.kind === 'main' && repository.available)
    const base = preferencesRef.current ?? DEFAULT_REPOSITORY_PREFERENCES
    if (main === undefined || !base.ignored.includes('main')) return
    preferencesTouched.current = true
    const next = { ...base, ignored: base.ignored.filter(key => key !== 'main') }
    preferencesRef.current = next
    setPreferences(next)
    setRepository(null)
    setFocusRepository(value => value + 1)
  }, [listing])

  // Remount on repository change so every child cleans up in-flight reads and
  // local selections before any results from the new repository can render.
  return <GitGraphContent key={repository === undefined ? 'none' : repository ?? 'main'} {...readers}
    canOpenWorkspacePath={canOpenWorkspacePath} openWorkspacePath={openWorkspacePath}
    repository={repository ?? null} unselected={repository === undefined}
    autoSelectFirst={repository === null || repository?.startsWith('sub:') === true} repositories={listing}
    ignored={preferences?.ignored ?? []} scanDepth={preferences?.scanDepth ?? 0} scanning={listingPending}
    addError={addError} addPending={addPending}
    listingError={listingError} refreshRepositories={refreshRepositories} repositoryFocus={focusRepository}
    onDepth={changeDepth} onScan={refreshRepositories} onClearAddError={() => setAddError(undefined)}
    onAddRepository={add} onRemoveRepository={remove} onRestoreMain={restoreMain}
    onRepository={select} />
}

interface RepositoryControls {
  readonly repository: string | null
  /** True when no valid repository should be read, even though the entry stays usable. */
  readonly unselected: boolean
  /** Preserve first-row auto-selection for main and submodule pages. */
  readonly autoSelectFirst: boolean
  readonly repositories: GitGraphRepositories | undefined
  readonly ignored: readonly string[]
  readonly scanDepth: number
  readonly scanning: boolean
  readonly addError: string | undefined
  readonly addPending: boolean
  readonly listingError: string | undefined
  readonly refreshRepositories: () => void
  readonly repositoryFocus: number
  readonly onDepth: (depth: number) => void
  readonly onScan: () => void
  readonly onClearAddError: () => void
  readonly onAddRepository: (path: string) => Promise<boolean>
  readonly onRemoveRepository: (repository: GitGraphRepository) => void
  readonly onRestoreMain: () => void
  readonly onRepository: (repository: GitGraphRepositoryId) => void
  readonly canOpenWorkspacePath?: ((signal: AbortSignal) => Promise<RemoteResult<boolean>>) | undefined
  readonly openWorkspacePath?: ((path: string, signal: AbortSignal) => Promise<RemoteResult<unknown>>) | undefined
}

function GitGraphContent({ read, readCommit, readFile, readFileDiff, readWorkingTree, readWorkingTreeFile, compare, metadata, avatars: readAvatars, checkout, checkoutCommit, remoteOperation, trackingCheckout, createBranch, addTag, deleteTag, archiveTag, pushTag, renameBranch,
  canOpenWorkspacePath, openWorkspacePath,
  repository, unselected = false, autoSelectFirst = true, repositories, ignored = [], scanDepth = 0, scanning = false,
  addError, addPending = false, listingError, refreshRepositories, repositoryFocus = 0, onDepth, onScan, onClearAddError,
  onAddRepository, onRemoveRepository, onRestoreMain, onRepository }: GitGraphReaders & RepositoryControls) {
  const t = useText()
  const [snapshot, setSnapshot] = useState<GitGraphSnapshot | undefined>()
  const [selectedHash, setSelectedHash] = useState<string>()
  // Exact-hash inspection rows are an overlay; normal pages stay at the user's
  // chosen limit instead of being widened to the safety maximum.
  const [locatedRows, setLocatedRows] = useState<readonly GitGraphCommit[]>([])
  const locatedHash = useRef<string>()
  const [hoverInspection, setHoverInspection] = useState<{ readonly hash: string; readonly result?: GitGraphCommitInspection; readonly error?: string; readonly pending?: boolean }>()
  const locationSequence = useRef(0)
  const hoverSequence = useRef(0)
  const inspectionCache = useRef(new Map<string, GitGraphCommitInspection>())
  const hoverController = useRef<AbortController>()
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>()
  const hoverTarget = useRef<string>()
  const [hoverPoint, setHoverPoint] = useState<FloatingPoint>()
  const hoverTooltip = useRef<HTMLDivElement>(null)
  const dismissCommitHover = useCallback(() => {
    clearTimeout(hoverTimer.current)
    hoverTarget.current = undefined
    setHoveredHash(undefined)
  }, [])
  const locateController = useRef<AbortController>()
  const detailController = useRef<AbortController>()
  const detailSequence = useRef(0)
  const inspectReader = useRef(readCommit)
  inspectReader.current = readCommit
  const [externalOpen, setExternalOpen] = useState<'unknown' | 'available' | 'unavailable'>('unknown')
  const [externalOpenError, setExternalOpenError] = useState<string>()
  const canOpenReader = useRef(canOpenWorkspacePath)
  const openAppReader = useRef(openWorkspacePath)
  canOpenReader.current = canOpenWorkspacePath
  openAppReader.current = openWorkspacePath
  const externalController = useRef<AbortController>()
  const [refFilter, setRefFilter] = useState<RefFilter>('all')
  const [maxCommits, setMaxCommits] = useState(PAGE_SIZE)
  const [includeAll, setIncludeAll] = useState(true)
  const [firstParent, setFirstParent] = useState(false)
  const [branchGlob, setBranchGlob] = useState('')
  const [sort, setSort] = useState<'date' | 'author-date' | 'topological'>('date')
  const [loading, setLoading] = useState(!unselected)
  const [error, setError] = useState<string>()
  const [viewingFile, setViewingFile] = useState<{ hash: string; change: GitGraphFileChange; baseHash?: string }>()
  const [comparison, setComparison] = useState<ComparisonState>()
  const [showWorkingTree, setShowWorkingTree] = useState(false)
  const [workingTreeChanges, setWorkingTreeChanges] = useState<GitGraphWorkingTreeChanges>()
  const [workingTreeError, setWorkingTreeError] = useState<string>()
  const [workingTreeFile, setWorkingTreeFile] = useState<string>()
  const [readRevision, setReadRevision] = useState(0)
  const [checkoutPending, setCheckoutPending] = useState<string>()
  const [commitConfirmation, setCommitConfirmation] = useState<{ menu: CommitMenuState; path: string }>()
  const [detaching, setDetaching] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string>()
  const [checkoutReadFailed, setCheckoutReadFailed] = useState(false)
  const [checkoutNotice, setCheckoutNotice] = useState<CheckoutNotice>()
  const [display, setDisplay] = useState<GitGraphDisplaySettings>(DEFAULT_DISPLAY_SETTINGS)
  const [sheet, setSheet] = useState<SheetKind>()
  const [graphMetadata, setGraphMetadata] = useState<GitGraphMetadata>()
  const [tagDetail, setTagDetail] = useState<TagDetailState>()
  const [fileMenu, setFileMenu] = useState<FileMenuState>()
  const [worktreeCompareBase, setWorktreeCompareBase] = useState<string>()
  const [worktreeCompareFile, setWorktreeCompareFile] = useState<GitGraphFileChange>()
  const [fileSourceView, setFileSourceView] = useState<{ readonly hash: string; readonly path: string }>()
  const [worktreeCurrent, setWorktreeCurrent] = useState<string>()
  const [hiddenHashes, setHiddenHashes] = useState<readonly string[]>([])
  const fileMenuFocus = useRef<{ readonly source: HTMLElement; readonly fallback: HTMLElement | null }>()
  // Exact branch focus: the graph shows one branch without any write command.
  const [focusedBranch, setFocusedBranch] = useState<string>()
  // Multi-selection is independent full refs; same-named local/remote stay distinct.
  const [selectedRefs, setSelectedRefs] = useState<readonly string[]>([])
  const [startup, setStartup] = useState<BranchStartup>('all')
  const [presets, setPresets] = useState<readonly GitGraphBranchPreset[]>([])
  const [stashMenu, setStashMenu] = useState<ReferenceMenuAnchor & { stash?: GitGraphStashTarget }>()
  const [mergeDialog, setMergeDialog] = useState<MergeForm | ReplayForm | StashForm>()
  const [pullTarget, setPullTarget] = useState<{ target: GitGraphPullTarget; source: HTMLButtonElement }>()
  const [pushTarget, setPushTarget] = useState<BranchMenuState>()
  const [fetchTarget, setFetchTarget] = useState<{ target: GitGraphFetchBranchTarget; source: HTMLButtonElement }>()
  useLayoutEffect(() => {
    const source = fetchTarget?.source ?? pushTarget?.source ?? pullTarget?.source
    if (!source) return
    source.setAttribute('data-fetch-dialog-active', '')
    return () => source.removeAttribute('data-fetch-dialog-active')
  }, [fetchTarget, pushTarget, pullTarget])
  const [branchMenu, setBranchMenu] = useState<BranchMenuState>()
  const [commitMenu, setCommitMenu] = useState<CommitMenuState>()
  const [trackingDialog, setTrackingDialog] = useState<TrackingDialogState>()
  const [trackingPending, setTrackingPending] = useState(false)
  const [trackingError, setTrackingError] = useState<string>()
  const [createDialog, setCreateDialog] = useState<CreateBranchDialogState>()
  const [createPending, setCreatePending] = useState(false)
  const [createError, setCreateError] = useState<string>()
  const [createNotice, setCreateNotice] = useState<CreateBranchNotice>()
  const [createReadFailed, setCreateReadFailed] = useState(false)
  const [tagDialog, setTagDialog] = useState<AddTagDialogState>()
  const [tagCollision, setTagCollision] = useState<TagCollisionState>()
  const [tagPending, setTagPending] = useState(false)
  const [tagError, setTagError] = useState<string>()
  const [tagNotice, setTagNotice] = useState<AddTagNotice>()
  const [tagReadFailed, setTagReadFailed] = useState(false)
  const [tagMenu, setTagMenu] = useState<TagMenuState>()
  const [tagPushDialog, setTagPushDialog] = useState<TagActionDialogState>()
  const [tagPushPending, setTagPushPending] = useState(false)
  const [tagPushError, setTagPushError] = useState<string>()
  const [tagPushResults, setTagPushResults] = useState<readonly GitGraphPushTagResult['remotes'][number][]>()
  const [tagPushNotice, setTagPushNotice] = useState<TagPushNotice>()
  const [renameDialog, setRenameDialog] = useState<RenameBranchDialogState>()
  const [renamePending, setRenamePending] = useState(false)
  const [renameError, setRenameError] = useState<string>()
  const [renameNotice, setRenameNotice] = useState<RenameBranchNotice>()
  const [renameReadFailed, setRenameReadFailed] = useState(false)
  const [copyNotice, setCopyNotice] = useState<CopyNotice>()
  const [findOpen, setFindOpen] = useState(false)
  const [findText, setFindText] = useState('')
  const [findCase, setFindCase] = useState(false)
  const [findRegex, setFindRegex] = useState(false)
  const [findIndex, setFindIndex] = useState(0)
  const [findNavigation, setFindNavigation] = useState(0)
  const [hoveredHash, setHoveredHash] = useState<string>()
  const [navigationHint, setNavigationHint] = useState<string>()
  const sectionRef = useRef<HTMLElement>(null)
  const repositoryTrigger = useRef<HTMLButtonElement>(null)
  const branchTrigger = useRef<HTMLButtonElement>(null)
  const sheetTrigger = useRef<HTMLElement>()
  const findTrigger = useRef<HTMLButtonElement>(null)
  const findInput = useRef<HTMLInputElement>(null)
  const [columnMenuPoint, setColumnMenuPoint] = useState<FloatingPoint>()
  const menuFocus = useRef<{ readonly source: HTMLButtonElement; readonly fallback: HTMLElement | null }>()
  const commitMenuFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const trackingFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const trackingController = useRef<AbortController>()
  const createFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const createController = useRef<AbortController>()
  const tagFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const tagController = useRef<AbortController>()
  const tagPushFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const tagMenuFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const tagPushController = useRef<AbortController>()
  const renameFocus = useRef<{ readonly source: HTMLElement | SVGElement; readonly fallback: HTMLElement | null }>()
  const renameController = useRef<AbortController>()
  const pendingScroll = useRef<string>()
  const pendingRowFocus = useRef<string>()
  const autoSelected = useRef(false)
  const copySequence = useRef(0)
  const locateSequence = useRef(0)
  const queryLocate = useRef<number>()
  const protectLocateSelection = useRef(false)
  const skipQuery = useRef<string>()
  const mounted = useRef(true)
  const panelRef = useRef<HTMLDivElement>(null)
  const issueRules = useIssueRules(snapshot?.path)
  const effectiveRule = issueRules.local ?? issueRules.global
  const issueContext = useMemo(() => ({ rule: compileIssueRule(effectiveRule), t }), [effectiveRule, t])
  const [settingsRepo, setSettingsRepo] = useState<string>()
  const [preferencesRepo, setPreferencesRepo] = useState<string>()
  // Rows are measured, not assumed to be one line tall: a commit with many
  // references wraps its labels, so the graph column follows the real boxes.
  const listRef = useRef<HTMLDivElement>(null)
  /** Last measurement outcome, surfaced in the settings sheet for diagnosis. */
  const measureLog = useRef('未测量')
  const [measured, setMeasured] = useState<{ key: string; metrics: RowMetrics }>()
  // Only the newest query may replace the graph, including after unmount.
  const querySequence = useRef(0)
  const queryController = useRef<AbortController>()
  const loadedPath = useRef<string>()
  // The same ref is the synchronous submit lock and the cancellation owner.
  const checkoutController = useRef<AbortController>()
  const pendingCheckout = useRef<PendingCheckoutLocate>()
  const refreshWaiter = useRef<((applied: boolean) => void)>()
  const refFilterRef = useRef<RefFilter>('all')
  refFilterRef.current = refFilter
  const authorAvatars = useAvatars(snapshot?.commits ?? NO_COMMITS, snapshot?.path, display.avatarSource,
    display.showAvatars && settingsRepo === snapshot?.path, readAvatars, readRevision)
  const findPattern = useMemo(() => {
    if (!findOpen || !findRegex || findText.length === 0) return undefined
    try { return new RegExp(findText, findCase ? '' : 'i') } catch { return null }
  }, [findOpen, findRegex, findText, findCase])
  const findError = findPattern === null ? t('find.invalidRegex') : undefined

  const finishRefresh = useCallback((applied: boolean) => {
    const finish = refreshWaiter.current
    refreshWaiter.current = undefined
    finish?.(applied)
  }, [])

  const applySnapshot = useCallback((value: GitGraphSnapshot, preferredHash?: string) => {
    const firstRead = loadedPath.current !== value.path
    loadedPath.current = value.path
    setSnapshot(value)
    const preferred = preferredHash
    if (preferred !== undefined && value.commits.some(commit => commit.hash === preferred)) {
      pendingScroll.current = preferred
    }
    // Remember that the first visible commit was chosen for the user. One click
    // on that row opens (rather than closes) details when the worktree is dirty,
    // while a second explicit click still toggles it closed.
    autoSelected.current = firstRead && autoSelectFirst && preferred === undefined && value.commits.length > 0
    // Undefined can mean the user is reading the working tree or has closed
    // details. Refresh must preserve that choice, rather than open row one.
    setSelectedHash(current => locatedHash.current !== undefined && current === locatedHash.current && preferred === undefined
      ? current
      : preferred !== undefined && value.commits.some(commit => commit.hash === preferred)
        ? preferred
        : value.commits.some(commit => commit.hash === current)
          ? current : firstRead && autoSelectFirst ? value.commits[0]?.hash : undefined)
  }, [autoSelectFirst])

  const applyRead = useCallback((outcome: SnapshotRead) => {
    if (outcome.kind === 'superseded') return
    // Applying or resolving a waiter happens in a later microtask than the
    // read's own sequence check. Recheck here so a stale reply cannot replace a
    // newer view or finish the wrong checkout refresh.
    if (outcome.sequence !== querySequence.current) return
    if (outcome.kind === 'error') {
      // Keep a verified checkout target so a later successful refresh can still
      // locate its HEAD. The old graph stays visibly stale instead of becoming
      // a false success.
      if (pendingCheckout.current !== undefined) setCheckoutReadFailed(true)
      finishRefresh(false)
      return
    }
    const pending = pendingCheckout.current
    if (pending === undefined) {
      applySnapshot(outcome.value)
      finishRefresh(true)
      return
    }

    // A checkout result is verified by the Host, but locating that HEAD still
    // has to respect the user's current view. Retry only when a filter really
    // hides it; sort, first-parent, include-all and display choices stay
    // untouched.
    const value = outcome.value
    const locateHead = value.head ?? pending.head
    const raw = value.commits.find(commit => commit.hash === locateHead)
    const filtered = raw === undefined ? false : !refMatches(raw, refFilterRef.current)
    if (raw !== undefined && !filtered) {
      pendingCheckout.current = undefined
      setCheckoutReadFailed(false)
      applySnapshot(value, locateHead)
      finishRefresh(true)
      return
    }
    if (raw !== undefined) {
      // The commit is already in the response; only the local ref-type filter
      // hides it. Clear that display filter without issuing another query.
      pendingCheckout.current = undefined
      setRefFilter('all')
      setCheckoutReadFailed(false)
      applySnapshot(value, locateHead)
      finishRefresh(true)
      return
    }
    if (pending.attempts === 0) {
      let queryChanged = false
      const filteredRefs = selectedRefs.length > 0 && (pending.ref === null || !selectedRefs.includes(pending.ref))
      if (filteredRefs) {
        setSelectedRefs([])
        setFocusedBranch(undefined)
        queryChanged = true
      }
      if (branchGlob.length > 0) {
        setBranchGlob('')
        queryChanged = true
      }
      if (queryChanged) {
        pending.attempts = 1
        return
      }
    }
    if (pending.attempts <= 1) {
      // The cleared view may still omit HEAD on a broad page. One bounded retry
      // targets exactly the checked-out branch; this must not flip the user's
      // include-all preference.
      if (pending.ref !== null && !selectedRefs.includes(pending.ref)) {
        setSelectedRefs([pending.ref])
        setStartup('selected')
        pending.attempts = 2
        return
      }
      if (maxCommits !== PAGE_SIZE) {
        setMaxCommits(PAGE_SIZE)
        pending.attempts = 2
        return
      }
    }
    // Keep the verified target after an unlocatable read. Refreshing retries the
    // bounded locate instead of discarding the only durable checkout result.
    setCheckoutReadFailed(true)
    setNavigationHint(t('graph.headUnavailable'))
    applySnapshot(value)
    finishRefresh(false)
  }, [applySnapshot, branchGlob, finishRefresh, maxCommits, selectedRefs, t])

  const createRequest = useCallback((max: number, refs: readonly string[], globText: string, locate = false): GitGraphQuery => {
    const globs = globText.split(',').map(item => item.trim()).filter(item => item.length > 0)
    return {
      maxCommits: max,
      ...(includeAll === true ? {} : { all: false }),
      ...(firstParent === true ? { firstParent: true } : {}),
      ...(globs.length > 0 ? { glob: globs } : {}),
      ...(refs.length === 0 ? {} : { branches: [...refs] }),
      ...(locate ? { locate: true as const } : {}),
      ...(display.hiddenRemotes.length ? { hiddenRemotes: [...display.hiddenRemotes] } : {}),
      ...(display.historyReflog ? { reflog: true } : {}),
      sort,
    }
  }, [display.hiddenRemotes, display.historyReflog, firstParent, includeAll, sort])

  const load = useCallback(async (request: GitGraphQuery, options: LoadOptions = {}) => {
    if (options.locate === undefined) protectLocateSelection.current = false
    const sequence = ++querySequence.current
    queryController.current?.abort()
    const controller = new AbortController()
    queryController.current = controller
    queryLocate.current = options.locate
    setLoading(true)
    setError(undefined)
    try {
      const result = await read(request, controller.signal)
      if (sequence !== querySequence.current) return
      if (options.locate !== undefined && options.locate !== locateSequence.current) return
      if (!result.ok) throw new Error(result.error.message)
      const next = result.value
      if (options.locate !== undefined) {
        const focus = next.focus
        // The branch may have disappeared while the menu was open. Keep the
        // previous graph and selection instead of presenting an empty filter as
        // a successful locate.
        if (focus === undefined || focus.tip === null || focus.ref !== request.branches?.[0]) {
          setNavigationHint(t('branch.missing'))
          if (document.activeElement === document.body) (branchTrigger.current ?? sectionRef.current)?.focus()
          return
        }
        // Keep the exact text the user typed when Git confirms a pattern still
        // selects the branch. Only a pattern that cannot show this tip is
        // removed, so spacing and comma formatting survive.
        const globText = focus.glob.length > 0 ? branchGlob : ''
        const effective = createRequest(PAGE_SIZE, [focus.ref], globText)
        const sameSelection = selectedRefs.length === 1 && selectedRefs[0] === focus.ref
        const stateChanges = !sameSelection || focusedBranch !== focus.ref
          || branchGlob !== globText || maxCommits !== PAGE_SIZE
        // The Host already returned the filtered history for this effective
        // query. Applying the cleared filters must not start a second read.
        if (stateChanges) skipQuery.current = queryKey(effective)
        loadedPath.current = next.path
        protectLocateSelection.current = true
        setSnapshot(next)
        setFocusedBranch(focus.ref)
        setBranchGlob(globText)
        setMaxCommits(PAGE_SIZE)
        setRefFilter(current => {
          const tip = next.commits.find(commit => commit.hash === focus.tip)
          return tip !== undefined && refMatches(tip, current) ? current : 'all'
        })
        setViewingFile(undefined)
        setComparison(undefined)
        if (!sameSelection) setSelectedRefs([focus.ref])
        setStartup('selected')
        setShowWorkingTree(false)
        setWorkingTreeFile(undefined)
        setSelectedHash(focus.tip)
        pendingScroll.current = focus.tip
        pendingRowFocus.current = focus.tip
        setNavigationHint(undefined)
        return
      }
      applyRead({ kind: 'ok', sequence, value: next })
    } catch (cause: unknown) {
      if (sequence === querySequence.current
        && (options.locate === undefined || options.locate === locateSequence.current)) {
        setError(cause instanceof Error ? cause.message : String(cause))
        if (options.locate === undefined) applyRead({ kind: 'error', sequence })
      }
    } finally {
      if (sequence === querySequence.current) {
        queryLocate.current = undefined
        setLoading(false)
      }
    }
  }, [read, applyRead, createRequest, focusedBranch, branchGlob, maxCommits, selectedRefs, t])

  const refresh = useCallback(() => setReadRevision(current => current + 1), [])
  const waitForRefresh = useCallback(() => new Promise<boolean>(resolve => {
    // A pre-checkout read may still be in flight. Invalidate and abort it
    // before recording the waiter, so it cannot consume the new locate target.
    querySequence.current += 1
    queryController.current?.abort()
    refreshWaiter.current?.(false)
    refreshWaiter.current = resolve
    refresh()
  }), [refresh])
  const remoteControls = useRemoteSettings(remoteOperation, snapshot !== undefined && snapshot.state !== 'not-git',
    readRevision, waitForRefresh, sheet === 'settings')
  const refreshAll = () => { refreshRepositories(); refresh() }

  useLayoutEffect(() => {
    if ((repositoryFocus ?? 0) > 0) repositoryTrigger.current?.focus()
  }, [repositoryFocus])

  useEffect(() => {
    if (unselected) {
      setLoading(false)
      return
    }
    const request = createRequest(maxCommits, selectedRefs, branchGlob)
    const key = queryKey(request)
    if (skipQuery.current !== undefined) {
      if (skipQuery.current === key) {
        skipQuery.current = undefined
        return
      }
      skipQuery.current = undefined
    }
    void load(request)
  }, [load, createRequest, maxCommits, selectedRefs, branchGlob, readRevision, unselected])

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => () => {
    querySequence.current += 1
    queryController.current?.abort()
  }, [read])

  // The page is keyed by session/repository, so this cleanup is the worktree
  // teardown. A read-callback identity change must cancel only the old query and
  // leave an in-flight checkout (and its visible pending state) intact.
  useEffect(() => () => {
    checkoutController.current?.abort()
    checkoutController.current = undefined
    trackingController.current?.abort()
    trackingController.current = undefined
    createController.current?.abort()
    createController.current = undefined
    tagController.current?.abort()
    tagController.current = undefined
    tagPushController.current?.abort()
    tagPushController.current = undefined
    renameController.current?.abort()
    renameController.current = undefined
    pendingCheckout.current = undefined
    finishRefresh(false)
  }, [finishRefresh])

  // Load the uncommitted-changes list when the working-tree panel is opened.
  useEffect(() => {
    if (!showWorkingTree) return
    let cancelled = false
    const controller = new AbortController()
    setWorkingTreeChanges(undefined)
    setWorkingTreeError(undefined)
    void readWorkingTree(controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setWorkingTreeChanges(result.value)
      else setWorkingTreeError(result.error.message)
    }).catch((cause: unknown) => {
      if (!cancelled) setWorkingTreeError(cause instanceof Error ? cause.message : String(cause))
    })
    return () => { cancelled = true; controller.abort() }
  }, [showWorkingTree, readWorkingTree, readRevision])

  // Desktop availability is a real Session Remote answer. A failed/refused
  // answer keeps the always-available internal viewer and hides the external
  // action; it is never inferred from the presence of a browser API.
  useEffect(() => {
    const reader = canOpenReader.current
    if (reader === undefined || snapshot === undefined || snapshot.state === 'not-git') {
      setExternalOpen('unavailable')
      return
    }
    const controller = new AbortController()
    void reader(controller.signal).then(result => {
      if (controller.signal.aborted) return
      setExternalOpen(result.ok && result.value ? 'available' : 'unavailable')
    }).catch(() => {
      if (!controller.signal.aborted) setExternalOpen('unavailable')
    })
    return () => controller.abort()
  }, [snapshot?.path, snapshot?.state, readRevision])

  // Repository metadata is one read per snapshot: it feeds graph tag labels,
  // stash nodes, reachability and both detail panels without per-node Git work.
  useEffect(() => {
    if (unselected) return
    let cancelled = false
    const controller = new AbortController()
    void metadata(controller.signal).then(result => {
      if (cancelled) return
      if (result.ok) setGraphMetadata(result.value)
    }).catch(() => { /* metadata failure is surfaced by the metadata strip */ })
    return () => { cancelled = true; controller.abort() }
  }, [metadata, readRevision, unselected])

  const allCommits = useMemo(() => {
    if (snapshot === undefined) return []
    const loaded = new Set(snapshot.commits.map(commit => commit.hash))
    return [...snapshot.commits, ...locatedRows.filter(commit => !loaded.has(commit.hash))]
  }, [locatedRows, snapshot])
  const visibleCommits = useMemo(() => {
    if (snapshot === undefined) return []
    const located = new Set(locatedRows.map(commit => commit.hash))
    return allCommits.filter(commit =>
      (located.has(commit.hash) || refMatches(commit, refFilter)) && !hiddenHashes.includes(commit.hash))
  }, [allCommits, hiddenHashes, locatedRows, refFilter, snapshot])
  const layout = useMemo(() => layoutGraph(visibleCommits), [visibleCommits])
  const canLoadMore = snapshot !== undefined && snapshot.state === 'ready' && snapshot.hasMore && maxCommits < MAX_COMMITS
  const hasGraphRows = snapshot !== undefined && (visibleCommits.length > 0 || snapshot.workingTree.changed)

  /** A pending locate belongs to one menu action and one repo snapshot only. */
  const invalidateLocate = useCallback(() => {
    locateSequence.current += 1
    pendingRowFocus.current = undefined
    locateController.current?.abort()
    // Only a pending locate is owned by the context-menu generation. Opening a
    // menu must not abort an independent ordinary refresh.
    if (queryLocate.current !== undefined) {
      queryLocate.current = undefined
      queryController.current?.abort()
    }
  }, [])

  /**
   * A user edit to the visible query invalidates the in-flight graph read now,
   * not when the debounce later starts the replacement. The rendered snapshot
   * therefore stays put through the debounce window.
   */
  const cancelGraphRead = useCallback(() => {
    invalidateLocate()
    querySequence.current += 1
    queryController.current?.abort()
    queryController.current = undefined
    queryLocate.current = undefined
    setLoading(false)
  }, [invalidateLocate])

  /** A gesture/menu comparison uses the still-selected commit as its base. */
  const compareWithSelected = (targetHash: string): boolean => {
    if (selectedHash === undefined || selectedHash === targetHash
      || !visibleCommits.some(commit => commit.hash === selectedHash)
      || !visibleCommits.some(commit => commit.hash === targetHash)) return false
    const baseHash = selectedHash
    autoSelected.current = false
    invalidateLocate()
    setViewingFile(undefined)
    setShowWorkingTree(false)
    setWorkingTreeFile(undefined)
    setWorktreeCompareBase(undefined)
    setComparison({ baseHash, targetHash, returnHash: baseHash })
    setSelectedHash(targetHash)
    pendingRowFocus.current = targetHash
    return true
  }

  const compareWithWorkingTree = (baseHash: string) => {
    autoSelected.current = false
    invalidateLocate()
    setComparison(undefined)
    setViewingFile(undefined)
    setShowWorkingTree(false)
    setWorkingTreeFile(undefined)
    setFileSourceView(undefined)
    setWorktreeCurrent(undefined)
    setWorktreeCompareFile(undefined)
    setWorktreeCompareBase(baseHash)
    setSelectedHash(baseHash)
    pendingScroll.current = baseHash
    pendingRowFocus.current = baseHash
  }

  const beginDetailRead = useCallback(() => {
    detailController.current?.abort()
    const controller = new AbortController()
    detailController.current = controller
    return { controller, sequence: ++detailSequence.current }
  }, [])

  const openTagDetail = useCallback((name: string) => {
    const { controller, sequence } = beginDetailRead()
    setTagDetail(undefined)
    setNavigationHint(t('metadata.loading'))
    void metadata(controller.signal).then(result => {
      if (controller.signal.aborted || sequence !== detailSequence.current) return
      if (!result.ok) {
        setNavigationHint(t('metadata.error', { message: result.error.message }))
        return
      }
      setGraphMetadata(result.value)
      const tag = result.value.tags.find(candidate => candidate.name === name)
      if (tag === undefined) {
        setNavigationHint(t('tag.missing', { name }))
        return
      }
      setTagDetail({ tag })
      setSheet(undefined)
      setFileMenu(undefined)
      setNavigationHint(undefined)
    }).catch(cause => {
      if (!controller.signal.aborted && sequence === detailSequence.current) {
        setNavigationHint(t('metadata.error', { message: cause instanceof Error ? cause.message : String(cause) }))
      }
    })
    return true
  }, [beginDetailRead, metadata, t])

  const closeDetail = useCallback(() => {
    detailController.current?.abort()
    detailSequence.current += 1
    setTagDetail(undefined)
  }, [])

  const absoluteRepositoryPath = (root: string, path: string): string => {
    const separator = root.includes('\\') ? '\\' : '/'
    const normalized = path.replace(/[\\/]+/gu, separator)
    return `${root.replace(/[\\/]+$/u, '')}${separator}${normalized}`
  }

  const openFileMenu = useCallback<OpenFileMenu>((change, source, point, scope, fallback) => {
    if (snapshot === undefined) return false
    dismissCommitHover()
    invalidateLocate()
    fileMenuFocus.current = undefined
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setSheet(undefined)
    setFileMenu({ change, source, point, fallback: fallback?.() ?? sectionRef.current, ...scope })
    return true
  }, [dismissCommitHover, invalidateLocate, snapshot])

  const closeFileMenu = useCallback((restoreFocus: boolean) => {
    if (fileMenu === undefined) return
    if (restoreFocus) fileMenuFocus.current = { source: fileMenu.source, fallback: fileMenu.fallback }
    setFileMenu(undefined)
  }, [fileMenu])

  const copyFilePath = async (text: string, name: string, point: FloatingPoint) => {
    const sequence = ++copySequence.current
    let state: CopyState
    try { await navigator.clipboard.writeText(text); state = 'copied' } catch { state = 'failed' }
    if (sequence !== copySequence.current || !mounted.current) return
    setCopyNotice({ state, name, point })
  }

  const runFileMenuAction = (action: 'diff' | 'history' | 'compare-working' | 'open-working' | 'open-external' | 'copy-relative' | 'copy-absolute') => {
    const target = fileMenu
    if (target === undefined || snapshot === undefined) return
    const change = target.change
    const path = change.newPath
    if (action === 'copy-relative') {
      void copyFilePath(path, path, target.point)
      return
    }
    if (action === 'copy-absolute') {
      const absolute = absoluteRepositoryPath(snapshot.path, path)
      void copyFilePath(absolute, absolute, target.point)
      return
    }
    if (action === 'diff') {
      target.openDiff?.()
      return
    }
    if (action === 'open-working') {
      target.review?.mark(true)
      setWorktreeCurrent(path)
      setFileSourceView(undefined)
      setWorktreeCompareFile(undefined)
      return
    }
    if (action === 'history') {
      const deleted = change.type === 'D' && target.baseHash !== undefined
      const hash = deleted ? target.baseHash : target.historyHash ?? target.hash ?? target.baseHash
      const historyPath = deleted
        ? change.oldPath
        : target.historyPath
          ?? (target.historySide === 'old'
            ? change.oldPath
            : target.historySide === 'new'
              ? change.newPath
              : target.baseHash !== undefined && change.type !== 'D' ? change.oldPath : change.newPath)
      if (hash !== undefined) {
        target.review?.mark(true)
        setFileSourceView({ hash, path: historyPath })
        setWorktreeCurrent(undefined)
      }
      return
    }
    if (action === 'compare-working') {
      const base = target.compareBaseHash ?? target.baseHash ?? target.hash
      if (base !== undefined) {
        compareWithWorkingTree(base)
        setWorktreeCompareFile(change)
      }
      return
    }
    if (action === 'open-external') {
      if (externalOpen !== 'available' || openAppReader.current === undefined) {
        setExternalOpenError(t('file.externalUnavailable'))
        return
      }
      target.review?.mark(true)
      const absolute = absoluteRepositoryPath(snapshot.path, path)
      externalController.current?.abort()
      const controller = new AbortController()
      externalController.current = controller
      setExternalOpenError(undefined)
      void openAppReader.current(absolute, controller.signal).then(result => {
        if (controller.signal.aborted) return
        if (!result.ok) setExternalOpenError(t('file.openExternalError', { message: result.error.message }))
      }).catch((cause: unknown) => {
        if (!controller.signal.aborted) setExternalOpenError(t('file.openExternalError', { message: cause instanceof Error ? cause.message : String(cause) }))
      })
    }
  }

  const locateExactHash = useCallback((raw: string, stashSelector?: string) => {
    const hash = raw.trim().toLocaleLowerCase()
    autoSelected.current = false
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u.test(hash)) {
      setNavigationHint(t('find.locateInvalid'))
      return
    }
    cancelGraphRead()
    const controller = new AbortController()
    locateController.current = controller
    const sequence = ++locationSequence.current
    const cached = inspectionCache.current.get(hash)
    const apply = (inspection: GitGraphCommitInspection) => {
      if (controller.signal.aborted || sequence !== locationSequence.current) return
      setComparison(undefined)
      setShowWorkingTree(false)
      setViewingFile(undefined)
      setWorktreeCompareBase(undefined)
      setSheet(undefined)
      setHiddenHashes(current => current.filter(item => item !== hash))
      // A reflog entry outside the loaded page may have no Git decoration.
      // Preserve its kind until the inline card verifies the hash against the reflog.
      setLocatedRows(stashSelector === undefined ? inspection.rows : inspection.rows.map(row => row.hash === hash
        ? { ...row, refs: [...row.refs.filter(ref => ref.kind !== 'stash'), { kind: 'stash', name: stashSelector }] }
        : row))
      locatedHash.current = hash
      setSelectedHash(hash)
      pendingScroll.current = hash
      pendingRowFocus.current = hash
      const displaced = selectedRefs.length > 0 || branchGlob.trim().length > 0 || refFilter !== 'all'
      setNavigationHint(inspection.shallow
        ? t('find.locateShallow')
        : inspection.unreachable
          ? t('find.locateUnreachable')
          : displaced ? t('find.locateFiltered') : undefined)
    }
    if (cached !== undefined) {
      apply(cached)
      return
    }
    void inspectReader.current({ hash, relationsOnly: true }, controller.signal).then(result => {
      if (controller.signal.aborted || sequence !== locationSequence.current) return
      if (!result.ok) {
        setNavigationHint(String(result.error.code) === 'gitGraph/missing-object'
          ? t('find.locateMissing')
          : t('find.locateError', { message: result.error.message }))
        return
      }
      const inspection = result.value.inspection
      if (inspection === undefined) {
        setNavigationHint(t('find.locateError', { message: t('reachability.unknown') }))
        return
      }
      inspectionCache.current.set(hash, inspection)
      apply(inspection)
    }).catch((cause: unknown) => {
      if (controller.signal.aborted || sequence !== locationSequence.current) return
      setNavigationHint(t('find.locateError', { message: cause instanceof Error ? cause.message : String(cause) }))
    })
  }, [branchGlob, cancelGraphRead, refFilter, selectedRefs, t])

  // Only one inline expansion is open at a time (like vscode-git-graph):
  // either the working-tree panel or a commit's details view.
  const selectCommit = (hash: string) => {
    invalidateLocate()
    if (hash === selectedHash) {
      if (autoSelected.current && snapshot?.workingTree.changed === true) {
        // The initial auto-selection is not a user collapse gesture when the
        // worktree row shares the page. Keep details on the first click.
        autoSelected.current = false
        return
      }
      autoSelected.current = false
      setSelectedHash(undefined)
      return
    }
    autoSelected.current = false
    if (viewingFile !== undefined) setViewingFile(undefined)
    setComparison(undefined)
    setShowWorkingTree(false)
    setWorkingTreeFile(undefined)
    setSelectedHash(hash)
  }
  const toggleWorkingTree = () => {
    invalidateLocate()
    setViewingFile(undefined)
    setComparison(undefined)
    setSelectedHash(undefined)
    setShowWorkingTree(current => !current)
  }
  const jumpToParent = (hash: string) => {
    autoSelected.current = false
    invalidateLocate()
    setViewingFile(undefined)
    setComparison(undefined)
    setShowWorkingTree(false)
    setWorkingTreeFile(undefined)
    setSelectedHash(hash)
    pendingScroll.current = hash
    pendingRowFocus.current = hash
  }
  const openStashByHash: OpenStash = hash => {
    closeDetail()
    selectCommit(hash)
  }
  const openStashDetail = (stash: GitGraphStash) => {
    closeDetail()
    if (!visibleCommits.some(commit => commit.hash === stash.hash)) {
      locateExactHash(stash.hash, stash.selector)
    } else if (selectedHash === stash.hash) {
      invalidateLocate()
      revealGraphRow(panelRef.current, stash.hash)?.focus({ preventScroll: true })
    } else {
      jumpToParent(stash.hash)
    }
  }
  const closeComparison = () => {
    const restore = comparison?.returnHash
    setComparison(undefined)
    if (restore !== undefined && restore !== selectedHash) {
      setSelectedHash(restore)
      pendingScroll.current = restore
      pendingRowFocus.current = restore
    }
  }

  /** A pending locate belongs to one menu action and one repo snapshot only. */
  const locateBranch = useCallback((branch: GitGraphBranch) => {
    cancelGraphRead()
    const generation = locateSequence.current
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setSheet(undefined)
    const request = createRequest(PAGE_SIZE, [branchRef(branch)], branchGlob, true)
    void load(request, { locate: generation })
  }, [branchGlob, cancelGraphRead, createRequest, load])

  // Focusing a branch is a read-only navigation: it narrows the query to that
  // exact branch and selects its tip. Nothing is checked out or written.
  const selectBranch = (branch: GitGraphBranch) => {
    autoSelected.current = false
    // Choosing the branch that is already focused changes no state, so nothing
    // would reload; treat the click as an explicit refresh instead of a no-op.
    cancelGraphRead()
    const ref = branchRef(branch)
    const alreadyFocused = selectedRefs.length === 1 && selectedRefs[0] === ref && branchGlob === ''
    setSelectedRefs([ref])
    setStartup('selected')
    setFocusedBranch(ref)
    setBranchGlob('')
    setRefFilter('all')
    setMaxCommits(PAGE_SIZE)
    setViewingFile(undefined)
    setComparison(undefined)
    setShowWorkingTree(false)
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    pendingScroll.current = branch.hash
    setSelectedHash(branch.hash)
    setSheet(undefined)
    if (alreadyFocused && maxCommits === PAGE_SIZE) refresh()
  }
  const clearBranchFocus = () => {
    cancelGraphRead()
    setFocusedBranch(undefined)
    setSelectedRefs([])
    setStartup('all')
    setBranchGlob('')
    setMaxCommits(PAGE_SIZE)
  }
  const toggleBranchFilter = (branch: GitGraphBranch) => {
    const ref = branchRef(branch)
    if (!selectedRefs.includes(ref) && selectedRefs.length >= MAX_BRANCH_FILTER) {
      setNavigationHint(t('branch.filterLimit', { limit: MAX_BRANCH_FILTER }))
      return
    }
    cancelGraphRead()
    setSelectedRefs(current => current.includes(ref) ? current.filter(item => item !== ref) : [...current, ref])
    setStartup('selected')
    setFocusedBranch(undefined)
    setBranchGlob('')
    setMaxCommits(PAGE_SIZE)
    setViewingFile(undefined)
    setComparison(undefined)
  }
  const applyPreset = (preset: GitGraphBranchPreset) => {
    if (preset.glob.trim().length === 0) return
    cancelGraphRead()
    setSelectedRefs([])
    setFocusedBranch(undefined)
    setStartup('selected')
    setBranchGlob(preset.glob)
    setMaxCommits(PAGE_SIZE)
    setViewingFile(undefined)
    setComparison(undefined)
    setSheet(undefined)
  }
  const savePreset = (name: string): string | undefined => {
    const trimmed = name.trim()
    if (trimmed.length === 0 || trimmed.length > 60 || branchGlob.trim().length === 0) {
      return t('filter.presetInvalid')
    }
    setPresets(current => [...current.filter(preset => preset.name !== trimmed), { name: trimmed, glob: branchGlob.trim() }])
    return undefined
  }
  const resolveBranch = useCallback((candidate: GitGraphBranch): GitGraphBranch | undefined =>
    snapshot?.branches.find(item => branchRef(item) === branchRef(candidate) && item.hash === candidate.hash), [snapshot])

  const canCheckout = useCallback((candidate: GitGraphBranch): boolean => {
    const branch = resolveBranch(candidate)
    return branch !== undefined && branch.kind === 'local' && !branch.isCurrent
      && localBranchNameFromRef(branchRef(branch)) !== null
  }, [resolveBranch])

  const canTrack = useCallback((candidate: GitGraphBranch): boolean => {
    const branch = resolveBranch(candidate)
    const name = branch === undefined ? null : remoteTrackingNameFromRef(branchRef(branch))
    return branch !== undefined && branch.kind === 'remote' && name !== null
      && snapshot?.remotes.some(remote => name.startsWith(remote + '/')) === true
  }, [resolveBranch, snapshot?.remotes])

  const canRenameBranch = useCallback((candidate: GitGraphBranch): boolean => {
    const branch = resolveBranch(candidate)
    return branch !== undefined && branch.kind === 'local'
      && localBranchNameFromRef(branchRef(branch)) !== null
  }, [resolveBranch])

  // The dialog shows a readable repository name while retaining the exact
  // repository id and canonical snapshot path for the confirmation request.
  const createTargetLabel = useMemo(() => {
    const selected = listedRepositories(repositories).find(entry => entry.id === repository)
    if (selected !== undefined) return repositoryTriggerLabel(selected)
    if (repository === null) return repositoryName(repositories?.main ?? snapshot?.path ?? '') || t('repository.none')
    return repository.startsWith('sub:') || repository.startsWith('ws:') ? repository.slice(3) : repository
  }, [repositories, repository, snapshot?.path, t])

  const openBranchMenu = useCallback<OpenBranchMenu>((candidate, source, point, fallback) => {
    // Keep the clicked label for copying, but bind operations to Git's verified target.
    const direct = resolveBranch(candidate)
    const branch = direct ?? (candidate.kind === 'remote' ? snapshot?.branches.find(item =>
      item.kind === 'remote' && item.hash === candidate.hash && item.aliases?.includes(candidate.name)) : undefined)
    if (branch === undefined) return false
    dismissCommitHover()
    invalidateLocate()
    menuFocus.current = undefined
    setCommitMenu(undefined)
    setFileMenu(undefined)
    setTagMenu(undefined)
    setTrackingDialog(undefined)
    setBranchMenu({ branch, ...(!direct ? { aliasName: candidate.name } : {}), source, point, fallback: fallback?.() ?? branchTrigger.current ?? sectionRef.current })
    return true
  }, [dismissCommitHover, invalidateLocate, resolveBranch, snapshot])
  const closeBranchMenu = useCallback((restoreFocus: boolean) => {
    if (branchMenu === undefined) return
    if (restoreFocus) menuFocus.current = { source: branchMenu.source, fallback: branchMenu.fallback }
    setBranchMenu(undefined)
  }, [branchMenu])
  const focusBranchFromMenu = () => {
    const target = branchMenu?.branch
    if (target !== undefined) locateBranch(target)
  }
  const copyBranchName = async () => {
    const target = branchMenu
    if (target === undefined) return
    const sequence = ++copySequence.current
    let state: CopyState
    const name = target.aliasName ?? target.branch.name
    try {
      await navigator.clipboard.writeText(name)
      state = 'copied'
    } catch {
      state = 'failed'
    }
    if (sequence !== copySequence.current || !mounted.current) return
    setCopyNotice({ state, name, point: target.point })
  }

  const openCommitMenu = useCallback((commit: GitGraphCommit, source: HTMLElement | SVGElement, point: FloatingPoint,
    fallback?: () => HTMLElement | null) => {
    const exact = snapshot?.commits.find(item => item.hash === commit.hash)
    if (exact === undefined) return false
    dismissCommitHover()
    invalidateLocate()
    commitMenuFocus.current = undefined
    setBranchMenu(undefined)
    setFileMenu(undefined)
    setTagMenu(undefined)
    setSheet(undefined)
    setCommitMenu({ commit: exact, source, point, fallback: fallback?.() ?? sectionRef.current })
    return true
  }, [dismissCommitHover, invalidateLocate, snapshot])
  const closeCommitMenu = useCallback((restoreFocus: boolean) => {
    if (commitMenu === undefined) return
    if (restoreFocus) commitMenuFocus.current = { source: commitMenu.source, fallback: commitMenu.fallback }
    setCommitMenu(undefined)
  }, [commitMenu])

  const openTagMenu = useCallback<OpenTagMenu>((name, commitHash, source, point, fallback) => {
    if (snapshot === undefined || snapshot.state !== 'ready'
      || tagDialog !== undefined || tagPushDialog !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined) return false
    const tag = graphMetadata?.tags.find(candidate =>
      candidate.name === name && candidate.targetHash === commitHash)
    if (tag === undefined) return false
    dismissCommitHover()
    invalidateLocate()
    tagMenuFocus.current = undefined
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setFileMenu(undefined)
    setSheet(undefined)
    setTagMenu({
      tag,
      source,
      point,
      fallback: fallback?.() ?? sectionRef.current,
    })
    return true
  }, [dismissCommitHover, graphMetadata?.tags, invalidateLocate, snapshot, tagDialog, tagPushDialog])

  const closeTagMenu = useCallback((restoreFocus: boolean) => {
    if (tagMenu === undefined) return
    if (restoreFocus) tagMenuFocus.current = { source: tagMenu.source, fallback: tagMenu.fallback }
    setTagMenu(undefined)
  }, [tagMenu])

  const openTagAction = useCallback((menu: TagMenuState, action: TagDialogAction) => {
    if (snapshot === undefined || snapshot.state !== 'ready'
      || tagDialog !== undefined || tagPushDialog !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined) return
    const config = graphMetadata?.config
    setTagPushResults(undefined)
    setTagPushError(undefined)
    setTagPushDialog({
      action,
      tag: menu.tag,
      repository,
      repositoryPath: snapshot.path,
      repositoryLabel: createTargetLabel,
      remotes: snapshot.remotes,
      defaultRemote: defaultPushRemote(snapshot.remotes, config?.pushDefault ?? null),
      source: menu.source,
      fallback: menu.fallback,
    })
  }, [createTargetLabel, graphMetadata?.config, repository, snapshot, tagDialog, tagPushDialog])

  const closeTagPush = useCallback((restoreFocus: boolean) => {
    if (tagPushDialog === undefined) return
    if (restoreFocus) tagPushFocus.current = { source: tagPushDialog.source, fallback: tagPushDialog.fallback }
    setTagPushDialog(undefined)
    setTagPushError(undefined)
    setTagPushResults(undefined)
  }, [tagPushDialog])

  const runTagPush = useCallback((request: GitGraphPushTagRequest) => {
    if (tagPushController.current !== undefined || tagController.current !== undefined
      || checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || renameController.current !== undefined) return
    const dialog = tagPushDialog
    if (dialog === undefined) return
    if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
      || request.ref !== `refs/tags/${dialog.tag.name}` || request.objectHash !== dialog.tag.objectHash
      || request.remotes.some(remote => !dialog.remotes.includes(remote))) return
    const controller = new AbortController()
    tagPushController.current = controller
    setTagPushPending(true)
    setTagPushError(undefined)
    setTagPushResults(undefined)
    invalidateLocate()
    setSheet(undefined)
    void (async () => {
      try {
        if (pushTag === undefined) throw new Error('当前视图不支持推送 Tag')
        const result = await pushTag(request, controller.signal)
        if (controller.signal.aborted || tagPushController.current !== controller) return
        if (!result.ok) throw result.error
        setTagPushResults(result.value.remotes)
        if (result.value.remotes.every(remote => remote.ok)) {
          closeTagPush(true)
          setTagPushNotice({ name: result.value.name, remotes: result.value.remotes })
          // No local ref changed. Refresh asynchronously so the next confirmed
          // action is not blocked behind a graph read.
          refresh()
        } else {
          await waitForRefresh()
        }
      } catch (cause: unknown) {
        if (controller.signal.aborted || tagPushController.current !== controller) return
        setTagPushError(cause instanceof Error ? cause.message : String(cause))
      } finally {
        if (tagPushController.current === controller) {
          tagPushController.current = undefined
          setTagPushPending(false)
        }
      }
    })()
  }, [closeTagPush, invalidateLocate, pushTag, refresh, repository, snapshot?.path, tagPushDialog, waitForRefresh])
  const runTagAction = async (selection: { action: 'delete'; remote: string | null } | { action: 'archive'; format: 'zip' | 'tar' }) => {
    const dialog = tagPushDialog
    if (!dialog || dialog.action !== selection.action || dialog.repository !== repository
      || dialog.repositoryPath !== snapshot?.path || tagPushController.current) return
    const target = { ref: 'refs/tags/' + dialog.tag.name, objectHash: dialog.tag.objectHash }
    const controller = new AbortController()
    tagPushController.current = controller
    setTagPushPending(true)
    setTagPushError(undefined)
    try {
      if (selection.action === 'delete') {
        if (!deleteTag) throw new Error(t('tag.deleteMenu'))
        const result = await deleteTag({ ...target, remote: selection.remote }, controller.signal)
        if (!result.ok) throw result.error
        controller.signal.throwIfAborted()
        setTagDetail(undefined)
        refresh()
      } else {
        if (!archiveTag) throw new Error(t('tag.archiveMenu'))
        const result = await archiveTag({ ...target, format: selection.format }, controller.signal)
        if (!result.ok) throw result.error
        controller.signal.throwIfAborted()
        const bytes = Uint8Array.from(atob(result.value.base64), char => char.charCodeAt(0))
        const url = URL.createObjectURL(new Blob([bytes], { type: selection.format === 'zip' ? 'application/zip' : 'application/x-tar' }))
        const link = document.createElement('a')
        link.href = url
        link.download = dialog.tag.name.replace(/[/\\:*?"<>|]/gu, '-') + '.' + selection.format
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      closeTagPush(true)
    } catch (error) {
      if (!controller.signal.aborted) setTagPushError(error instanceof Error ? error.message : String(error))
    } finally {
      if (tagPushController.current === controller) {
        tagPushController.current = undefined
        setTagPushPending(false)
      }
    }
  }
  const copyCommitText = async (text: string) => {
    const sequence = ++copySequence.current
    try { await navigator.clipboard.writeText(text) } catch { /* Copy failure leaves the graph unchanged. */ }
    // A stale clipboard completion must not close or move a newer menu.
    if (sequence !== copySequence.current || !mounted.current) return
  }
  const runCommitMenuCompare = () => {
    const target = commitMenu?.commit.hash
    if (target !== undefined) compareWithSelected(target)
  }

  const runCheckout = useCallback((candidate: GitGraphBranch | string) => {
    // This ref is set before the first await, so a double-click's two click
    // events and its dblclick cannot submit more than one write request.
    if (checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined) return
    const branch = typeof candidate === 'string' ? undefined : resolveBranch(candidate)
    const hash = typeof candidate === 'string' ? candidate : undefined
    if (!hash && (!branch || branch.kind !== 'local' || branch.isCurrent || !localBranchNameFromRef(branchRef(branch)))) return
    if (hash && !checkoutCommit) return
    setDetaching(hash !== undefined)
    const controller = new AbortController()
    checkoutController.current = controller
    pendingCheckout.current = undefined
    setCheckoutPending(branch?.name ?? hash)
    setCheckoutError(undefined)
    setCheckoutReadFailed(false)
    setCheckoutNotice(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    invalidateLocate()
    setSheet(undefined)
    void (async () => {
      try {
        let notice: CheckoutNotice | undefined
        if (branch) {
          const result = await checkout({ ref: branchRef(branch) }, controller.signal)
          if (controller.signal.aborted || checkoutController.current !== controller) return
          if (!result.ok) throw result.error
          pendingCheckout.current = { head: result.value.head, ref: result.value.ref, attempts: 0 }
          notice = result.value
        } else if (checkoutCommit && hash) {
          const result = await checkoutCommit({ hash }, controller.signal)
          if (controller.signal.aborted || checkoutController.current !== controller) return
          if (!result.ok) throw result.error
          pendingCheckout.current = { head: result.value.hash, ref: null, attempts: 0 }
        }
        const refreshed = await waitForRefresh()
        if (controller.signal.aborted || checkoutController.current !== controller) return
        if (refreshed) setCheckoutNotice(notice)
        else setCheckoutReadFailed(true)
      } catch (cause: unknown) {
        if (controller.signal.aborted || checkoutController.current !== controller) return
        // A failed write still has an uncertain or rejected final state; always
        // re-read it. The success notice is only set from a verified result.
        pendingCheckout.current = undefined
        setCheckoutError(cause instanceof Error ? cause.message : String(cause))
        await waitForRefresh() // final-state reread; failure notice remains authoritative
      } finally {
        if (checkoutController.current === controller) {
          checkoutController.current = undefined
          setCheckoutPending(undefined)
        }
      }
    })()
  }, [checkout, checkoutCommit, invalidateLocate, resolveBranch, waitForRefresh])

  const checkoutFromMenu = () => {
    const target = branchMenu?.branch
    if (target === undefined || checkoutPending !== undefined) return
    closeBranchMenu(true)
    runCheckout(target)
  }

  const openTrackingCheckout = useCallback((candidate: GitGraphBranch, source: HTMLElement | SVGElement,
    fallback?: () => HTMLElement | null) => {
    if (checkoutPending !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined) return
    if (!canTrack(candidate)) return
    const branch = resolveBranch(candidate)
    if (branch === undefined) return
    invalidateLocate()
    trackingFocus.current = undefined
    setTrackingError(undefined)
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setSheet(undefined)
    setTrackingDialog({ branch, source, fallback: fallback?.() ?? branchTrigger.current ?? sectionRef.current })
  }, [canTrack, checkoutPending, invalidateLocate, resolveBranch])

  const closeTrackingDialog = useCallback((restoreFocus: boolean) => {
    if (trackingDialog === undefined) return
    if (restoreFocus) trackingFocus.current = { source: trackingDialog.source, fallback: trackingDialog.fallback }
    setTrackingDialog(undefined)
    setTrackingError(undefined)
  }, [trackingDialog])

  const runTrackingCheckout = useCallback((request: GitGraphTrackingCheckoutRequest) => {
    if (trackingController.current !== undefined || checkoutController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined) return
    const controller = new AbortController()
    trackingController.current = controller
    setTrackingPending(true)
    setTrackingError(undefined)
    setCheckoutReadFailed(false)
    setCheckoutNotice(undefined)
    setCheckoutError(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    invalidateLocate()
    void (async () => {
      try {
        if (trackingCheckout === undefined) throw new Error('当前视图不支持远端跟踪检出')
        const result = await trackingCheckout(request, controller.signal)
        if (controller.signal.aborted || trackingController.current !== controller) return
        if (!result.ok) throw result.error
        pendingCheckout.current = { head: result.value.head, ref: `refs/heads/${result.value.branch}`, attempts: 0 }
        const refreshed = await waitForRefresh()
        if (controller.signal.aborted || trackingController.current !== controller) return
        closeTrackingDialog(true)
        if (refreshed) {
          setCheckoutNotice({
            branch: result.value.branch,
            head: result.value.head,
            alreadyCurrent: result.value.alreadyCurrent,
            upstream: result.value.upstream,
            created: result.value.created,
          })
        } else {
          setCheckoutReadFailed(true)
        }
      } catch (cause: unknown) {
        if (controller.signal.aborted || trackingController.current !== controller) return
        // The dialog stays open with the real reason so the user can choose an
        // existing branch or a different name; the graph still re-reads Git.
        pendingCheckout.current = undefined
        setTrackingError(cause instanceof Error ? cause.message : String(cause))
        await waitForRefresh()
      } finally {
        if (trackingController.current === controller) {
          trackingController.current = undefined
          setTrackingPending(false)
        }
      }
    })()
  }, [closeTrackingDialog, invalidateLocate, trackingCheckout, waitForRefresh])

  const openCreateBranch = useCallback((commit: GitGraphCommit, source: HTMLElement | SVGElement,
    fallback?: () => HTMLElement | null) => {
    if (checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined || createPending) return
    const exact = snapshot?.commits.find(item => item.hash === commit.hash)
    if (exact === undefined || snapshot === undefined || snapshot.state !== 'ready') return
    invalidateLocate()
    createFocus.current = undefined
    setCreateError(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setTagMenu(undefined)
    setTrackingDialog(undefined)
    setSheet(undefined)
    setCreateDialog({
      commit: exact,
      repository,
      repositoryPath: snapshot.path,
      repositoryLabel: createTargetLabel,
      source,
      fallback: fallback?.() ?? sectionRef.current,
    })
  }, [createPending, createTargetLabel, invalidateLocate, repository, snapshot])

  const closeCreateDialog = useCallback((restoreFocus: boolean) => {
    if (createDialog === undefined) return
    if (restoreFocus) createFocus.current = { source: createDialog.source, fallback: createDialog.fallback }
    setCreateDialog(undefined)
    setCreateError(undefined)
  }, [createDialog])

  const runCreateBranch = useCallback((request: GitGraphCreateBranchRequest) => {
    if (createController.current !== undefined || checkoutController.current !== undefined
      || trackingController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined) return
    const dialog = createDialog
    if (dialog === undefined) return
    // The confirmation is bound to the snapshot that produced its commit. A
    // changed session repository must never receive this stale callback.
    if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
      || request.commitHash !== dialog.commit.hash) return
    const controller = new AbortController()
    createController.current = controller
    setCreatePending(true)
    setCreateError(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    setCheckoutError(undefined)
    setCheckoutReadFailed(false)
    setCheckoutNotice(undefined)
    invalidateLocate()
    setSheet(undefined)
    void (async () => {
      try {
        if (createBranch === undefined) throw new Error('当前视图不支持创建分支')
        const result = await createBranch(request, controller.signal)
        if (controller.signal.aborted || createController.current !== controller) return
        if (!result.ok) throw result.error
        if (request.checkout) {
          pendingCheckout.current = {
            head: result.value.head ?? result.value.commitHash,
            ref: result.value.ref,
            attempts: 0,
          }
        } else {
          pendingCheckout.current = undefined
        }
        const refreshed = await waitForRefresh()
        if (controller.signal.aborted || createController.current !== controller) return
        closeCreateDialog(true)
        if (refreshed) {
          setCreateNotice({
            branch: result.value.branch,
            tip: result.value.commitHash,
            head: result.value.head,
            checkedOut: result.value.checkedOut,
          })
        } else {
          setCreateReadFailed(true)
        }
      } catch (cause: unknown) {
        if (controller.signal.aborted || createController.current !== controller) return
        // Keep the same confirmation open with the typed name and checkout
        // choice; a collision asks for a new name rather than replacing a ref.
        pendingCheckout.current = undefined
        setCreateError(cause instanceof Error ? cause.message : String(cause))
        await waitForRefresh()
      } finally {
        if (createController.current === controller) {
          createController.current = undefined
          setCreatePending(false)
        }
      }
    })()
  }, [closeCreateDialog, createBranch, createDialog, invalidateLocate, repository, snapshot?.path, waitForRefresh])

  const openAddTag = useCallback((commit: GitGraphCommit, source: HTMLElement | SVGElement,
    fallback?: () => HTMLElement | null) => {
    if (checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined || tagPending) return
    const exact = snapshot?.commits.find(item => item.hash === commit.hash)
    if (exact === undefined || snapshot === undefined || snapshot.state !== 'ready') return
    invalidateLocate()
    tagFocus.current = undefined
    setTagError(undefined)
    setTagNotice(undefined)
    setTagReadFailed(false)
    setTagCollision(undefined)
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setTagMenu(undefined)
    setTrackingDialog(undefined)
    setCreateDialog(undefined)
    setRenameDialog(undefined)
    setSheet(undefined)
    const latestTagged = [...snapshot.commits]
      .filter(item => item.refs.some(ref => ref.kind === 'tag'))
      .sort((left, right) => right.committerDate.localeCompare(left.committerDate))[0]
    setTagDialog({
      commit: exact,
      repository,
      repositoryPath: snapshot.path,
      repositoryLabel: createTargetLabel,
      remotes: snapshot.remotes,
      config: graphMetadata?.config ?? {
        dialogAddTagPushToRemote: false,
        dialogAddTagType: 'annotated',
        signTags: false,
        pushDefault: null,
      },
      recentTags: latestTagged?.refs.filter(ref => ref.kind === 'tag').map(ref => ref.name) ?? [],
      source,
      fallback: fallback?.() ?? sectionRef.current,
    })
  }, [createTargetLabel, graphMetadata?.config, invalidateLocate, repository, snapshot, tagPending])

  const closeAddTag = useCallback((restoreFocus: boolean) => {
    if (tagDialog === undefined) return
    if (restoreFocus) tagFocus.current = { source: tagDialog.source, fallback: tagDialog.fallback }
    setTagDialog(undefined)
    setTagError(undefined)
    setTagCollision(undefined)
  }, [tagDialog])

  const runAddTag = useCallback((request: GitGraphAddTagRequest, pushRemote: string | null) => {
    if (tagController.current !== undefined || tagPushController.current !== undefined
      || checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || renameController.current !== undefined) return
    const dialog = tagDialog
    if (dialog === undefined) return
    if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
      || request.commitHash !== dialog.commit.hash) return
    const controller = new AbortController()
    tagController.current = controller
    setTagPending(true)
    setTagError(undefined)
    setTagNotice(undefined)
    setTagReadFailed(false)
    setCheckoutError(undefined)
    setCheckoutReadFailed(false)
    setCheckoutNotice(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    invalidateLocate()
    setSheet(undefined)
    void (async () => {
      try {
        if (addTag === undefined) throw new Error('当前视图不支持新建 Tag')
        const result = await addTag(request, controller.signal)
        if (controller.signal.aborted || tagController.current !== controller) return
        if (!result.ok) {
          const code = remoteErrorCode(result.error)
          if (code === 'gitGraph/tag-exists' && request.force !== true) {
            const fresh = await metadata(controller.signal)
            if (controller.signal.aborted || tagController.current !== controller) return
            const tag = fresh.ok ? fresh.value.tags.find(candidate => candidate.name === request.tagName) : undefined
            if (tag !== undefined) {
              setTagCollision({ request, pushRemote, tag })
              setTagError(undefined)
              return
            }
          }
          if (code === 'gitGraph/tag-moved' && request.force === true) {
            const fresh = await metadata(controller.signal).catch(() => undefined)
            if (controller.signal.aborted || tagController.current !== controller) return
            const tag = fresh?.ok === true
              ? fresh.value.tags.find(candidate => candidate.name === request.tagName) : undefined
            if (tag !== undefined) {
              setTagCollision(current => current === undefined ? current : { ...current, tag })
            }
            setTagError(result.error.message)
            await waitForRefresh()
            return
          }
          throw result.error
        }
        setTagCollision(undefined)
        // The add result above is already a Git read-back. A configured push
        // starts from that exact object; the graph refresh happens after the
        // dialog closes so a slow metadata read cannot hold the confirmation.
        let refreshed = true
        if (pushRemote === null) {
          refreshed = await waitForRefresh()
          if (controller.signal.aborted || tagController.current !== controller) return
        }
        let push: AddTagNotice['push']
        if (pushRemote !== null) {
          try {
            if (pushTag === undefined) throw new Error('当前视图不支持推送 Tag')
            const pushed = await pushTag({
              ref: result.value.ref,
              objectHash: result.value.objectHash,
              remotes: [pushRemote],
            }, controller.signal)
            if (!pushed.ok) throw pushed.error
            push = { localCreated: true, remotes: pushed.value.remotes }
          } catch (cause: unknown) {
            const reason = cause instanceof Error ? cause.message : String(cause)
            push = { localCreated: true, remotes: [{ remote: pushRemote, ok: false, reason }] }
          }
          if (controller.signal.aborted || tagController.current !== controller) return
        }
        closeAddTag(true)
        setTagNotice({
          name: result.value.name,
          targetHash: result.value.targetHash,
          annotated: result.value.annotated,
          ...(push === undefined ? {} : { push }),
        })
        if (pushRemote !== null) {
          // Local creation already succeeded. Surface the result immediately,
          // then refresh the actual graph and metadata in the background.
          refresh()
        } else if (!refreshed) {
          setTagReadFailed(true)
        }
      } catch (cause: unknown) {
        if (controller.signal.aborted || tagController.current !== controller) return
        // Keep the same dialog and its exact name/message so a collision can be
        // corrected without losing input.
        setTagError(cause instanceof Error ? cause.message : String(cause))
        await waitForRefresh()
      } finally {
        if (tagController.current === controller) {
          tagController.current = undefined
          setTagPending(false)
        }
      }
    })()
  }, [addTag, closeAddTag, invalidateLocate, metadata, pushTag, refresh, repository, snapshot?.path, tagDialog, waitForRefresh])

  const overwriteTag = useCallback((pushRemote: string | null) => {
    const collision = tagCollision
    if (collision === undefined || tagController.current !== undefined || tagPushController.current !== undefined) return
    // Bind the replacement to the object Git reported when the confirmation
    // opened. The Host rechecks it and rejects a stale or non-tag target.
    runAddTag({
      ...collision.request,
      force: true,
      expectedObjectHash: collision.tag.objectHash,
    }, pushRemote)
  }, [runAddTag, tagCollision])

  const renameCollidingTag = useCallback(() => {
    setTagCollision(undefined)
    setTagError(undefined)
  }, [])

  const openRenameBranch = useCallback((candidate: GitGraphBranch, source: HTMLElement | SVGElement,
    fallback?: () => HTMLElement | null) => {
    if (checkoutController.current !== undefined || trackingController.current !== undefined
      || createController.current !== undefined || tagController.current !== undefined
      || tagPushController.current !== undefined || renameController.current !== undefined || renamePending) return
    const branch = resolveBranch(candidate)
    if (branch === undefined || branch.kind !== 'local' || snapshot === undefined || snapshot.state !== 'ready'
      || localBranchNameFromRef(branchRef(branch)) === null) return
    invalidateLocate()
    renameFocus.current = undefined
    setRenameError(undefined)
    setRenameNotice(undefined)
    setRenameReadFailed(false)
    setBranchMenu(undefined)
    setCommitMenu(undefined)
    setTagMenu(undefined)
    setTrackingDialog(undefined)
    setCreateDialog(undefined)
    setTagDialog(undefined)
    setSheet(undefined)
    setRenameDialog({
      branch,
      ref: branchRef(branch),
      tip: branch.hash,
      repository,
      repositoryPath: snapshot.path,
      repositoryLabel: createTargetLabel,
      source,
      fallback: fallback?.() ?? sectionRef.current,
    })
  }, [createTargetLabel, invalidateLocate, renamePending, repository, resolveBranch, snapshot])

  const closeRenameBranch = useCallback((restoreFocus: boolean) => {
    if (renameDialog === undefined) return
    if (restoreFocus) renameFocus.current = { source: renameDialog.source, fallback: renameDialog.fallback }
    setRenameDialog(undefined)
    setRenameError(undefined)
  }, [renameDialog])

  const runRenameBranch = useCallback((request: GitGraphRenameBranchRequest) => {
    if (renameController.current !== undefined || checkoutController.current !== undefined
      || trackingController.current !== undefined || createController.current !== undefined
      || tagController.current !== undefined || tagPushController.current !== undefined) return
    const dialog = renameDialog
    if (dialog === undefined) return
    if (dialog.repository !== repository || dialog.repositoryPath !== snapshot?.path
      || request.ref !== dialog.ref || request.expectedHash !== dialog.tip) return
    const controller = new AbortController()
    renameController.current = controller
    setRenamePending(true)
    setRenameError(undefined)
    setRenameNotice(undefined)
    setRenameReadFailed(false)
    setCheckoutError(undefined)
    setCheckoutReadFailed(false)
    setCheckoutNotice(undefined)
    setCreateNotice(undefined)
    setCreateReadFailed(false)
    invalidateLocate()
    setSheet(undefined)
    void (async () => {
      try {
        if (renameBranch === undefined) throw new Error('当前视图不支持重命名分支')
        const result = await renameBranch(request, controller.signal)
        if (controller.signal.aborted || renameController.current !== controller) return
        if (!result.ok) throw result.error
        // Move the current filter/focus to the identity Git created before the
        // refresh, otherwise the old ref is pruned and its history disappears.
        setSelectedRefs(current => current.map(ref => ref === dialog.ref ? result.value.ref : ref))
        setFocusedBranch(current => current === dialog.ref ? result.value.ref : current)
        const refreshed = await waitForRefresh()
        if (controller.signal.aborted || renameController.current !== controller) return
        closeRenameBranch(true)
        if (refreshed) {
          setRenameNotice({
            oldRef: result.value.oldRef,
            ref: result.value.ref,
            branch: result.value.branch,
            tip: result.value.commitHash,
            head: result.value.head,
          })
        } else {
          setRenameReadFailed(true)
        }
      } catch (cause: unknown) {
        if (controller.signal.aborted || renameController.current !== controller) return
        setRenameError(cause instanceof Error ? cause.message : String(cause))
        await waitForRefresh()
      } finally {
        if (renameController.current === controller) {
          renameController.current = undefined
          setRenamePending(false)
        }
      }
    })()
  }, [closeRenameBranch, invalidateLocate, renameBranch, renameDialog, repository, snapshot?.path, waitForRefresh])

  const trackingActions = useMemo(() => ({ canTrack, open: openTrackingCheckout }), [canTrack, openTrackingCheckout])
  const checkoutActions = useMemo(() => ({ canCheckout, checkout: runCheckout }), [canCheckout, runCheckout])

  useEffect(() => {
    if (copyNotice === undefined) return undefined
    const timer = setTimeout(() => setCopyNotice(undefined), 2500)
    return () => clearTimeout(timer)
  }, [copyNotice])

  useLayoutEffect(() => {
    if (branchMenu !== undefined) return
    const pending = menuFocus.current
    if (pending === undefined) return
    menuFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    target?.focus()
  }, [branchMenu])

  useLayoutEffect(() => {
    if (commitMenu !== undefined) return
    const pending = commitMenuFocus.current
    if (pending === undefined) return
    commitMenuFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [commitMenu])

  useLayoutEffect(() => {
    if (fileMenu !== undefined) return
    const pending = fileMenuFocus.current
    if (pending === undefined) return
    fileMenuFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback : sectionRef.current
    target?.focus()
  }, [fileMenu])

  useEffect(() => {
    if (fileMenu === undefined) return
    if (!fileMenu.source.isConnected) closeFileMenu(true)
  }, [closeFileMenu, fileMenu, snapshot])

  useLayoutEffect(() => {
    if (trackingDialog !== undefined) return
    const pending = trackingFocus.current
    if (pending === undefined) return
    trackingFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [trackingDialog])

  useLayoutEffect(() => {
    if (createDialog !== undefined) return
    const pending = createFocus.current
    if (pending === undefined) return
    createFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [createDialog])

  useLayoutEffect(() => {
    if (tagDialog !== undefined) return
    const pending = tagFocus.current
    if (pending === undefined) return
    tagFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [tagDialog])

  useLayoutEffect(() => {
    if (tagMenu !== undefined) return
    const pending = tagMenuFocus.current
    if (pending === undefined) return
    tagMenuFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [tagMenu])

  useLayoutEffect(() => {
    if (tagPushDialog !== undefined) return
    const pending = tagPushFocus.current
    if (pending === undefined) return
    tagPushFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [tagPushDialog])

  useLayoutEffect(() => {
    if (renameDialog !== undefined) return
    const pending = renameFocus.current
    if (pending === undefined) return
    renameFocus.current = undefined
    const target = pending.source.isConnected ? pending.source
      : pending.fallback?.isConnected === true ? pending.fallback
        : sectionRef.current
    ;(target as Element & { focus?: () => void } | null)?.focus?.()
  }, [renameDialog])

  // A confirmation belongs to the snapshot/repository that opened it. This is
  // a defensive barrier in addition to the page remount and abort-on-unmount.
  useEffect(() => {
    if (createDialog === undefined || snapshot === undefined || snapshot.path === createDialog.repositoryPath) return
    createController.current?.abort()
    createController.current = undefined
    setCreatePending(false)
    setCreateDialog(undefined)
    setCreateError(undefined)
  }, [createDialog, snapshot?.path])

  useEffect(() => {
    if (tagDialog === undefined) return
    if (snapshot !== undefined && snapshot.path === tagDialog.repositoryPath && repository === tagDialog.repository) return
    tagController.current?.abort()
    tagController.current = undefined
    setTagPending(false)
    setTagDialog(undefined)
    setTagCollision(undefined)
    setTagError(undefined)
  }, [repository, snapshot?.path, tagDialog])

  useEffect(() => {
    if (tagPushDialog === undefined) return
    if (snapshot !== undefined && snapshot.path === tagPushDialog.repositoryPath && repository === tagPushDialog.repository) return
    tagPushController.current?.abort()
    tagPushController.current = undefined
    setTagPushPending(false)
    setTagPushDialog(undefined)
    setTagPushError(undefined)
    setTagPushResults(undefined)
  }, [repository, snapshot?.path, tagPushDialog])

  // A tag menu belongs to one exact label and object. Close it if a refresh has
  // moved, removed or retyped that object instead of acting on stale metadata.
  useEffect(() => {
    if (tagMenu === undefined) return
    if (!tagMenu.source.isConnected) {
      closeTagMenu(true)
      return
    }
    const current = graphMetadata?.tags.find(tag => tag.name === tagMenu.tag.name)
    if (current === undefined || current.objectHash !== tagMenu.tag.objectHash) closeTagMenu(true)
  }, [closeTagMenu, graphMetadata?.tags, tagMenu])

  useEffect(() => {
    if (renameDialog === undefined) return
    if (snapshot !== undefined && snapshot.path === renameDialog.repositoryPath && repository === renameDialog.repository) return
    renameController.current?.abort()
    renameController.current = undefined
    setRenamePending(false)
    setRenameDialog(undefined)
    setRenameError(undefined)
  }, [renameDialog, repository, snapshot?.path])

  // A refresh or filter result can remove or move the branch while the menu is
  // open. Close on that snapshot change rather than acting on the stale target.
  useEffect(() => {
    if (branchMenu === undefined) return
    if (!branchMenu.source.isConnected) {
      closeBranchMenu(true)
      return
    }
    const current = snapshot?.branches.find(branch => branchRef(branch) === branchRef(branchMenu.branch))
    if (current === undefined || current.hash !== branchMenu.branch.hash || current.isCurrent !== branchMenu.branch.isCurrent
      || (branchMenu.aliasName !== undefined && !current.aliases?.includes(branchMenu.aliasName))) {
      closeBranchMenu(true)
    }
  }, [branchMenu, closeBranchMenu, snapshot])

  useEffect(() => {
    if (commitMenu === undefined) return
    if (!commitMenu.source.isConnected
      || snapshot?.commits.every(commit => commit.hash !== commitMenu.commit.hash)) {
      closeCommitMenu(true)
    }
  }, [commitMenu, closeCommitMenu, snapshot])

  // The badge counts only the filters that live in the filter sheet; branch
  // focus has its own visible line, so counting it twice would mislead.
  const activeFilterCount = (refFilter === 'all' ? 0 : 1)
    + (includeAll ? 0 : 1)
    + (firstParent ? 1 : 0)
    + (branchGlob.trim().length === 0 ? 0 : 1)

  const rowHeight = graphRowHeight(display)
  const workingTreeChanged = snapshot?.workingTree.changed === true
  const metricKey = `${layout.nodes.length}:${workingTreeChanged ? 1 : 0}`
  // Until the current rows have been measured, draw with uniform rows. The
  // layout effect measures before paint, so this is never visible for long.
  const measuredOk = measured !== undefined && measured.key === metricKey && measured.metrics.rows.length === layout.nodes.length
  const rowMetrics = measured !== undefined && measuredOk
    ? measured.metrics
    : uniformRowMetrics(layout.nodes.length, workingTreeChanged, rowHeight)

  // Measure every row (including the working-tree row and any open inline
  // panel) so the SVG and the graph-aligned labels track the real list.
  useLayoutEffect(() => {
    const list = listRef.current
    if (list === null) { measureLog.current = '列表未挂载'; return undefined }
    /**
     * Re-read every rendered row box. The returned signature lets the settle
     * loop below stop as soon as two consecutive passes agree; an empty
     * signature means the rows were not all in the DOM yet, so the pass is
     * skipped instead of publishing a mix of real and guessed boxes.
     *
     * Rows are read from the DOM in document order rather than from a ref
     * array: an inline ref callback is detached and re-attached on every
     * render, so a pass that runs mid-churn would see nulls for rows that are
     * on screen, publish nothing, and leave the graph on stale geometry.
     */
    const measure = (): string => {
      const listRect = list.getBoundingClientRect()
      const elements = list.querySelectorAll<HTMLElement>('[data-commit-hash]')
      if (elements.length !== layout.nodes.length) {
        measureLog.current = `行数不符 ${elements.length}/${layout.nodes.length}`
        return ''
      }
      const rows: RowBox[] = []
      for (const element of elements) {
        const rect = element.getBoundingClientRect()
        rows.push({ top: Math.round(rect.top - listRect.top), height: Math.round(rect.height) })
      }
      const workingTreeElement = list.querySelector<HTMLElement>('[data-worktree-row]')
      const workingTreeRect = workingTreeElement?.getBoundingClientRect()
      const workingTree = workingTreeRect === undefined
        ? undefined
        : { top: Math.round(workingTreeRect.top - listRect.top), height: Math.round(workingTreeRect.height) }
      const last = rows[rows.length - 1]
      // Derive the height from the rows only: reading the list's own scroll
      // height would feed the SVG height back into the row layout and keep the
      // graph stretched after a tall inline panel closes.
      const total = Math.max(
        last === undefined ? 0 : last.top + last.height,
        workingTree === undefined ? 0 : workingTree.top + workingTree.height)
      const metrics: RowMetrics = { workingTree, rows, total }
      const key = `${layout.nodes.length}:${workingTreeChanged ? 1 : 0}`
      measureLog.current = `已测量 ${rows.length} 行 · 首行 ${rows[0]?.top ?? 0} · 总高 ${total}`
      setMeasured(current => current !== undefined && current.key === key && sameRowMetrics(current.metrics, metrics)
        ? current : { key, metrics })
      return rows.map(box => `${box.top}/${box.height}`).join(',')
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => { measure() })
    observer.observe(list)
    // Inline details are siblings of commit rows. Their async content can move
    // later rows without resizing either those rows or the constrained list box,
    // so observe the panels themselves as well as wrapped reference rows.
    for (const element of list.querySelectorAll('[data-commit-hash], [data-inline-details]')) observer.observe(element)
    // A diff or source viewer settles several frames after it opens, and fonts
    // or images can reflow a row in frames that carry no observer callback.
    // Re-measure until two consecutive passes agree, with a bounded sweep so a
    // permanently unstable layout still stops.
    let previous = ''
    let frames = 0
    let frameId = requestAnimationFrame(function settle() {
      frames += 1
      const signature = measure()
      if (signature.length > 0 && signature === previous) return
      previous = signature
      if (frames < 120) frameId = requestAnimationFrame(settle)
    })
    return () => { cancelAnimationFrame(frameId); observer.disconnect() }
    // The inline panels are dependencies on purpose: opening a file diff or a
    // comparison changes row heights without changing the row count.
  }, [layout, workingTreeChanged, rowHeight, selectedHash, showWorkingTree, display, viewingFile, comparison?.targetHash, workingTreeFile])

  const loadMore = useCallback(() => {
    cancelGraphRead()
    const increment = Math.max(1, Math.min(500, display.historyIncrement))
    const nextMax = Math.min(MAX_COMMITS, maxCommits + increment)
    if (nextMax === maxCommits) return
    setMaxCommits(nextMax)
  }, [cancelGraphRead, display.historyIncrement, maxCommits])

  const onPanelScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    if (sheet === 'columns') setSheet(undefined)
    if (!display.historyAuto || loading || snapshot?.hasMore !== true || maxCommits >= MAX_COMMITS) return
    const target = event.currentTarget
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 80) loadMore()
  }

  // Load per-repository display settings once the graph path is known.
  useEffect(() => {
    if (snapshot === undefined || snapshot.path.length === 0) return
    setDisplay(loadDisplaySettings(snapshot.path))
    setSettingsRepo(snapshot.path)
  }, [snapshot?.path])

  // Persist display settings scoped to the stable repository id; never touches
  // the Host query or any Git data.
  useEffect(() => {
    if (snapshot === undefined || settingsRepo !== snapshot.path) return
    saveDisplaySettings(snapshot.path, display)
  }, [display, snapshot?.path, settingsRepo])

  // Restore branch selection once per repository. Only refs present in this
  // snapshot survive; deleted/invisible branches never leave an empty ghost
  // filter behind.
  useEffect(() => {
    if (snapshot === undefined || snapshot.path.length === 0) return
    const saved = loadBranchPreferences(snapshot.path)
    const available = new Set(snapshot.branches.map(branch => branchRef(branch)))
    const currentRef = snapshot.branch === null ? [] : [`refs/heads/${snapshot.branch}`]
    const refs = saved.startup === 'all' ? []
      : saved.startup === 'current' ? currentRef.filter(ref => available.has(ref))
        : saved.selectedRefs.filter(ref => available.has(ref))
    setSelectedRefs(current => current.length === 0 && refs.length === 0 ? current : refs)
    setFocusedBranch(refs.length === 1 && saved.startup !== 'selected' ? refs[0] : undefined)
    setStartup(refs.length === 0 && saved.startup === 'selected' && saved.branchGlob.length > 0
      ? 'selected' : saved.startup)
    setBranchGlob(saved.startup === 'all' ? '' : saved.branchGlob)
    setRefFilter(saved.refFilter)
    setSort(saved.sort)
    setIncludeAll(saved.includeAll)
    setFirstParent(saved.firstParent)
    setPresets(saved.presets)
    setPreferencesRepo(snapshot.path)
    setMaxCommits(PAGE_SIZE)
  }, [snapshot?.path])

  useEffect(() => {
    if (snapshot === undefined || preferencesRepo !== snapshot.path) return
    const available = new Set(snapshot.branches.map(branch => branchRef(branch)))
    setSelectedRefs(current => {
      const pruned = current.filter(ref => available.has(ref))
      return pruned.length === current.length ? current : pruned
    })
  }, [snapshot?.branches, snapshot?.path, preferencesRepo])

  useEffect(() => {
    if (snapshot === undefined || preferencesRepo !== snapshot.path) return
    saveBranchPreferences(snapshot.path, {
      selectedRefs, startup, refFilter, sort, includeAll, firstParent,
      branchGlob, presets,
    })
  }, [selectedRefs, startup, refFilter, sort, includeAll, firstParent, branchGlob, presets, snapshot?.path, preferencesRepo])

  // Keep a pending jump until the selected row is present in the returned page.
  useLayoutEffect(() => {
    if (selectedHash === undefined) return
    setShowWorkingTree(false)
    setViewingFile(undefined)
    setComparison(current => current?.targetHash === selectedHash ? current : undefined)
    setWorkingTreeFile(undefined)
    setNavigationHint(undefined)
    pendingScroll.current = selectedHash
  }, [selectedHash])

  useLayoutEffect(() => {
    if (selectedHash === undefined || pendingScroll.current !== selectedHash) return
    const row = revealGraphRow(panelRef.current, selectedHash)
    if (row === null) return
    pendingScroll.current = undefined
    if (pendingRowFocus.current === selectedHash) {
      pendingRowFocus.current = undefined
      row.focus({ preventScroll: true })
    }
  }, [selectedHash, visibleCommits])

  const [findBodyMatches, setFindBodyMatches] = useState<{ text: string; commits: readonly GitGraphCommit[] }>()
  useEffect(() => {
    // Reuse the bounded Git search for commit bodies, without replacing the view.
    // The loaded rows still determine what the widget can highlight.
    const text = findText.trim()
    if (!findOpen || findRegex || text === '' || /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu.test(text)) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void read({ ...createRequest(maxCommits, selectedRefs, branchGlob), search: text }, controller.signal).then(result => {
        if (!controller.signal.aborted && result.ok) setFindBodyMatches({ text, commits: result.value.commits })
      }).catch(() => { /* The visible metadata is still searchable locally. */ })
    }, 150)
    return () => { clearTimeout(timer); controller.abort() }
  }, [branchGlob, createRequest, findOpen, findRegex, findText, maxCommits, read, readRevision, selectedRefs])

  const findMatches = useMemo(() => {
    if (!findOpen || findText.length === 0 || findPattern === null) return []
    const bodies = new Map(!findRegex && findBodyMatches?.text === findText.trim()
      ? findBodyMatches.commits.map(commit => [commit.hash, commit.body ?? '']) : [])
    return visibleCommits.filter(commit => commitMatchesFind(
      bodies.has(commit.hash) ? { ...commit, body: bodies.get(commit.hash) ?? '' } : commit,
      findText, findCase, findPattern))
  }, [findBodyMatches, findOpen, findRegex, findText, findCase, findPattern, visibleCommits])
  const highlighted = useMemo(() => new Set(findMatches.map(commit => commit.hash)), [findMatches])

  // The Find cursor is independent of the commit whose details are open.
  useEffect(() => {
    const count = findMatches.length
    setFindIndex(current => {
      if (count === 0) return 0
      if (current >= count) return 0
      return current
    })
  }, [findMatches.length])

  useEffect(() => {
    const target = findMatches[findIndex]
    if (protectLocateSelection.current) {
      // The exact locate owns the scroll position. A shrinking result may first
      // leave findIndex out of range; keep the protection through that render
      // so the subsequent clamp does not scroll away to the remaining match.
      if (target === undefined) return
      protectLocateSelection.current = false
      return
    }
    if (target !== undefined) revealGraphRow(panelRef.current, target.hash)
  }, [findMatches, findIndex, findNavigation])

  const findStep = (delta: number) => {
    const count = findMatches.length
    if (count === 0) return
    // An explicit step is a new user action and always wins, even when there is
    // only one match and findIndex itself does not change.
    protectLocateSelection.current = false
    invalidateLocate()
    setFindNavigation(current => current + 1)
    setFindIndex(current => (current + delta + count) % count)
  }
  const closeFind = useCallback(() => {
    setFindOpen(false)
    findTrigger.current?.focus({ preventScroll: true })
  }, [])

  // Shortcuts belong to this page; never intercept typing in another DSH pane.
  useEffect(() => {
    const section = sectionRef.current
    if (section === null) return
    const onKeyDown = (event: KeyboardEvent) => {
      // Native listeners on the pane run before React's delegated dialog handlers.
      if (event.target instanceof Element && event.target.closest('dialog[open], [data-issue-menu]')) return
      // The context menus and tracking dialog own navigation until they close;
      // this guard is the final barrier even when a synthetic key event escapes
      // its own handler.
      if (branchMenu !== undefined || commitMenu !== undefined || tagMenu !== undefined
        || trackingDialog !== undefined || createDialog !== undefined || tagDialog !== undefined
        || tagPushDialog !== undefined || renameDialog !== undefined) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setFindOpen(true)
        findInput.current?.focus()
        return
      }
      const target = event.target
      const inField = target instanceof HTMLElement
        && target.closest('input, select, textarea, [contenteditable="true"], [role="separator"], [data-file-viewer], [data-working-tree-file-viewer]') !== null
      // Escape unwinds one layer at a time: sheet first, then find.
      if (event.key === 'Escape') {
        if (sheet !== undefined) { event.preventDefault(); setSheet(undefined); sheetTrigger.current?.focus(); return }
        if (findOpen) { event.preventDefault(); closeFind(); return }
      }
      // Direction keys inside a historical viewer scroll its content, rather
      // than replacing the selected commit and discarding the open file.
      if (inField) return
      // An open sheet owns the panel, so graph navigation stays inert under it.
      if (sheet !== undefined) return
      if (findOpen) return
      if (event.key.toLowerCase() === 'h') {
        const head = visibleCommits.find(commit => commit.isHead)
        if (head !== undefined) setSelectedHash(head.hash)
        else setNavigationHint(t('graph.headUnavailable'))
        return
      }
      if (visibleCommits.length === 0) return
      const index = visibleCommits.findIndex(commit => commit.hash === selectedHash)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const nextIndex = event.key === 'ArrowDown' ? (index + 1) % visibleCommits.length : Math.max(0, index - 1)
        const next = visibleCommits[nextIndex]?.hash
        setSelectedHash(next)
        if (next !== undefined) panelRef.current?.querySelector<HTMLElement>(`[data-commit-hash="${next}"]`)?.focus({ preventScroll: true })
      }
    }
    section.addEventListener('keydown', onKeyDown)
    return () => section.removeEventListener('keydown', onKeyDown)
  }, [branchMenu, closeFind, commitMenu, createDialog, findOpen, renameDialog, selectedHash, sheet, t, tagDialog,
    tagMenu, tagPushDialog, trackingDialog, visibleCommits])

  // A dropdown closes on a click anywhere else. Its own menu and any trigger are
  // exempt, as is a branch context menu: right-clicking a row and then choosing
  // one of its commands must not close the row's list on mousedown first.
  useEffect(() => {
    if (sheet === undefined) return undefined
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-git-graph-dropdown], [data-git-graph-dropdown-trigger], [data-git-graph-context-menu], [aria-haspopup="dialog"]') !== null) return
      setSheet(undefined)
    }
    document.addEventListener('mousedown', onPointerDown, true)
    return () => document.removeEventListener('mousedown', onPointerDown, true)
  }, [sheet])

  // Share the exact column definition with the header, commits and worktree row.
  const columns = visibleColumns(display)
  const rowMin = columns.reduce((sum, column) => sum + display.columnWidths[column], 12 + (columns.length - 1) * 8)
  const resizeColumn = (column: CommitColumn, width: number) => setDisplay(current => ({ ...current,
    fitDescription: column === 'description' ? false : current.fitDescription,
    columnWidths: { ...current.columnWidths, [column]: clampColumnWidth(column, width) } }))
  // Graph-aligned labels ask for the width their widest row reaches; every other
  // alignment keeps the plain commit row and reserves nothing.
  const [graphRefWidth, setGraphRefWidth] = useState(160)
  const graphSvgWidth = graphDisplayWidth(layout.laneCount) + 8
  const reserveGraphRefs = useCallback((extent: number) => {
    const width = Math.min(360, Math.max(160, Math.ceil(extent - graphSvgWidth)))
    setGraphRefWidth(current => Math.abs(current - width) < 1 ? current : width)
  }, [graphSvgWidth])
  const extraGraphWidth = display.referenceAlignment === 'graph' ? graphRefWidth : 0
  const columnStyle: CSSProperties & { '--git-graph-columns': string; '--git-graph-row-min': string; '--git-graph-row-height': string; '--git-graph-svg-width': string; '--git-graph-ref-width': string } = {
    '--git-graph-columns': columns.map(column => column === 'description' && display.fitDescription ? `minmax(${display.columnWidths[column]}px, 1fr)` : `${display.columnWidths[column]}px`).join(' '),
    '--git-graph-row-min': `${rowMin}px`,
    '--git-graph-row-height': `${rowHeight}px`,
    '--git-graph-svg-width': `${graphDisplayWidth(layout.laneCount) + 8}px`,
    '--git-graph-ref-width': `${extraGraphWidth}px`,
  }

  const selectedCommit = visibleCommits.find(commit => commit.hash === selectedHash)
  const selectedStash = selectedCommit !== undefined && (selectedCommit.refs.some(ref => ref.kind === 'stash')
    || graphMetadata?.stashes.some(stash => stash.hash === selectedCommit.hash) === true
    || locatedRows.some(row => row.hash === selectedCommit.hash && row.refs.some(ref => ref.kind === 'stash')))
  const tabbableHash = selectedCommit?.hash ?? visibleCommits[0]?.hash
  const visibleHashes = new Set(visibleCommits.map(commit => commit.hash))
  const loadedHashes = new Set(allCommits.map(commit => commit.hash))
  const parentState = (hash: string): 'visible' | 'hidden' | 'unloaded' =>
    visibleHashes.has(hash) ? 'visible' : loadedHashes.has(hash) ? 'hidden' : 'unloaded'
  const childrenByParent = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const commit of allCommits) {
      for (const parent of commit.parents) {
        const children = map.get(parent)
        if (children === undefined) map.set(parent, [commit.hash])
        else children.push(commit.hash)
      }
    }
    return map
  }, [allCommits])
  const selectedChildren = selectedHash === undefined ? [] : childrenByParent.get(selectedHash) ?? []
  const headAncestorsKnown = snapshot?.head != null && allCommits.some(commit => commit.hash === snapshot.head)
  const headAncestors = useMemo(() => {
    const byHash = new Map(allCommits.map(commit => [commit.hash, commit]))
    const seen = new Set<string>()
    if (!headAncestorsKnown || snapshot?.head == null) return seen
    const queue = [snapshot.head]
    while (queue.length > 0) {
      const hash = queue.pop()
      if (hash === undefined || seen.has(hash)) continue
      const commit = byHash.get(hash)
      if (commit === undefined) continue
      seen.add(hash)
      for (const parent of commit.parents) if (!seen.has(parent)) queue.push(parent)
    }
    return seen
  }, [allCommits, headAncestorsKnown, snapshot?.head])

  // Reachability is a Host fact for the exact hovered commit, not a walk over
  // whatever happens to be on the current page. A newer hover/repository/refresh
  // aborts the older answer.
  useEffect(() => {
    const hash = hoveredHash
    if (hash === undefined) {
      hoverController.current?.abort()
      setHoverInspection(undefined)
      return
    }
    const cached = inspectionCache.current.get(hash)
    if (cached !== undefined) {
      setHoverInspection({ hash, result: cached })
      return
    }
    const commit = allCommits.find(candidate => candidate.hash === hash)
    const fallback: GitGraphCommitInspection | undefined = commit === undefined ? undefined : {
      hash,
      commit,
      rows: [commit],
      parents: commit.parents,
      children: childrenByParent.get(hash) ?? [],
      head: headAncestorsKnown && headAncestors.has(hash),
      branches: commit.refs.filter(ref => ref.kind === 'head' || ref.kind === 'remote').map(ref => ref.name),
      tags: commit.refs.filter(ref => ref.kind === 'tag').map(ref => ref.name),
      stashes: graphMetadata?.stashes.filter(stash => stash.baseHash === hash || stash.hash === hash).map(stash => stash.selector) ?? [],
      shallow: false,
      complete: false,
      unreachable: false,
    }
    hoverController.current?.abort()
    const controller = new AbortController()
    hoverController.current = controller
    const sequence = ++hoverSequence.current
    setHoverInspection({ hash, ...(fallback === undefined ? {} : { result: fallback }), pending: true })
    void inspectReader.current({ hash, relationsOnly: true }, controller.signal).then(result => {
      if (controller.signal.aborted || sequence !== hoverSequence.current || hoveredHash !== hash) return
      if (!result.ok) {
        setHoverInspection({ hash, error: result.error.message, ...(fallback === undefined ? {} : { result: fallback }) })
        return
      }
      const inspection = result.value.inspection
      if (inspection === undefined) {
        setHoverInspection({ hash, error: t('reachability.unknown'), ...(fallback === undefined ? {} : { result: fallback }) })
        return
      }
      inspectionCache.current.set(hash, inspection)
      setHoverInspection({ hash, result: inspection })
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted && sequence === hoverSequence.current) {
        setHoverInspection({ hash, error: cause instanceof Error ? cause.message : String(cause), ...(fallback === undefined ? {} : { result: fallback }) })
      }
    })
    return () => controller.abort()
  }, [allCommits, childrenByParent, graphMetadata?.stashes, headAncestors, headAncestorsKnown, hoveredHash, snapshot?.path, readRevision, t])
  useEffect(() => () => {
    clearTimeout(hoverTimer.current)
    hoverController.current?.abort(); locateController.current?.abort(); detailController.current?.abort()
  }, [])
  useEffect(() => { inspectionCache.current.clear() }, [snapshot?.path, readRevision])
  useEffect(() => {
    detailController.current?.abort()
    detailSequence.current += 1
  }, [snapshot?.path, readRevision])

  const hoveredCommit = hoveredHash === undefined ? undefined : allCommits.find(commit => commit.hash === hoveredHash)
  const hoveredFallback: GitGraphCommitInspection | undefined = hoveredCommit === undefined ? undefined : {
    hash: hoveredCommit.hash,
    commit: hoveredCommit,
    rows: [hoveredCommit],
    parents: hoveredCommit.parents,
    children: childrenByParent.get(hoveredCommit.hash) ?? [],
    head: headAncestorsKnown && headAncestors.has(hoveredCommit.hash),
    branches: hoveredCommit.refs.filter(ref => ref.kind === 'head' || ref.kind === 'remote').map(ref => ref.name),
    tags: hoveredCommit.refs.filter(ref => ref.kind === 'tag').map(ref => ref.name),
    stashes: graphMetadata?.stashes.filter(stash => stash.baseHash === hoveredCommit.hash || stash.hash === hoveredCommit.hash).map(stash => stash.selector) ?? [],
    shallow: false,
    complete: false,
    unreachable: false,
  }
  const hoveredReachability = hoverInspection !== undefined && hoverInspection.hash === hoveredHash ? hoverInspection : undefined
  const hoveredDisplay = hoveredReachability?.result ?? hoveredFallback
  const tooltipOpen = hoveredCommit !== undefined && hoverPoint !== undefined
  useLayoutEffect(() => {
    const tooltip = hoverTooltip.current
    const section = sectionRef.current
    if (!tooltipOpen || hoverPoint === undefined || tooltip === null || section === null) return
    const point = hoverPoint
    const place = () => {
      const pane = section.getBoundingClientRect()
      const left = Math.max(pane.left, 0) + FLOATING_MARGIN
      const right = Math.min(pane.right, window.innerWidth) - FLOATING_MARGIN
      const top = Math.max(pane.top, 0) + FLOATING_MARGIN
      const bottom = Math.min(pane.bottom, window.innerHeight) - FLOATING_MARGIN
      tooltip.style.maxWidth = `${Math.max(0, Math.min(360, right - left))}px`
      tooltip.style.maxHeight = `${Math.max(0, bottom - top)}px`
      const { width, height } = tooltip.getBoundingClientRect()
      // Flip above the hover point if the measured content does not fit below.
      const below = point.y + FLOATING_MARGIN
      const y = below + height <= bottom ? below : point.y - FLOATING_MARGIN - height
      tooltip.style.left = `${Math.max(left, Math.min(point.x + FLOATING_MARGIN, right - width))}px`
      tooltip.style.top = `${Math.max(top, Math.min(y, bottom - height))}px`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(tooltip)
    observer.observe(section)
    window.addEventListener('resize', place)
    return () => { observer.disconnect(); window.removeEventListener('resize', place) }
  }, [hoverPoint, tooltipOpen])

  const setHover = (hover: CommitHover | undefined) => {
    if (hover === undefined) { dismissCommitHover(); return }
    if (branchMenu !== undefined || commitMenu !== undefined || fileMenu !== undefined
      || tagMenu !== undefined || trackingDialog !== undefined || createDialog !== undefined
      || tagDialog !== undefined || tagPushDialog !== undefined || renameDialog !== undefined
      || sheet !== undefined) return
    if (hoverTarget.current === hover.hash) return
    dismissCommitHover()
    hoverTarget.current = hover.hash
    // Incidental passes over a node do not render a card or issue a Host read.
    hoverTimer.current = setTimeout(() => {
      setHoverPoint(hover.point)
      setHoveredHash(hover.hash)
    }, COMMIT_HOVER_DELAY)
  }
  const expansion = showWorkingTree ? <>
    <WorkingTreeChangesPanel changes={workingTreeChanges} error={workingTreeError} onRetry={refresh}
      commits={visibleCommits} headHash={snapshot?.head}
      onCompareBase={hash => { setShowWorkingTree(false); compareWithWorkingTree(hash) }}
      onClose={() => setShowWorkingTree(false)} onOpenFile={path => setWorkingTreeFile(path)} />
    {workingTreeFile !== undefined && <WorkingTreeFileViewer key={`${workingTreeFile}:${readRevision}`} path={workingTreeFile} readWorkingTreeFile={readWorkingTreeFile} onClose={() => setWorkingTreeFile(undefined)} />}
  </> : selectedCommit === undefined || snapshot === undefined ? null : <>
    {selectedStash ? <StashDetailsPanel key={selectedCommit.hash} hash={selectedCommit.hash} metadata={metadata} readCommit={readCommit}
      compare={compare} readFileDiff={readFileDiff} readFile={readFile} readRevision={readRevision}
      onClose={() => {
        autoSelected.current = false
        selectCommit(selectedCommit.hash)
        revealGraphRow(panelRef.current, selectedCommit.hash)?.focus({ preventScroll: true })
      }} /> : <CommitDetails key={selectedCommit.hash} repository={snapshot.path}
      currentBranch={snapshot.branch} remotes={snapshot.remotes} display={display} readRevision={readRevision}
      avatar={display.showAvatars ? authorAvatars.images.get(avatarEmail(selectedCommit.email)) : undefined}
      commit={selectedCommit} readCommit={readCommit} compareActive={comparison?.targetHash === selectedCommit.hash}
      onCompare={() => comparison?.targetHash === selectedCommit.hash ? closeComparison() : setComparison({ targetHash: selectedCommit.hash, returnHash: selectedCommit.hash })}
      onParentJump={jumpToParent} parentState={parentState}
      onChildJump={jumpToParent} children={selectedChildren} childState={parentState}
      onOpenFile={(hash, change) => setViewingFile({ hash, change })} />}
    {viewingFile !== undefined && viewingFile.hash === selectedCommit.hash && <FileViewer key={`${viewingFile.hash}:${viewingFile.change.newPath}:${readRevision}`}
      hash={viewingFile.hash} baseHash={viewingFile.baseHash ?? selectedCommit.parents[0]} change={viewingFile.change} readFileDiff={readFileDiff} readFile={readFile} onClose={() => setViewingFile(undefined)} />}
    {comparison?.targetHash === selectedCommit.hash && <ComparePanel key={`${comparison.baseHash ?? 'auto'}:${selectedCommit.hash}:${readRevision}`}
      readRevision={readRevision} repository={snapshot.path} targetHash={selectedCommit.hash}
      initialBaseHash={comparison.baseHash} commits={snapshot.commits} compare={compare}
      readFileDiff={readFileDiff} readFile={readFile} onClose={closeComparison} />}
    {worktreeCompareBase === selectedCommit.hash && <WorktreeComparisonPanel key={`${selectedCommit.hash}:${readRevision}`}
      baseHash={selectedCommit.hash} compare={compare} readWorkingTreeFile={readWorkingTreeFile}
      readRevision={readRevision} onClose={() => { setWorktreeCompareBase(undefined); setWorktreeCompareFile(undefined) }} />}
  </>

  const standaloneFileViews = <>
    {fileSourceView !== undefined && <div className={css.inlineDetails}>
      <FileSource key={`${fileSourceView.hash}:${fileSourceView.path}`} hash={fileSourceView.hash} path={fileSourceView.path} readFile={readFile} />
      <button type="button" className={css.secondaryButton} onClick={() => setFileSourceView(undefined)}>{t('common.close')}</button>
    </div>}
    {worktreeCurrent !== undefined && <div className={css.inlineDetails}>
      <WorktreeSource key={worktreeCurrent} path={worktreeCurrent} readFile={readFile}
        onClose={() => setWorktreeCurrent(undefined)} />
    </div>}
    {worktreeCompareFile !== undefined && worktreeCompareBase !== undefined && <div className={css.inlineDetails}>
      <WorktreeCompareFileViewer key={`${worktreeCompareBase}:${worktreeCompareFile.newPath}`} baseHash={worktreeCompareBase}
        change={worktreeCompareFile} readWorkingTreeFile={readWorkingTreeFile} onClose={() => setWorktreeCompareFile(undefined)} />
    </div>}
  </>

  const branches = snapshot?.branches
  const selectedRepository = listedRepositories(repositories).find(entry =>
    entry.id === repository && !isRepositoryHidden(entry, ignored))
  const repositoryLabel = unselected ? t('repository.none')
    : (selectedRepository !== undefined ? repositoryTriggerLabel(selectedRepository)
      : repository === null ? repositoryName(repositories?.main ?? '')
        : repository.startsWith('sub:') ? repositoryName(repository.slice(4)) : repository.slice(3))
      || t('repository.none')
  const repositoryTooltip = selectedRepository !== undefined
    ? repositoryTitle(selectedRepository) : snapshot?.path ?? repositoryLabel
  const menuRepositories: GitGraphRepositories = repositories !== undefined && Array.isArray(repositories.repositories)
    ? repositories : { workspace: '', main: null, repositories: [] }
  const writePending = remoteControls.pending || checkoutPending !== undefined || trackingPending || createPending || tagPending || tagPushPending || renamePending
  const remoteBranchTarget = () => {
    if (!snapshot || !branchMenu || branchMenu.branch.kind !== 'remote') return
    const full = resolveBranch(branchMenu.branch)?.name
    if (!full) return
    const name = [...snapshot.remotes].sort((a, b) => b.length - a.length).find(remote => full.startsWith(remote + '/'))
    if (!name) return
    const branch = full.slice(name.length + 1)
    if (branch !== 'HEAD' && localBranchRefFromName(branch)) return { name, branch }
  }
  const sourceBranch = remoteBranchTarget()
  const matchingLocal = sourceBranch && snapshot?.branches.find(item => item.kind === 'local' && item.name === sourceBranch.branch)
  const fetchCandidate = sourceBranch && matchingLocal && !matchingLocal.isCurrent && matchingLocal.name !== snapshot?.branch
    && remoteControls.settings?.showFetchIntoLocalBranch ? { ...sourceBranch, expectedLocalHash: matchingLocal.hash } : undefined
  const selectedBranch = branchMenu && resolveBranch(branchMenu.branch)
  const mergeBranch = selectedBranch && remoteControls.settings?.merge[selectedBranch.kind]
    && !(selectedBranch.kind === 'local' && selectedBranch.name === snapshot?.branch) ? selectedBranch : undefined
  const activeMerge = remoteControls.settings?.activeMerge
  const replay = remoteControls.settings?.activeReplay
  const stashActions = ['applyStash', 'branchFromStash', 'popStash', 'dropStash', 'copyName', 'copyHash'] as const
  const visibleStashActions = stashActions.filter(action => remoteControls.settings?.stash[action])
  const openStashMenu = (event: ReactMouseEvent<HTMLElement> | ReactKeyboardEvent<HTMLElement>) => {
    if (!('clientX' in event) && event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
    if (!(event.target instanceof Element)) return
    // Other ref badges and inline controls keep their own menus.
    const source = event.target.closest<HTMLElement | SVGElement>('button, a, input, select, textarea, [data-commit-node], [data-commit-hash]')
    if (!source) return
    const save = source.hasAttribute('data-worktree-row')
    const hash = source.dataset.stashRef ?? source.dataset.commitHash ?? source.dataset.commitNode
    const ref = source.dataset.stashSelector ?? (hash && snapshot?.commits.find(commit => commit.hash === hash)
      ?.refs.find(ref => ref.kind === 'stash' && ref.name.startsWith('refs/'))?.name)
    const selector = ref?.startsWith('refs/stash@{') ? ref : graphMetadata?.stashes.find(item => item.hash === hash)?.selector
    if (!save && !(selector && hash)) return
    const flags = remoteControls.settings?.stash
    if (!flags) return
    event.preventDefault()
    event.stopPropagation()
    if (writePending || (save ? !flags.save : visibleStashActions.length === 0)) return
    const box = source.getBoundingClientRect()
    const point = 'clientX' in event && (event.clientX || event.clientY)
      ? { x: event.clientX, y: event.clientY } : { x: box.left, y: box.bottom }
    dismissCommitHover()
    setSheet(undefined)
    setCommitMenu(undefined)
    setTagMenu(undefined)
    setBranchMenu(undefined)
    setFileMenu(undefined)
    setStashMenu({ source, point, fallback: sectionRef.current, ...(hash && selector ? { stash: { selector, hash } } : {}) })
  }
  const openReplay = (action: 'cherryPick' | 'revert') => {
    if (!snapshot?.head || !commitMenu) return
    const commit = commitMenu.commit
    const parents = commit.parents.map(hash => {
      const parent = snapshot.commits.find(item => item.hash === hash)
      return shortHash(hash) + (parent ? ': ' + parent.subject : '')
    })
    setMergeDialog({ action, parents, target: { currentBranch: snapshot.branch, expectedHead: snapshot.head, commitHash: commit.hash } })
  }
  const openMerge = (source: string, sourceHash: string) => {
    if (!snapshot?.head) return
    setSheet(undefined)
    setMergeDialog({ action: 'merge', target: { source, sourceHash, expectedHead: snapshot.head, currentBranch: snapshot.branch } })
  }
  const pullCandidate = sourceBranch && snapshot?.head && remoteControls.settings?.showPullBranch
    ? { ...sourceBranch, currentBranch: snapshot.branch, expectedHead: snapshot.head } : undefined
  const branchLabel = snapshot?.branch ?? (snapshot?.head ? t('commit.detachedAt', { hash: shortHash(snapshot.head) }) : t('branch.detached'))
  const statusLabel = unselected ? t('repository.none')
    : snapshot === undefined ? t('status.loadingWorkspace')
      : snapshot.state === 'not-git' ? t('status.notGit')
        : snapshot.workingTree.changed ? t('status.dirty') : t('status.clean')
  const changeDisplaySettings = (next: GitGraphDisplaySettings) => {
    const initialChanged = next.historyInitial !== display.historyInitial
    const reflogChanged = next.historyReflog !== display.historyReflog
    setDisplay(next)
    if (initialChanged || reflogChanged) {
      cancelGraphRead()
      setMaxCommits(initialChanged ? next.historyInitial : Math.max(1, Math.min(MAX_COMMITS, maxCommits)))
    }
  }
  const tagNoticeFailedPushes = tagNotice?.push?.remotes.filter(remote => !remote.ok) ?? []
  // Metadata can arrive after the dialog opened; keep its repository-bound
  // defaults and remotes current without remounting and losing typed values.
  const tagDialogView = tagDialog === undefined ? undefined : {
    ...tagDialog,
    ...(graphMetadata === undefined ? {} : { config: graphMetadata.config }),
    ...(snapshot === undefined ? {} : { remotes: snapshot.remotes }),
  }

  return (
    <IssueContext.Provider value={issueContext}>
    <BranchMenuContext.Provider value={openBranchMenu}>
    <BranchCheckoutContext.Provider value={checkoutActions}>
    <TrackingCheckoutContext.Provider value={trackingActions}>
    <FileMenuContext.Provider value={openFileMenu}>
    <TagOpenContext.Provider value={openTagDetail}>
    <TagMenuContext.Provider value={openTagMenu}>
    <StashOpenContext.Provider value={openStashByHash}>
    <section ref={sectionRef} tabIndex={0} aria-label={t('view.title')} aria-busy={loading || writePending} style={columnStyle} className={css.card} data-git-graph data-graph-style={display.graphStyle} data-ref-alignment={display.referenceAlignment} data-avatar-loading={authorAvatars.loading} data-checkout-pending={checkoutPending ?? (trackingPending ? 'tracking' : createPending ? 'create-branch' : tagPending ? 'add-tag' : tagPushPending ? 'push-tag' : renamePending ? 'rename-branch' : undefined)} data-add-tag-pending={tagPending} data-tag-push-pending={tagPushPending} data-rename-branch-pending={renamePending} data-open-app-capability={externalOpen}
      onPointerDownCapture={dismissCommitHover} onWheelCapture={dismissCommitHover}
      onContextMenuCapture={openStashMenu}
      onKeyDownCapture={event => { if (event.key === 'Escape') dismissCommitHover(); else openStashMenu(event) }}
      onContextMenu={event => {
        if (!(event.target instanceof Element) || event.target.closest('[data-git-graph-context-menu]') === null) return
        event.preventDefault()
        event.stopPropagation()
      }}
      onMouseMove={event => {
        const node = event.target instanceof Element ? event.target.closest('[data-commit-node]') : null
        const hash = node?.getAttribute('data-commit-node')
        if (hash !== null && hash !== undefined) setHover({ hash, point: { x: event.clientX, y: event.clientY } })
      }}>
      {/* One line of orientation: which branch, whether the tree is dirty, where
          we are, and the two actions that are not about narrowing the graph. */}
      <header className={css.header}>
        <div className={css.headerMain}>
          <button type="button" ref={repositoryTrigger} className={`${css.branchButton} ${css.repositoryButton}`}
            data-git-graph-dropdown-trigger data-repository-trigger
            onClick={event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'repository' ? undefined : 'repository') }}
            aria-expanded={sheet === 'repository'} aria-haspopup="dialog"
            aria-label={unselected ? t('repository.switch') : t('repository.current', { name: repositoryLabel })}
            title={repositoryTooltip}>
            <RepositoryGlyph kind={selectedRepository?.kind ?? 'main'} /><span className={css.branchName}>{repositoryLabel}</span><ChevronGlyph />
          </button>
          {snapshot !== undefined && snapshot.state !== 'not-git' && (
            <button type="button" ref={branchTrigger} className={css.branchButton} data-detached={snapshot.branch === null}
              data-git-graph-dropdown-trigger data-git-graph-branch-trigger
              onClick={event => { sheetTrigger.current = event.currentTarget; setSheet(sheet === 'branch' ? undefined : 'branch') }}
              aria-expanded={sheet === 'branch'} aria-haspopup="dialog"
              title={t('branch.title')} aria-label={`${t('branch.aria')}: ${branchLabel}`}>
              <BranchGlyph />
              <span className={css.branchName}>{branchLabel}</span>
              <ChevronGlyph />
            </button>)}
          {snapshot !== undefined && (
            <span className={snapshot.workingTree.changed ? css.dirty : css.clean} title={statusLabel} role="img" aria-label={statusLabel} />
          )}
        </div>
        <div className={css.toolbarActions} role="toolbar" aria-label={t('toolbar.aria')}>
          {remoteOperation && snapshot !== undefined && snapshot.state !== 'not-git' && <button type="button" className={css.iconButton}
            data-fetch-all title={t(remoteControls.settings?.fetchAndPrune ? 'remote.fetchAllPrune' : 'remote.fetchAll')}
            disabled={writePending} onClick={() => void remoteControls.run('fetchAll')}><FetchIcon /></button>}
          <button ref={findTrigger} type="button" className={css.iconButton} onClick={() => { if (findOpen) closeFind(); else setFindOpen(true) }}
            aria-expanded={findOpen} title={t('toolbar.find')} aria-label={t('toolbar.find')}><SearchGlyph /></button>
          <button type="button" className={css.filterButton} data-git-graph-dropdown-trigger onClick={event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'filter' ? undefined : 'filter') }} aria-expanded={sheet === 'filter'} aria-haspopup="dialog" title={t('filter.title')}>
            <FunnelGlyph /><span className={css.filterLabel}>{t('toolbar.filter')}</span>
            {activeFilterCount > 0 && <span className={css.filterBadge}>{activeFilterCount}</span>}
          </button>
          <button type="button" className={css.iconButton} data-git-graph-dropdown-trigger data-settings-trigger
            onClick={event => { sheetTrigger.current = event.currentTarget; setSheet(current => current === 'settings' ? undefined : 'settings') }}
            aria-pressed={sheet === 'settings'} aria-expanded={sheet === 'settings'} aria-haspopup="dialog"
            title={t('toolbar.settings')} aria-label={t('toolbar.settings')}><SlidersGlyph /></button>
          <button type="button" className={css.iconButton} data-loading={loading} onClick={refreshAll} disabled={loading} title={t('toolbar.refresh')} aria-label={t('toolbar.refresh')}><RefreshGlyph /></button>
        </div>
        {/* Menus are absolutely positioned children of the bar, so they hang
            below it without disturbing its single-line layout, and the graph
            stays visible behind them. */}
        {sheet === 'repository' && (
          <RepositoryMenu repositories={menuRepositories} current={unselected ? undefined : repository} ignored={ignored}
            scanDepth={scanDepth} scanning={scanning} addError={addError} addPending={addPending}
            onDepth={onDepth} onScan={onScan} onClearAddError={onClearAddError}
            onSelect={next => { setSheet(undefined); onRepository(next) }}
            onRemove={onRemoveRepository}
            onRestoreMain={() => { setSheet(undefined); onRestoreMain() }}
            onAdd={async path => {
              const added = await onAddRepository(path)
              if (added) setSheet(undefined)
              return added
            }} />
        )}
        {sheet === 'branch' && branches !== undefined && (
          <BranchMenu branches={branches} focused={focusedBranch} selectedRefs={selectedRefs} presets={presets} fallback={() => branchTrigger.current}
            onSelect={selectBranch} onToggle={toggleBranchFilter} onShowAll={clearBranchFocus} onApplyPreset={applyPreset} />
        )}
        {sheet === 'filter' && (
          <FilterMenu refFilter={refFilter} startup={startup} includeAll={includeAll} firstParent={firstParent} branchGlob={branchGlob}
            onRefFilter={value => { cancelGraphRead(); setRefFilter(value) }}
            onStartup={value => {
              cancelGraphRead()
              setStartup(value)
              if (value === 'all') {
                setSelectedRefs([]); setFocusedBranch(undefined); setBranchGlob('')
              } else if (value === 'current') {
                const ref = snapshot?.branch === null || snapshot === undefined ? [] : [`refs/heads/${snapshot.branch}`]
                setSelectedRefs(ref.filter(item => branches?.some(branch => branchRef(branch) === item) === true))
                setFocusedBranch(undefined); setBranchGlob('')
              }
              setMaxCommits(PAGE_SIZE)
            }}
            onIncludeAll={value => { cancelGraphRead(); setIncludeAll(value); setMaxCommits(PAGE_SIZE) }}
            onFirstParent={value => { cancelGraphRead(); setFirstParent(value); setMaxCommits(PAGE_SIZE) }}
            onBranchGlob={value => { cancelGraphRead(); setBranchGlob(value); setStartup(value.trim().length === 0 ? 'all' : 'selected'); setSelectedRefs([]); setFocusedBranch(undefined); setMaxCommits(PAGE_SIZE) }}
            onSavePreset={savePreset}
            onReset={() => { cancelGraphRead(); setRefFilter('all'); setStartup('all'); setSelectedRefs([]); setFocusedBranch(undefined); setIncludeAll(true); setFirstParent(false); setBranchGlob(''); setMaxCommits(PAGE_SIZE) }}
            onClose={() => setSheet(undefined)} />
        )}
        {sheet === 'settings' && (
          <Dropdown label={t('toolbar.settings')} tall>
            <div className={css.sheetHeader}>
              <span className={css.sheetTitle}>{t('toolbar.settings')}</span>
              <button type="button" className={css.iconButton} onClick={() => setSheet(undefined)} title={t('common.close')} aria-label={t('common.close')}><CloseGlyph /></button>
            </div>
            <div className={css.dropdownBody}>
              {remoteOperation && <RemoteSettings controls={remoteControls} t={t} hidden={display.hiddenRemotes} onToggle={name =>
                setDisplay(current => ({ ...current, hiddenRemotes: current.hiddenRemotes.includes(name)
                  ? current.hiddenRemotes.filter(item => item !== name) : [...current.hiddenRemotes, name] }))} />}
              {snapshot && snapshot.state !== 'not-git' && <IssueSettings key={snapshot.path} rules={issueRules} commits={snapshot.commits} t={t} />}
              <SettingsPanel settings={display} onChange={changeDisplaySettings}
                hiddenHashes={hiddenHashes}
                onUnhide={hash => setHiddenHashes(current => hash === undefined ? [] : current.filter(item => item !== hash))}
                diagnostics={`build ${BUILD_ID} · ${measuredOk ? '已测量' : '等距回退'} · ${measureLog.current} · 节点 ${layout.nodes.length}`} />
            </div>
            <div className={css.sheetFooter}>
              <button type="button" className={css.secondaryButton} onClick={() => changeDisplaySettings(DEFAULT_DISPLAY_SETTINGS)}>{t('settings.reset')}</button>
              <button type="button" className={css.secondaryButton} onClick={() => setSheet(undefined)}>{t('settings.close')}</button>
            </div>
          </Dropdown>
        )}
      </header>

      {focusedBranch !== undefined && (
        <div className={css.hint} role="status">
          <span>{t('branch.focusActive', { name: focusedBranch.replace(/^refs\/(heads|remotes)\//u, '') })}</span>
          <button type="button" className={css.linkButton} onClick={clearBranchFocus}>{t('branch.showAll')}</button>
        </div>
      )}
      {focusedBranch === undefined && selectedRefs.length > 0 && (
        <div className={css.hint} role="status" data-branch-filter-active={selectedRefs.length}>
          <span>{t('branch.filterActive', { count: selectedRefs.length })}</span>
          <button type="button" className={css.linkButton} onClick={clearBranchFocus}>{t('branch.showAll')}</button>
        </div>
      )}
      {branchGlob.trim().length > 0 && snapshot?.state === 'ready' && snapshot.commits.length === 0 && (
        <div className={css.hint} role="status">{t('filter.presetNoMatch', { name: branchGlob })}</div>
      )}

      {findOpen && (
        <div className={css.findStrip}>
          <input ref={findInput} className={css.findStripInput} type="search" value={findText} onChange={event => {
            protectLocateSelection.current = false
            invalidateLocate()
            locationSequence.current += 1
            locateController.current?.abort()
            setFindText(event.target.value)
            setFindIndex(0)
            setFindNavigation(current => current + 1)
          }} onKeyDown={event => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            if (!findRegex && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/iu.test(findText.trim())) locateExactHash(findText)
            else findStep(event.shiftKey ? -1 : 1)
          }} placeholder={t('find.placeholder')} autoFocus aria-label={t('find.aria')} />
          <button type="button" className={css.iconButton} aria-pressed={findCase} title={t('find.case')} aria-label={t('find.case')}
            onClick={() => { protectLocateSelection.current = false; invalidateLocate(); setFindCase(current => !current); setFindIndex(0); setFindNavigation(current => current + 1) }}>Aa</button>
          <button type="button" className={css.iconButton} aria-pressed={findRegex} title={t('find.regex')} aria-label={t('find.regex')}
            onClick={() => { protectLocateSelection.current = false; invalidateLocate(); setFindRegex(current => !current); setFindIndex(0); setFindNavigation(current => current + 1) }}>.*</button>
          <FindBar count={findMatches.length} index={findMatches.length === 0 ? 0 : findIndex} onPrev={() => findStep(-1)} onNext={() => findStep(1)}
            onClear={closeFind} />
        </div>
      )}
      {findOpen && findError !== undefined && <div className={css.error} role="alert">{findError}</div>}
      {findOpen && findError === undefined && snapshot?.hasMore === true && (
        <div className={css.hint} role="status" data-find-loaded-only>{t('find.loadedOnly', { count: snapshot.commits.length })}</div>
      )}

      {/* Everything below the chrome. Every secondary surface is anchored to
          the bar above, so nothing here takes the graph over. */}
      <div className={css.body}>
        {listingError !== undefined && <div className={css.error} role="status">{t('repository.error', { message: listingError })}
          <button type="button" className={css.secondaryButton} onClick={refreshRepositories}>{t('common.retry')}</button></div>}
        {error !== undefined && <div className={css.error} role="alert">{t('error.graph', { message: error })}<button type="button" className={css.secondaryButton} onClick={() => void refresh()} disabled={loading}>{t('common.retry')}</button></div>}
        {externalOpenError !== undefined && <div className={css.error} role="alert" data-external-open-error>{externalOpenError}
          <button type="button" className={css.secondaryButton} onClick={() => setExternalOpenError(undefined)}>{t('common.close')}</button></div>}
        {mergeDialog && remoteControls.settings && <RemoteDialog form={mergeDialog}
          settings={remoteControls.settings} t={t} close={() => setMergeDialog(undefined)} submit={async action => {
            if (await remoteControls.run(action) && action.action === 'cherryPick' && action.noCommit) {
              invalidateLocate()
              setViewingFile(undefined)
              setSelectedHash(undefined)
              setWorkingTreeFile(undefined)
              setComparison(undefined)
              setShowWorkingTree(true)
            }
          }} />}
        {pullTarget && remoteControls.settings && <RemoteDialog form={{ action: 'pullBranch', target: pullTarget.target }}
          settings={remoteControls.settings} t={t} close={() => setPullTarget(undefined)} submit={remoteControls.run} />}
        {pushTarget && remoteControls.settings && <RemoteDialog form={{ action: 'pushBranch', branch: pushTarget.branch.name, hash: pushTarget.branch.hash }}
          settings={remoteControls.settings} t={t} close={() => setPushTarget(undefined)} submit={remoteControls.run} />}
        {fetchTarget && remoteControls.settings && <RemoteDialog form={{ action: 'fetchBranch', target: fetchTarget.target }}
          settings={remoteControls.settings} t={t} close={() => setFetchTarget(undefined)} submit={remoteControls.run} />}
        {!remoteControls.dismissed && (remoteControls.pending || remoteControls.error) && <RemoteFeedback controls={remoteControls} t={t} />}
        {checkoutError !== undefined && <div className={css.error} role="alert" data-checkout-feedback="failed">{t(detaching ? 'commit.checkoutFailed' : 'branch.checkoutFailed', { message: checkoutError })}</div>}
        {checkoutReadFailed && <div className={css.error} role="alert" data-checkout-feedback="read-failed">{t('branch.checkoutReadFailed')}</div>}
        {createReadFailed && <div className={css.error} role="alert" data-create-branch-feedback="read-failed">{t('createBranch.readFailed')}</div>}
        {tagReadFailed && <div className={css.error} role="alert" data-add-tag-feedback="read-failed">{t('addTag.readFailed')}</div>}
        {tagNotice !== undefined && tagNoticeFailedPushes.length > 0 && <div className={css.error} role="alert"
          data-add-tag-feedback="push-failed" data-add-tag-push-failed data-add-tag-local-created="true"
          data-add-tag-result={tagNotice.name} data-tag-feedback="push-failed" data-tag-name={tagNotice.name}>
          {t('addTag.pushFailedLocal', { name: tagNotice.name })}
          {tagNoticeFailedPushes.map(remote => <span key={remote.remote} data-add-tag-push-failure={remote.remote}>
            {t('tag.pushRemoteFailed', { remote: remote.remote, message: remote.reason ?? t('common.unknown') })}
          </span>)}
        </div>}
        {tagNotice !== undefined && tagNoticeFailedPushes.length === 0 && <div className={css.hint} role="status" data-add-tag-feedback="success"
          data-add-tag-result={tagNotice.name} data-add-tag-target={tagNotice.targetHash}
          data-add-tag-annotated={tagNotice.annotated} data-tag-feedback="success" data-tag-name={tagNotice.name}
          {...(tagNotice.push === undefined ? {} : { 'data-tag-push-feedback': 'success' })}>
          {tagNotice.push === undefined ? t('addTag.success', {
            name: tagNotice.name,
            target: shortHash(tagNotice.targetHash),
            type: tagNotice.annotated ? t('addTag.annotated') : t('addTag.lightweight'),
          }) : t('addTag.successPushed', {
            name: tagNotice.name,
            target: shortHash(tagNotice.targetHash),
            remotes: tagNotice.push.remotes.map(remote => remote.remote).join(', '),
          })}
        </div>}
        {tagPushNotice !== undefined && <div className={css.hint} role="status" data-tag-push-feedback="success"
          data-tag-push-feedback-name={tagPushNotice.name}>
          {t('tag.pushSuccess', {
            name: tagPushNotice.name,
            remotes: tagPushNotice.remotes.map(remote => remote.remote).join(', '),
          })}
        </div>}
        {renameReadFailed && <div className={css.error} role="alert" data-rename-branch-feedback="read-failed">{t('renameBranch.readFailed')}</div>}
        {renameNotice !== undefined && <div className={css.hint} role="status" data-rename-branch-feedback="success"
          data-rename-branch-result={renameNotice.branch} data-rename-branch-ref={renameNotice.ref}
          data-rename-branch-tip={renameNotice.tip} data-rename-branch-head={renameNotice.head ?? undefined}>
          {t('renameBranch.success', {
            branch: renameNotice.branch,
            tip: shortHash(renameNotice.tip),
            head: renameNotice.head === null ? t('common.unknown') : shortHash(renameNotice.head),
          })}
        </div>}
        {createNotice !== undefined && <div className={css.hint} role="status" data-create-branch-feedback="success"
          data-create-branch-result={createNotice.branch} data-create-branch-tip={createNotice.tip}
          data-create-branch-head={createNotice.head ?? undefined} data-create-branch-checked-out={createNotice.checkedOut}>
          {createNotice.checkedOut
            ? t('createBranch.successCheckedOut', {
              branch: createNotice.branch,
              head: createNotice.head === null ? t('common.unknown') : shortHash(createNotice.head),
            })
            : t('createBranch.success', {
              branch: createNotice.branch,
              tip: shortHash(createNotice.tip),
              head: createNotice.head === null ? t('common.unknown') : shortHash(createNotice.head),
            })}
        </div>}
        {checkoutPending !== undefined && <div className={css.hint} role="status" data-checkout-feedback="pending">{t('branch.checkoutPending', { name: checkoutPending })}</div>}
        {checkoutNotice !== undefined && <div className={css.hint} role="status" data-checkout-feedback="success" data-checkout-ref={checkoutNotice.branch}
          {...(checkoutNotice.upstream === undefined ? {} : { 'data-tracking-feedback': 'success' })}>
          {checkoutNotice.upstream !== undefined
            ? t(checkoutNotice.created ? 'tracking.success' : 'tracking.successExisting', {
              branch: checkoutNotice.branch,
              head: shortHash(checkoutNotice.head),
              upstream: checkoutNotice.upstream ?? t('tracking.noUpstream'),
            })
            : checkoutNotice.alreadyCurrent ? t('branch.checkoutAlready', { branch: checkoutNotice.branch })
              : t('branch.checkoutSuccess', { branch: checkoutNotice.branch, head: shortHash(checkoutNotice.head) })}
        </div>}
        {replay && <div className={css.hint} role="status" data-active-replay={replay.kind}>
          {t(`remote.active.${replay.kind}`)} · {shortHash(replay.commitHash)}
          {(['continue', 'skip', 'abort'] as const).filter(step => step !== 'continue' || !replay.conflicts).map(step =>
            <button type="button" key={step} disabled={writePending} onClick={() => setMergeDialog({ action: 'recoverReplay', active: replay, step })}>{t(`remote.step.${step}`)}</button>)}
        </div>}
        {activeMerge && <div className={css.hint} role="status" data-active-merge>
          {t(activeMerge.conflicts ? 'remote.mergeConflicts' : 'remote.mergeReady')}
          {!activeMerge.conflicts && <button type="button" disabled={writePending} onClick={() => setMergeDialog({ action: 'continueMerge', active: activeMerge })}>{t('remote.submit.continueMerge')}</button>}
          <button type="button" disabled={writePending} onClick={() => setMergeDialog({ action: 'abortMerge', active: activeMerge })}>{t('remote.submit.abortMerge')}</button>
        </div>}
        {remoteControls.mergeResult && !activeMerge && <div className={css.hint} role="status" data-merge-result>
          {t(`remote.mergeResult.${remoteControls.mergeResult}`)}
          <button type="button" className={css.linkButton} onClick={remoteControls.clearMergeResult}>{t('common.close')}</button>
        </div>}
        {remoteControls.pullResult && <div className={css.hint} data-pull-result role="status">
          {remoteControls.pullResult.before === remoteControls.pullResult.after ? t('remote.pullCurrent')
            : t('remote.pullAdvanced', { before: shortHash(remoteControls.pullResult.before), after: shortHash(remoteControls.pullResult.after) })}
          <button type="button" className={css.linkButton} onClick={remoteControls.clearPullResult}>{t('common.close')}</button>
        </div>}
        {navigationHint !== undefined && <div className={css.hint} role="status">{navigationHint}<button type="button" className={css.linkButton} onClick={() => setNavigationHint(undefined)}>{t('common.close')}</button></div>}
        {display.showAvatars && authorAvatars.error !== undefined && <div className={css.hint} role="status">{t('avatar.error')}</div>}
        {refFilter !== 'all' && <div className={css.hint} role="status">{t('refs.filterHint')}</div>}
        {refFilter === 'remote' && <div className={css.hint}>{t('refs.remoteHint')}</div>}
        {loading && snapshot === undefined && <div className={css.pending}>{t('status.loadingGraph')}</div>}
        {!loading && error === undefined && unselected && (
          <div className={css.pending} data-repository-empty>{t('repository.noneHint')}</div>
        )}
        {!loading && error === undefined && snapshot !== undefined && visibleCommits.length === 0 && (
          <div className={css.pending}>
            {snapshot.state === 'not-git' && t('status.notGit')}
            {snapshot.state === 'empty' && t('status.empty')}
            {snapshot.state === 'ready' && t('status.noMatches')}
          </div>
        )}

        {hasGraphRows && snapshot !== undefined && (
          <>
            <div className={css.graphPanel} ref={panelRef} onScroll={onPanelScroll}>
              <div className={css.graphHeader}>{t('column.graph')}</div>
              <div className={css.commitHeader} tabIndex={0} aria-label={t('column.settings')}
                onContextMenu={event => {
                  event.preventDefault()
                  event.stopPropagation()
                  dismissCommitHover()
                  sheetTrigger.current = event.currentTarget
                  setColumnMenuPoint({ x: event.clientX, y: event.clientY })
                  setSheet('columns')
                }} onKeyDown={event => {
                  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
                  event.preventDefault()
                  event.stopPropagation()
                  const box = event.currentTarget.getBoundingClientRect()
                  dismissCommitHover()
                  sheetTrigger.current = event.currentTarget
                  setColumnMenuPoint({ x: box.left, y: box.bottom })
                  setSheet('columns')
                }}>
                {columns.map(column => (
                  <span key={column} className={css.headerCell}>
                    {t(column === 'date' ? display.dateSource === 'author' ? 'details.authorDate' : 'details.committerDate' : column === 'hash' ? 'column.commit' : `column.${column}`)}
                    <ColumnResizer column={column} width={display.columnWidths[column]} onChange={resizeColumn} />
                  </span>
                ))}
              </div>
              <GraphSvg layout={layout} workingTreeChanged={snapshot.workingTree.changed} selectedHash={selectedHash} metrics={rowMetrics} onSelect={selectCommit}
                rowHeight={rowHeight} lineStyle={display.lineStyle} palette={display.palette} hoveredHash={hoveredHash} onHover={setHover}
                onCompare={compareWithSelected} onCommitMenu={(commit, source, point) => { openCommitMenu(commit, source, point) }} />
              {display.referenceAlignment === 'graph' && <GraphReferenceLabels layout={layout} metrics={rowMetrics} onExtent={reserveGraphRefs}
                remotes={snapshot.remotes} currentBranch={snapshot.branch} combine={display.combineReferences}
                showBranches={display.showBranches} showStashes={display.showStashes} />}
              <div className={css.commitList} ref={listRef}>
                {snapshot.workingTree.changed && (
                  <>
                    <button type="button" className={css.workingTreeRow} data-worktree-row title={t('worktree.open')} onClick={toggleWorkingTree} aria-expanded={showWorkingTree}>
                      <span className={css.commitDescription}><span className={css.headDot} />{t('worktree.title')}</span>
                      {display.showDate && <span className={css.commitDate}>—</span>}
                      {display.showAuthor && <span className={css.commitAuthor}>—</span>}
                      {display.showHash && <span className={`${css.hash} ${css.commitHash}`}>WORKTREE</span>}
                    </button>
                    {showWorkingTree && (
                      <div className={css.inlineDetails} data-inline-details>
                        {expansion}
                      </div>
                    )}
                  </>
                )}
                {visibleCommits.map(commit => (
                  <Fragment key={commit.hash}>
                  <CommitRow commit={commit} tabbable={commit.hash === tabbableHash} selected={commit.hash === selectedHash} display={display}
                    findActive={highlighted.has(commit.hash)} findCurrent={findMatches[findIndex]?.hash === commit.hash} onSelect={() => selectCommit(commit.hash)}
                    dimmed={(display.dimMerges && commit.parents.length > 1) || (display.dimNonHeadAncestors && headAncestorsKnown && !headAncestors.has(commit.hash))}
                    onCompare={() => compareWithSelected(commit.hash)}
                    onCommitMenu={(source, point) => openCommitMenu(commit, source, point)}
                    currentBranch={snapshot.branch} hovered={hoveredHash === commit.hash} remotes={snapshot.remotes}
                    avatar={display.showAvatars ? authorAvatars.images.get(avatarEmail(commit.email)) : undefined} />
                    {commit.hash === selectedHash && (
                      <div className={css.inlineDetails} data-inline-details>
                        {expansion}
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>
            </div>
          </>
        )}
        {standaloneFileViews}
        {canLoadMore && <button type="button" className={css.loadMore} onClick={loadMore} disabled={loading}>{loading ? t('toolbar.loading') : t('toolbar.loadMore')}</button>}
        {snapshot !== undefined && snapshot.state === 'ready' && !canLoadMore && visibleCommits.length > 0 && (
          <div className={css.historyStatus} data-history-status={snapshot.hasMore ? 'limit' : 'end'}>
            {snapshot.hasMore ? t('history.limit', { limit: MAX_COMMITS }) : t('history.end', { count: visibleCommits.length })}
          </div>
        )}
        {tagDetail !== undefined && <TagDetailsPanel tag={tagDetail.tag} markdown={display.richText} onClose={closeDetail}
          onLocate={hash => locateExactHash(hash)} />}
        {snapshot !== undefined && snapshot.state !== 'not-git' && <MetadataStrip readMetadata={metadata} readRevision={readRevision}
          showTags={display.showTags} showStashes={display.showStashes} onOpenTag={openTagDetail} onOpenStash={openStashDetail} />}
      </div>
      {hoveredCommit !== undefined && tooltipOpen && (
        <div ref={hoverTooltip} className={css.reachability} data-commit-reachability role="tooltip" aria-label={t('reachability.aria')}>
          <strong>{shortHash(hoveredCommit.hash)} · {hoveredCommit.subject || t('common.noSubject')}</strong>
          {hoveredReachability?.pending === true && <div role="status">{t('reachability.loading')}</div>}
          {hoveredReachability?.error !== undefined && <div role="status">{t('reachability.unknown')}</div>}
          {hoveredDisplay !== undefined && <>
            <div>{t('reachability.head')}: {hoveredDisplay.head ? 'HEAD' : hoveredDisplay.complete ? '—' : t('common.unknown')}</div>
            <div>{t('reachability.branch')}: {hoveredDisplay.branches.length > 0
              ? hoveredDisplay.branches.join(', ')
              : hoveredDisplay.complete ? '—' : t('common.unknown')}</div>
            <div>{t('reachability.tag')}: {hoveredDisplay.tags.length > 0
              ? hoveredDisplay.tags.join(', ')
              : hoveredDisplay.complete ? '—' : t('common.unknown')}</div>
            <div>{t('reachability.stash')}: {hoveredDisplay.complete
              ? (hoveredDisplay.stashes.join(', ') || '—')
              : t('common.unknown')}</div>
            {!hoveredDisplay.complete && <div>{t('reachability.incomplete')}</div>}
            {hoveredDisplay.unreachable && <div>{t('reachability.none')}</div>}
          </>}
          {hoveredReachability === undefined && hoveredDisplay === undefined && <div>{t('reachability.loading')}</div>}
          <div>{t('reachability.loadedOnly')}</div>
        </div>
      )}
      {sheet === 'columns' && columnMenuPoint !== undefined && <ColumnContextMenu point={columnMenuPoint} display={display} sort={sort}
        onDisplay={key => setDisplay(current => ({ ...current, [key]: !current[key] }))}
        onSort={value => { cancelGraphRead(); setSort(value); setMaxCommits(display.historyInitial) }}
        onClose={() => { setSheet(undefined); sheetTrigger.current?.focus({ preventScroll: true }) }} />}
      {fileMenu !== undefined && (
        <FileContextMenu menu={fileMenu} onClose={closeFileMenu}
          canOpenExternal={externalOpen === 'available' && fileMenu.change.type !== 'D'}
          onDiff={() => runFileMenuAction('diff')}
          onHistory={() => runFileMenuAction('history')}
          onCompareWorking={() => runFileMenuAction('compare-working')}
          onOpenWorking={() => runFileMenuAction('open-working')}
          onOpenExternal={() => runFileMenuAction('open-external')}
          onCopyRelative={() => runFileMenuAction('copy-relative')}
          onCopyAbsolute={() => runFileMenuAction('copy-absolute')} />
      )}
      {branchMenu !== undefined && (
        <BranchContextMenu menu={branchMenu} canCheckout={canCheckout(branchMenu.branch)} canTrack={canTrack(branchMenu.branch)}
          canRename={canRenameBranch(branchMenu.branch)}
          onMerge={mergeBranch && snapshot?.head ? () => {
            closeBranchMenu(true)
            openMerge(branchRef(mergeBranch), mergeBranch.hash)
          } : undefined}
          onPullBranch={pullCandidate ? () => {
            closeBranchMenu(true)
            setSheet(undefined)
            setPullTarget({ target: pullCandidate, source: branchMenu.source })
          } : undefined}
          onPushBranch={branchMenu.branch.kind === 'local' && remoteControls.settings?.showPushBranch && remoteControls.settings.remotes.length > 0
            ? () => { closeBranchMenu(true); setSheet(undefined); setPushTarget(branchMenu) } : undefined}
          onFetchBranch={fetchCandidate ? () => {
            closeBranchMenu(true)
            setSheet(undefined)
            setFetchTarget({ target: fetchCandidate, source: branchMenu.source })
          } : undefined}
          filterActive={selectedRefs.includes(branchRef(branchMenu.branch))}
          checkoutPending={writePending}
          onFocus={focusBranchFromMenu} onCheckout={checkoutFromMenu}
          onTrack={() => {
            const target = branchMenu.branch
            const source = branchMenu.source
            const fallback = () => branchMenu.fallback
            setBranchMenu(undefined)
            openTrackingCheckout(target, source, fallback)
          }}
          onRename={() => {
            const target = branchMenu.branch
            const source = branchMenu.source
            const fallback = () => branchMenu.fallback
            setBranchMenu(undefined)
            openRenameBranch(target, source, fallback)
          }}
          onFilter={() => {
            const target = branchMenu.branch
            closeBranchMenu(true)
            toggleBranchFilter(target)
          }}
          onCopy={copyBranchName} onClose={closeBranchMenu} />
      )}
      {commitMenu !== undefined && (
        <CommitContextMenu menu={commitMenu} compareAvailable={selectedHash !== undefined && selectedHash !== commitMenu.commit.hash}
          compareWorkingAvailable={snapshot !== undefined}
          showCopyHash={display.menuCopyHash} showCopySubject={display.menuCopySubject}
          showCompare={display.menuCompare} showCompareWorking={display.menuCompareWorktree} showHide={display.menuHide}
          onCopyHash={() => copyCommitText(commitMenu.commit.hash)}
          onCopySubject={() => copyCommitText(commitMenu.commit.subject)}
          onCompare={runCommitMenuCompare}
          onCompareWorking={() => compareWithWorkingTree(commitMenu.commit.hash)}
          onHide={() => setHiddenHashes(current => current.includes(commitMenu.commit.hash) ? current : [...current, commitMenu.commit.hash])}
          onAddTag={() => {
            const target = commitMenu
            openAddTag(target.commit, target.source, () => target.fallback)
          }}
          alwaysAccept={acceptsCommitCheckout()} writePending={writePending}
          onCherryPick={snapshot?.head && remoteControls.settings?.replay.cherryPick ? () => openReplay('cherryPick') : undefined}
          onRevert={snapshot?.head && remoteControls.settings?.replay.revert ? () => openReplay('revert') : undefined}
          onMerge={snapshot?.head && remoteControls.settings?.merge.commit ? () => openMerge(commitMenu.commit.hash, commitMenu.commit.hash) : undefined}
          onCheckoutCommit={checkoutCommit && snapshot?.state === 'ready' ? () => {
            if (acceptsCommitCheckout()) runCheckout(commitMenu.commit.hash)
            else setCommitConfirmation({ menu: commitMenu, path: snapshot.path })
          } : undefined}
          onCreateBranch={() => {
            const target = commitMenu
            openCreateBranch(target.commit, target.source, () => target.fallback)
          }}
          onClose={closeCommitMenu} />
      )}
      {commitConfirmation && commitConfirmation.path === snapshot?.path && <CheckoutCommitDialog
        hash={commitConfirmation.menu.commit.hash} onCancel={() => {
          const { source, fallback } = commitConfirmation.menu
          setCommitConfirmation(undefined)
          if (source.isConnected) source.focus()
          else fallback?.focus()
        }} onConfirm={alwaysAccept => {
          if (alwaysAccept) {
            try { window.localStorage.setItem(CHECKOUT_CONFIRMATION_KEY, 'true') } catch { /* Keep confirmation on when storage is unavailable. */ }
          }
          setCommitConfirmation(undefined)
          runCheckout(commitConfirmation.menu.commit.hash)
        }} />}
      {createDialog !== undefined && (
        <CreateBranchDialog key={`${createDialog.repositoryPath}:${createDialog.commit.hash}`} dialog={createDialog}
          pending={createPending} error={createError}
          onCancel={() => closeCreateDialog(true)} onSubmit={runCreateBranch} />
      )}
      {stashMenu && <ReferenceMenu kind="stash" menu={stashMenu} label={stashMenu.stash?.selector ?? t('worktree.title')} onClose={() => setStashMenu(undefined)}
        items={stashMenu.stash ? visibleStashActions.map((action, index) => ({
          action, label: t(`remote.${action}`), separator: index > 0 && (action === 'copyName' || action === 'copyHash') && visibleStashActions[index - 1] !== 'copyName',
          run: () => {
            const stash = stashMenu.stash!
            stashMenu.source.focus()
            setStashMenu(undefined)
            if (action === 'copyName' || action === 'copyHash') {
              const value = action === 'copyName' ? stash.selector : stash.hash
              void copyFilePath(value, value, stashMenu.point)
            } else setMergeDialog({ action, stash })
          },
        })) : [{ action: 'pushStash', label: t('remote.pushStash'), run: () => {
          stashMenu.source.focus()
          setStashMenu(undefined)
          setMergeDialog({ action: 'pushStash' })
        } }]} />}
      {tagMenu !== undefined && (
        <TagContextMenu menu={tagMenu}
          hasRemotes={(snapshot?.remotes.length ?? 0) > 0}
          onAction={action => {
            if (action === 'details') openTagDetail(tagMenu.tag.name)
            else if (action === 'copy') void copyCommitText(tagMenu.tag.name)
            else openTagAction(tagMenu, action)
          }}
          onClose={closeTagMenu} />
      )}
      {tagDialog !== undefined && tagDialogView !== undefined && (
        <AddTagDialog key={`${tagDialog.repositoryPath}:${tagDialog.commit.hash}`} dialog={tagDialogView}
          collision={tagCollision} pending={tagPending} error={tagError}
          onCancel={() => closeAddTag(true)} onSubmit={runAddTag}
          onOverwrite={overwriteTag} onRename={renameCollidingTag} />
      )}
      {tagPushDialog !== undefined && (
        <TagActionDialog key={`${tagPushDialog.repositoryPath}:${tagPushDialog.tag.name}:${tagPushDialog.tag.objectHash}`}
          dialog={tagPushDialog} pending={tagPushPending} error={tagPushError} results={tagPushResults}
          onCancel={() => closeTagPush(true)} onSubmit={runTagPush}
          onDelete={remote => void runTagAction({ action: 'delete', remote })}
          onArchive={format => void runTagAction({ action: 'archive', format })} />
      )}
      {renameDialog !== undefined && (
        <RenameBranchDialog key={`${renameDialog.repositoryPath}:${renameDialog.ref}:${renameDialog.tip}`} dialog={renameDialog}
          pending={renamePending} error={renameError}
          onCancel={() => closeRenameBranch(true)} onSubmit={runRenameBranch} />
      )}
      {trackingDialog !== undefined && snapshot !== undefined && (
        <TrackingCheckoutDialog key={`${branchRef(trackingDialog.branch)}:${trackingDialog.branch.hash}`} branch={trackingDialog.branch}
          branches={snapshot.branches} remotes={snapshot.remotes} pending={trackingPending} error={trackingError}
          onCancel={() => closeTrackingDialog(true)} onSubmit={runTrackingCheckout} />
      )}
      {copyNotice !== undefined && (
        <span className={css.copyNotice} role="status" aria-live="polite" data-branch-copy-feedback data-copy-state={copyNotice.state}
          style={floatingPoint(copyNotice.point.x + 2, copyNotice.point.y + 2, 220, 34)}>
          {copyNotice.state === 'copied' ? t('common.copied') : t('common.copyFailed')} · {copyNotice.name}
        </span>
      )}
    </section>
    </StashOpenContext.Provider>
    </TagMenuContext.Provider>
    </TagOpenContext.Provider>    </FileMenuContext.Provider>
    </TrackingCheckoutContext.Provider>
    </BranchCheckoutContext.Provider>
    </BranchMenuContext.Provider>
    </IssueContext.Provider>
  )
}
