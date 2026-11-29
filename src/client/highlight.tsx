import { Fragment, type ReactNode } from 'react'

/** A very small, dependency-free syntax tokenizer for the diff view. */
const LANGUAGES: Readonly<Record<string, readonly string[]>> = {
  ts: ['export', 'import', 'from', 'const', 'let', 'var', 'function', 'class', 'interface', 'type', 'extends', 'implements', 'return', 'if', 'else', 'for', 'while', 'new', 'async', 'await', 'throw', 'try', 'catch', 'finally', 'true', 'false', 'null', 'undefined', 'readonly', 'public', 'private', 'protected', 'static'],
  js: ['export', 'import', 'from', 'const', 'let', 'var', 'function', 'class', 'extends', 'return', 'if', 'else', 'for', 'while', 'new', 'async', 'await', 'throw', 'try', 'catch', 'finally', 'true', 'false', 'null', 'undefined'],
  py: ['def', 'class', 'import', 'from', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'with', 'as', 'lambda', 'True', 'False', 'None', 'async', 'await'],
  sh: ['if', 'then', 'else', 'fi', 'for', 'in', 'do', 'done', 'case', 'esac', 'function', 'export', 'local', 'return'],
  css: [],
  json: ['true', 'false', 'null'],
}

const EXTENSIONS: Readonly<Record<string, keyof typeof LANGUAGES>> = {
  ts: 'ts', tsx: 'ts', mts: 'ts', cts: 'ts', js: 'js', jsx: 'js', mjs: 'js', cjs: 'js',
  py: 'py', sh: 'sh', bash: 'sh', zsh: 'sh', css: 'css', scss: 'css', less: 'css', json: 'json',
}

export function syntaxLanguage(path: string): string | undefined {
  const name = path.split(/[\\/]/u).at(-1)?.toLocaleLowerCase() ?? ''
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name
  return EXTENSIONS[ext]
}

const TOKEN = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b)/gu

/** Tokenize one diff line. The returned nodes concatenate to exactly `text`. */
export function highlightedLine(path: string, text: string): ReactNode {
  const language = syntaxLanguage(path)
  if (language === undefined || text.length === 0) return text
  const keywords = new Set(LANGUAGES[language] ?? [])
  const nodes: ReactNode[] = []
  let cursor = 0
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index
    if (index > cursor) nodes.push(<Fragment key={`p${cursor}`}>{text.slice(cursor, index)}</Fragment>)
    const raw = match[0]
    let className: string | undefined
    if (raw.startsWith('//') || raw.startsWith('#') || raw.startsWith('/*')) className = 'syntaxComment'
    else if (/^["'`]/u.test(raw)) className = 'syntaxString'
    else if (/^\d/u.test(raw)) className = 'syntaxNumber'
    else if (keywords.has(raw)) className = 'syntaxKeyword'
    nodes.push(className === undefined
      ? <Fragment key={`t${index}`}>{raw}</Fragment>
      : <span key={`t${index}`} className={className} data-syntax-token={className.slice(6).toLocaleLowerCase()}>{raw}</span>)
    cursor = index + raw.length
  }
  if (cursor < text.length) nodes.push(<Fragment key={`p${cursor}`}>{text.slice(cursor)}</Fragment>)
  return <>{nodes}</>
}
