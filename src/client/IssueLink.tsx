import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CompiledIssueRule } from './issue-linking.ts'
import type { GitGraphTranslate } from './locales.ts'
import { css } from './styles.ts'

export const IssueContext = createContext<{ rule: CompiledIssueRule; t: GitGraphTranslate } | null>(null)

export function IssueLink({ href, label }: { href: string; label: string }) {
  const context = useContext(IssueContext)
  const anchor = useRef<HTMLAnchorElement>(null)
  const menu = useRef<HTMLSpanElement>(null)
  const [point, setPoint] = useState<{ x: number; y: number }>()
  const [copyError, setCopyError] = useState(false)
  function close() {
    setPoint(undefined)
    setCopyError(false)
    anchor.current?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (!menu.current || !point) return
    const box = menu.current.getBoundingClientRect()
    menu.current.style.left = Math.max(4, Math.min(point.x, innerWidth - box.width - 4)) + 'px'
    menu.current.style.top = Math.max(4, Math.min(point.y, innerHeight - box.height - 4)) + 'px'
    menu.current.querySelector('button')?.focus({ preventScroll: true })
  }, [point])
  useEffect(() => {
    if (!point) return
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return
      setPoint(undefined)
    }
    document.addEventListener('pointerdown', dismiss, true)
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [point])
  return <><a ref={anchor} href={href} data-issue-link target="_blank" rel="noopener noreferrer" tabIndex={-1}
    onClick={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}
    onContextMenu={event => {
      event.preventDefault()
      event.stopPropagation()
      const rect = event.currentTarget.getBoundingClientRect()
      setCopyError(false)
      setPoint({ x: event.clientX || rect.left, y: event.clientY || rect.bottom })
    }}>{label}</a>
    {point && context && <span ref={menu} className={css.contextMenu} role="menu" data-git-graph-context-menu data-issue-menu
      style={{ left: point.x, top: point.y }} onClick={event => event.stopPropagation()}
      onKeyDown={event => {
        event.stopPropagation()
        if (event.key === 'Escape' || event.key === 'Tab') { close(); return }
        const items = event.currentTarget.querySelectorAll('button')
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          items[document.activeElement === items[0] ? 1 : 0]?.focus()
        }
      }}>
      <button type="button" role="menuitem" className={css.contextMenuItem} onClick={() => { anchor.current?.click(); close() }}>{context.t('issue.open')}</button>
      <button type="button" role="menuitem" className={css.contextMenuItem} onClick={async () => {
        if (!anchor.current) return
        try { await navigator.clipboard.writeText(anchor.current.href); close() }
        catch { setCopyError(true) }
      }}>{context.t('issue.copy')}</button>
      {copyError && <span role="alert">{context.t('common.copyFailed')}</span>}
    </span>}
  </>
}
