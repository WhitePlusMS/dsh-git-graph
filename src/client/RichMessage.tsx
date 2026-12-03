import { Fragment, useContext, type ReactNode } from 'react'
import { IssueContext, IssueLink } from './IssueLink.tsx'
import { issueMatches } from './issue-linking.ts'
import { css } from './styles.ts'

export interface MessageToken {
  readonly kind: 'text' | 'code' | 'strong' | 'em' | 'link'
  readonly value: string
}

/** A deliberately small, inert emoji shortcode map (no HTML is ever parsed). */
const EMOJI: Readonly<Record<string, string>> = {
  rocket: '🚀', sparkles: '✨', tada: '🎉', fire: '🔥', bug: '🐛', warning: '⚠️',
  white_check_mark: '✅', heavy_check_mark: '✔️', x: '❌', memo: '📝', package: '📦',
  lock: '🔒', key: '🔑', wrench: '🔧', hammer: '🔨', eyes: '👀', heart: '❤️',
  '+1': '👍', '-1': '👎', smile: '😄', thinking: '🤔', zap: '⚡',
}

export function expandEmoji(text: string): string {
  return text.replace(/:([a-z0-9_+-]+):/gu, (raw, name: string) => EMOJI[name.toLocaleLowerCase()] ?? raw)
}

/** A bounded inline subset: the source is always text, never executable HTML. */
export function messageTokens(text: string): MessageToken[] {
  const source = expandEmoji(text)
  const tokens: MessageToken[] = []
  const pattern = /\\[\\*_`]|`([^`\n]+)`|\*\*([^\n]+?)\*\*|__([^\n]+?)__|\*([^*\n]+?)\*|(?<![\p{L}\p{N}])_([^_\n]+?)_(?![\p{L}\p{N}])|https?:\/\/[^\s<>`]+/gu
  let start = 0
  for (const match of source.matchAll(pattern)) {
    if (match.index > start) tokens.push({ kind: 'text', value: source.slice(start, match.index) })
    const raw = match[0]
    if (raw.startsWith('\\')) tokens.push({ kind: 'text', value: raw.slice(1) })
    else if (match[1] !== undefined) tokens.push({ kind: 'code', value: match[1] })
    else if (match[2] !== undefined || match[3] !== undefined) tokens.push({ kind: 'strong', value: match[2] ?? match[3] ?? '' })
    else if (match[4] !== undefined || match[5] !== undefined) tokens.push({ kind: 'em', value: match[4] ?? match[5] ?? '' })
    else {
      let url = raw.replace(/[.,;:!?]+$/u, '')
      // Keep balanced URL parentheses, but leave surrounding prose punctuation.
      for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']] as const) {
        while (url.endsWith(close) && url.split(close).length > url.split(open).length) url = url.slice(0, -1)
      }
      tokens.push({ kind: 'link', value: url })
      if (url.length < raw.length) tokens.push({ kind: 'text', value: raw.slice(url.length) })
    }
    start = match.index + raw.length
  }
  if (start < source.length) tokens.push({ kind: 'text', value: source.slice(start) })
  return tokens
}

function inlineMessage(text: string, renderText: (value: string) => ReactNode = value => value, depth = 0): ReactNode {
  if (depth >= 4) return renderText(text)
  return messageTokens(text).map((token, index) => {
    if (token.kind === 'link') return <a key={index} href={token.value} target="_blank" rel="noopener noreferrer">{token.value}</a>
    if (token.kind === 'code') return <code key={index}>{token.value}</code>
    if (token.kind === 'strong') return <strong key={index}>{inlineMessage(token.value, renderText, depth + 1)}</strong>
    if (token.kind === 'em') return <em key={index}>{inlineMessage(token.value, renderText, depth + 1)}</em>
    return <Fragment key={index}>{renderText(token.value)}</Fragment>
  })
}

/** Match each original line before emoji/Markdown processing. The temporary
 * markers keep a matched label intact inside surrounding bold or italic text. */
export function MessageText({ text, formatted = false, subject = false, markdown = formatted }: {
  text: string; formatted?: boolean; subject?: boolean; markdown?: boolean
}) {
  const rule = useContext(IssueContext)?.rule
  const plain = (value: string) => subject ? value : expandEmoji(value)
  if (!rule) return formatted ? inlineMessage(text) : plain(text)
  return text.split('\n').map((line, index) => {
    const candidates = issueMatches(line, rule)
    // The original formatter reserves inline code and (outside the graph
    // subject column) explicit URL ranges before matching issue numbers.
    const reserved = [
      ...(markdown ? line.matchAll(/`+([^`\n]+)`+/gu) : []),
      ...(!subject ? line.matchAll(/https?:\/\/\S+[^,.?!'":;\s]/gu) : []),
    ]
    const links = candidates.filter(link => !reserved.some(m => m.index < link.end && m.index + m[0].length > link.start))
    let content: ReactNode
    if (!links.length) content = formatted ? inlineMessage(line) : plain(line)
    else {
      // Choose a separator absent from the source, including pasted control characters.
      let separator = '\u0000'
      while (line.includes(separator)) separator += '\u0000'
      let masked = '', cursor = 0
      links.forEach((link, i) => {
        masked += line.slice(cursor, link.start) + separator + i + separator
        cursor = link.end
      })
      masked += line.slice(cursor)
      const restore = (value: string) => value.split(separator).map((part, i) => {
        if (i % 2 === 0) return part
        const link = links[Number(part)]!
        return <IssueLink key={link.start} href={link.href} label={link.label} />
      })
      content = formatted ? inlineMessage(masked, restore) : restore(plain(masked))
    }
    return <Fragment key={index}>{index > 0 && '\n'}{content}</Fragment>
  })
}

export function RichMessage({ text, formatted, markdown = formatted }: { readonly text: string; readonly formatted: boolean; readonly markdown?: boolean }) {
  return <div className={css.detailBody} data-rich-message={formatted}><MessageText text={text} formatted={formatted} markdown={markdown} /></div>
}
