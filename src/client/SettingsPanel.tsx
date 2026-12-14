import { useState, type ReactNode } from 'react'
import { MAX_COMMITS } from '../domain.ts'
import { COLUMN_LIMITS, DEFAULT_DISPLAY_SETTINGS, type GitGraphDisplaySettings } from './settings.ts'
import type { GitGraphTranslate } from './locales.ts'
import { useGraphDialog } from './RemoteSettings.tsx'
import { css } from './styles.ts'

type Settings = GitGraphDisplaySettings
const pages = {
  graph: ['graphStyle', 'palette', 'combineReferences', 'showBranches', 'showTags', 'showStashes', 'dimNonHeadAncestors'],
  list: ['showDate', 'showAuthor', 'showHash', 'dateSource', 'dateFormat', 'richText', 'onlineAvatarsEnabled', 'avatarSource', 'columnWidths', 'fitDescription'],
  history: ['historyInitial', 'historyIncrement', 'historyAuto', 'historyReflog'],
  menu: ['menuCopyHash', 'menuCopySubject', 'menuCompare', 'menuCompareWorktree', 'menuHide'],
} as const satisfies Record<string, readonly (keyof Settings)[]>
type Page = keyof typeof pages | 'remote' | 'issue'
type ToggleKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings]

interface Props {
  t: GitGraphTranslate
  settings: Settings
  onChange: (next: Settings) => void
  onClose: () => void
  remote?: ReactNode
  issue?: ReactNode
  hiddenHashes: readonly string[]
  onUnhide: (hash?: string) => void
  diagnostics: string
  repository: string
}

function NumberField({ label, value, min = 1, max, onChange, ...attrs }: {
  label: string
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string>()
  return <label className="gg-row"><span>{label}</span>
    <input type="number" {...attrs} value={draft ?? value} min={min} max={max} aria-label={label}
      onChange={e => setDraft(e.currentTarget.value)}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
      onBlur={e => {
        const n = e.currentTarget.valueAsNumber
        if (Number.isSafeInteger(n) && n >= min && n <= max && n !== value) onChange(n)
        setDraft(undefined)
      }} />
  </label>
}

function ResetDialog({ t, cancel, apply }: { t: GitGraphTranslate; cancel: () => void; apply: () => void }) {
  const ref = useGraphDialog()
  return <dialog className={css.dialog} ref={ref} aria-label={t('settings.reset')} onCancel={cancel} onKeyDown={e => e.stopPropagation()}>
    <div className={css.dialogForm}>
      <strong className={css.dialogTitle}>{t('settings.reset')}</strong>
      <div className={css.dialogBody}>{t('settings.resetHint')}</div>
      <div className="gg-actions">
        <button type="button" className={css.secondaryButton} onClick={cancel}>{t('tag.pushCancel')}</button>
        <button type="button" className="gg-primary" onClick={apply}>{t('settings.reset')}</button>
      </div>
    </div>
  </dialog>
}

function Divider({ height, setHeight, label }: { height: number; setHeight: (v: number) => void; label: string }) {
  const resize = (value: number) => setHeight(Math.max(30, Math.min(85, Math.round(value))))
  return <div className="gg-divider" role="separator" tabIndex={0} aria-label={label} aria-orientation="horizontal"
    aria-valuenow={height} aria-valuemin={30} aria-valuemax={85}
    onDoubleClick={() => setHeight(62)}
    onKeyDown={e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
      e.preventDefault()
      resize(height + (e.key === 'ArrowUp' ? 4 : -4))
    }}
    onPointerDown={e => { if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId) }}
    onPointerMove={e => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      const bounds = e.currentTarget.closest('[data-git-graph]')?.getBoundingClientRect()
      if (bounds?.height) resize((bounds.bottom - e.clientY) * 100 / bounds.height)
    }} />
}

