import { Fragment, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { GitGraphFileDiff } from '../domain.ts'
import { diffBlocks, type DiffCell, type Range } from './diff-model.ts'
import { highlightedLine, syntaxLanguage } from './highlight.tsx'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

function renderText(path: string, cell: DiffCell, matches: Range[]) {
  const text = cell.line.content
  if (!matches.length && !cell.edits.length) return highlightedLine(path, text)
  const parts: ReactNode[] = []
  let cursor = 0
  for (const [start, end] of matches.length ? matches : cell.edits) {
    if (cursor < start) parts.push(text.slice(cursor, start))
    parts.push(matches.length
      ? <mark key={start} data-hit>{text.slice(start, end)}</mark>
      : <span key={start} className="gg-edit">{text.slice(start, end)}</span>)
    cursor = end
  }
  parts.push(text.slice(cursor))
  return parts
}

function DiffHunkHeader({ header, label, expand }: { readonly header: string; readonly label: string; readonly expand?: (() => void) | undefined }) {
  const range = header.match(/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/)?.[0] ?? header
  const context = header.slice(range.length)
  return <div className={css.hunkHeader} title={header}>
    <span>{range}</span>
    {context && <span>{context}</span>}
    {expand && <button type="button" className={css.linkButton} title={label} aria-label={label} onClick={expand}>↕</button>}
  </div>
}

export function DiffBody({ diff, path = diff.path, layout, t, context, expand }: {
  readonly diff: GitGraphFileDiff
  readonly path?: string
  readonly layout: 'unified' | 'split'
  readonly t: GitGraphTranslate
  readonly context: number
  readonly expand: (lines: number) => void
}) {
  const viewer = useRef<HTMLDivElement>(null)
  const anchor = useRef<{ line: string; offset: number }>()
  const [query, setQuery] = useState('')
  const [hit, setHit] = useState(0)
  const [change, setChange] = useState(-1)
  const split = layout === 'split'
  function requestContext(lines: number) {
    const root = viewer.current
    if (root) {
      const top = root.getBoundingClientRect().top
      const visible = Array.from(root.querySelectorAll<HTMLElement>('[data-line-key]'))
        .find(el => el.getBoundingClientRect().top >= top + 24)
      if (visible?.dataset.lineKey) anchor.current = { line: visible.dataset.lineKey, offset: visible.getBoundingClientRect().top - top }
    }
    expand(lines)
  }
  const more = () => requestContext(Math.min(500, context === 3 ? 13 : context * 2))
  useLayoutEffect(() => {
    const root = viewer.current
    const saved = anchor.current
    if (!root || !saved) return
    anchor.current = undefined
    const el = root.querySelector<HTMLElement>('[data-line-key="' + saved.line + '"]')
    if (el) root.scrollTop += el.getBoundingClientRect().top - root.getBoundingClientRect().top - saved.offset
  }, [diff])
  const hunks = useMemo(() => diff.hunks.map(h => ({ header: h.header, blocks: diffBlocks(h.lines) })), [diff])
  const changes = hunks.reduce((n, h) => n + h.blocks.filter(block => block[0]?.[0]?.line.type !== 'context').length, 0)
  const search = useMemo(() => {
    const results = new Map<DiffCell, Range[]>()
    let count = 0
    if (query) {
      const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
      for (const h of hunks) for (const block of h.blocks) for (const row of block) for (const cell of row) {
        if (!cell || results.has(cell)) continue
        const ranges: Range[] = []
        for (const match of cell.line.content.matchAll(pattern)) {
          ranges.push([match.index, match.index + match[0].length])
          count++
        }
        results.set(cell, ranges)
      }
    }
    return { results, count }
  }, [hunks, query])
  const scroll = (el: HTMLElement | undefined) => {
    const root = viewer.current
    if (!root || !el) return
    root.scrollTop += el.getBoundingClientRect().top - root.getBoundingClientRect().top - Math.min(80, root.clientHeight / 3)
  }
  useLayoutEffect(() => {
    const hits = viewer.current?.querySelectorAll<HTMLElement>('[data-hit]')
    const current = hits?.[hit]
    if (!current) return
    current.setAttribute('data-current', '')
    scroll(current)
    return () => current.removeAttribute('data-current')
  }, [hit, search, layout])
  function jump(step: number) {
    const next = change < 0 ? (step > 0 ? 0 : changes - 1) : (change + step + changes) % changes
    setChange(next)
    scroll(viewer.current?.querySelectorAll<HTMLElement>('[data-change-block]')[next])
  }
  const moveHit = (step: number) => {
    if (search.count) setHit((hit + step + search.count) % search.count)
  }
  const line = (cell: DiffCell | undefined, side: 'old' | 'new' | 'both', key: number) => {
    if (!cell) return <div key={key} className="gg-gap" aria-hidden="true" />
    const { type, oldLine, newLine } = cell.line
    const marks = search.results.get(cell) ?? []
    return <div key={key} data-line-key={oldLine + ':' + newLine} className={css.diffLine + ' ' + (type === 'added' ? css.diffAdded : type === 'removed' ? css.diffRemoved : css.diffContext)} data-diff-type={type}>
      {side !== 'new' && <span className={css.diffLineNo}>{oldLine ?? ''}</span>}
      {side !== 'old' && <span className={css.diffLineNo}>{newLine ?? ''}</span>}
      <span className={css.diffMarker}>{type === 'added' ? '+' : type === 'removed' ? '−' : ' '}</span>
      <span className={css.diffContent}>{side === 'new' && type === 'context' && marks.length
        ? highlightedLine(path, cell.line.content) : renderText(path, cell, marks)}</span>
    </div>
  }
  const button = (label: string, icon: string, action: () => void, disabled = false) =>
    <button type="button" className={css.iconButton} onClick={action} title={label} aria-label={label} disabled={disabled}>{icon}</button>
  return <>
    <div className="gg-diff-tools">
      <input type="search" data-diff-search aria-label={t('details.searchDiff')} placeholder={t('details.searchDiff')}
        value={query} onChange={event => { setQuery(event.target.value); setHit(0) }}
        onKeyDown={event => {
          if (event.key === 'Enter') { event.preventDefault(); moveHit(event.shiftKey ? -1 : 1) }
          if (event.key === 'Escape') { setQuery(''); setHit(0) }
        }} />
      {query && <>
        <span role="status">{search.count ? hit + 1 : 0}/{search.count}</span>
        {button(t('details.prevHit'), '↑', () => moveHit(-1), !search.count)}
        {button(t('details.nextHit'), '↓', () => moveHit(1), !search.count)}
      </>}
      <span className="gg-diff-steps">
        {button(t('details.prevChange'), '‹', () => jump(-1), !changes)}
        <span>{change < 0 ? '–' : change + 1}/{changes}</span>
        {button(t('details.nextChange'), '›', () => jump(1), !changes)}
      </span>
      <button type="button" className={css.linkButton} title={t('details.expand')} aria-label={t('details.expand')}
        disabled={context >= 500} onClick={more}>±{context}</button>
      {context > 3 && button(t('details.collapseContext'), '↺', () => requestContext(3))}
    </div>
    <div ref={viewer} tabIndex={0} className={css.diffViewer} data-diff-viewer data-diff-layout={layout} data-syntax-language={syntaxLanguage(path)}>
      <div className={css.diffHeader} aria-hidden="true">
        <span className={css.diffLineNo}>{t('diff.old')}</span>
        <span className={css.diffLineNo}>{t('diff.new')}</span>
        {!split && <span>{t('diff.content')}</span>}
      </div>
      <div className={css.diffBody}>
        {hunks.map((hunk, index) => <Fragment key={index}>
          <DiffHunkHeader header={hunk.header} label={t('details.expand')} expand={context < 500 ? more : undefined} />
          {hunk.blocks.map((block, i) => {
            const unchanged = block[0]?.[0]?.line.type === 'context'
            if (unchanged && !split) return line(block[0]?.[0], 'both', i)
            return <div key={i} data-change-block={unchanged ? undefined : ''}>
              {split ? block.map(([a, b], j) => <div key={j} className="gg-pair">
                {line(a, 'old', 0)}{line(b, 'new', 1)}
              </div>) : <>
                {block.map(([a], j) => a && line(a, 'both', j))}
                {block.map(([, b], j) => b && line(b, 'both', j))}
              </>}
            </div>
          })}
        </Fragment>)}
      </div>
    </div>
  </>
}