export function SettingsPanel({ t, settings: s, onChange, onClose, remote, issue, hiddenHashes, onUnhide, diagnostics, repository }: Props) {
  const [selected, select] = useState<Page>('graph')
  const [height, setHeight] = useState(62)
  const [confirm, setConfirm] = useState(false)
  const page = (selected === 'remote' && !remote) || (selected === 'issue' && !issue) ? 'graph' : selected
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...s, [key]: value })
  const resetPage = () => {
    if (page === 'remote' || page === 'issue') return
    const patch = Object.fromEntries(pages[page].map(key => [key, DEFAULT_DISPLAY_SETTINGS[key]]))
    onChange({ ...s, ...patch })
  }
  const tab = (id: Page, label: string) => <button type="button" data-settings-tab={id} aria-pressed={page === id}
    onClick={() => select(id)}>{label}</button>
  const toggle = (key: ToggleKey, label: string, attrs: Record<string, boolean> = {}) => <label className="gg-row">
    <span>{label}</span><input type="checkbox" {...attrs} checked={s[key]} onChange={e => update(key, e.currentTarget.checked)} />
  </label>
  const choice = <K extends 'graphStyle' | 'palette' | 'dateFormat' | 'dateSource' | 'avatarSource'>(key: K, label: string, options: readonly [Settings[K], string][]) =>
    <div className="gg-row"><span>{label}</span><div className="gg-segments" role="group" aria-label={label}>
      {options.map(([value, text]) => <button key={value} type="button" data-option={value} aria-pressed={s[key] === value} onClick={() => update(key, value)}>
        {key === 'palette' && <i aria-hidden="true" />}{text}
      </button>)}
    </div></div>
  const chips = (label: string, items: readonly [ToggleKey, string, string?][]) =>
    <div className="gg-row"><span>{label}</span><div className="gg-chips" role="group" aria-label={label}>
      {items.map(([key, text, attr]) => <label key={key}><input type="checkbox" {...(attr ? { [attr]: true } : {})}
        checked={s[key]} onChange={e => update(key, e.currentTarget.checked)} /><span>{text}</span></label>)}
    </div></div>

  return <div className="gg-settings" data-settings-panel role="dialog" aria-label={t('toolbar.settings')} style={{ flexBasis: height + '%' }}>
    <Divider height={height} setHeight={setHeight} label={t('settings.resize')} />
    <div className="gg-heading"><strong>{t('toolbar.settings')}</strong><span title={repository}>{repository}</span>
      <button type="button" aria-label={t('common.close')} onClick={onClose}>×</button></div>
    <div className="gg-content">
      <nav aria-label={t('toolbar.settings')}>
        <h3>{t('settings.appearance')}</h3>
        {tab('graph', t('settings.graphTab'))}
        {tab('list', t('settings.groupColumns'))}
        {tab('history', t('history.group'))}
        {tab('menu', t('settings.menuTab'))}
        {(remote || issue) && <h3>{t('settings.integration')}</h3>}
        {remote && tab('remote', t('remote.configuration'))}
        {issue && tab('issue', t('issue.title'))}
      </nav>
      <div className="gg-page" key={page} data-settings-page={page}>
        {page === 'graph' && <>
          <h3>{t('settings.groupGraph')}</h3>
          {choice('graphStyle', t('settings.graphStyle'), [['full', t('settings.full') + ' · 36px'], ['compact', t('settings.compact') + ' · 28px']])}
          {choice('palette', t('settings.palette'), [['classic', t('settings.classic')], ['accessible', t('settings.accessible')]])}
          {toggle('dimNonHeadAncestors', t('settings.dimNonHead'))}
          <h3>{t('settings.groupRefs')}</h3>
          {chips(t('settings.labels'), [['showBranches', t('history.showBranches'), 'data-history-show-branches'], ['showTags', t('history.showTags'), 'data-history-show-tags'], ['showStashes', t('history.showStashes'), 'data-history-show-stashes']])}
          {toggle('combineReferences', t('settings.combineReferences'))}
          {hiddenHashes.length > 0 && <div data-hidden-objects>
            <div className="gg-row"><strong>{t('settings.hiddenCount', { count: hiddenHashes.length })}</strong>
              <button type="button" data-unhide-all onClick={() => onUnhide()}>{t('settings.unhideAll')}</button></div>
            {hiddenHashes.map(hash => <button type="button" key={hash} title={hash} data-unhide-hash={hash}
              onClick={() => onUnhide(hash)}>{t('settings.unhide', { hash: hash.slice(0, 8) })}</button>)}
          </div>}
          <details><summary>{t('settings.diagnostics')}</summary><p className={css.mono} data-build-id>{diagnostics}</p></details>
        </>}
        {page === 'list' && <>
          <h3>{t('settings.groupColumns')}</h3>
          {chips(t('settings.columns'), [['showDate', t('settings.showDate')], ['showAuthor', t('settings.showAuthor')], ['showHash', t('settings.showHash')]])}
          {choice('dateSource', t('settings.dateSource'), [['author', t('details.authorDate')], ['committer', t('details.committerDate')]])}
          {choice('dateFormat', t('settings.dateFormat'), [['short', t('settings.short')], ['full', t('settings.full')], ['local', t('settings.local')]])}
          {toggle('richText', t('settings.richText'))}
          <h3>{t('settings.groupAuthor')}</h3>
          {toggle('onlineAvatarsEnabled', t('settings.showAvatars'))}
          {choice('avatarSource', t('settings.avatarSource'), [['auto', t('settings.avatarAuto')], ['gravatar', t('settings.avatarGravatar')]])}
          <p>{t('settings.avatarHint')}</p>
          <details><summary>{t('settings.widths')}</summary>
            {toggle('fitDescription', t('settings.fit'))}
            {(['description', 'date', 'author', 'hash'] as const).map(key =>
              <NumberField key={key} label={key === 'hash' ? 'Hash' : t(`column.${key}`)}
                min={COLUMN_LIMITS[key][0]} max={COLUMN_LIMITS[key][1]} value={s.columnWidths[key]}
                onChange={value => update('columnWidths', { ...s.columnWidths, [key]: value })} />)}
          </details>
        </>}
        {page === 'history' && <>
          <h3>{t('history.group')}</h3>
          <NumberField data-history-initial label={t('history.initial')} max={MAX_COMMITS} value={s.historyInitial} onChange={v => update('historyInitial', v)} />
          <NumberField data-history-increment label={t('history.increment')} max={500} value={s.historyIncrement} onChange={v => update('historyIncrement', v)} />
          {toggle('historyAuto', t('history.auto'), { 'data-history-auto': true })}
          {toggle('historyReflog', t('history.reflog'), { 'data-history-reflog': true })}
        </>}
        {page === 'menu' && <>
          <h3>{t('settings.groupMenu')}</h3>
          {toggle('menuCopyHash', t('settings.menuCopyHash'))}
          {toggle('menuCopySubject', t('settings.menuCopySubject'))}
          {toggle('menuCompare', t('settings.menuCompare'))}
          {toggle('menuCompareWorktree', t('settings.menuCompareWorktree'))}
          {toggle('menuHide', t('settings.menuHide'), { 'data-graph-menu-hide': true })}
        </>}
        {page === 'remote' && remote}
        {page === 'issue' && issue}
      </div>
    </div>
    <div className="gg-actions">
      <button type="button" onClick={() => setConfirm(true)}>{t('settings.reset')}</button>
      {page !== 'remote' && page !== 'issue' && <button type="button" data-reset-page onClick={resetPage}>{t('settings.resetPage')}</button>}
      <button type="button" className="gg-primary" onClick={onClose}>{t('settings.close')}</button>
    </div>
    {confirm && <ResetDialog t={t} cancel={() => setConfirm(false)} apply={() => { onChange(DEFAULT_DISPLAY_SETTINGS); setConfirm(false) }} />}
  </div>
}
