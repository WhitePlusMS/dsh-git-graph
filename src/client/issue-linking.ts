import { useMemo, useSyncExternalStore } from 'react'

export interface IssueRule {
  readonly issue: string
  readonly url: string
}

const prefix = 'dsh-git-graph:issue-linking:'
const changed = prefix + 'changed'

// Repository keys use the canonical path returned by the host. The global
// default is shared by all Git Graph panes on the same DSH Web origin.
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify)
  window.addEventListener(changed, notify)
  return () => {
    window.removeEventListener('storage', notify)
    window.removeEventListener(changed, notify)
  }
}

function useStoredRule(key: string) {
  const raw = useSyncExternalStore(subscribe, () => {
    try { return window.localStorage.getItem(key) } catch { return null }
  }, () => null)
  return useMemo(() => {
    if (raw === null) return null
    try {
      const value: unknown = JSON.parse(raw)
      return typeof value === 'object' && value !== null && 'issue' in value && typeof value.issue === 'string'
        && 'url' in value && typeof value.url === 'string' ? { issue: value.issue, url: value.url } : null
    } catch { return null }
  }, [raw])
}

export function useIssueRules(repository: string | undefined) {
  const localKey = prefix + 'repo:' + repository
  const globalKey = prefix + 'global'
  const local = useStoredRule(localKey)
  const global = useStoredRule(globalKey)
  function save(rule: IssueRule | null, globally: boolean) {
    if (!repository) return
    const key = globally ? globalKey : localKey
    if (rule) window.localStorage.setItem(key, JSON.stringify(rule))
    else window.localStorage.removeItem(key)
    // Promoting a rule also removes this repository's override.
    if (globally) window.localStorage.removeItem(localKey)
    window.dispatchEvent(new Event(changed))
  }
  return { local, global, save }
}

export function detectIssueRegex(commits: readonly { subject: string }[]): string {
  let best = '', bestCount = commits.length * 0.1
  for (const pattern of ['#(\\d+)', '^(\\d+)\\.(?=\\s|$)', '^(\\d+):(?=\\s|$)', '([A-Za-z]+-\\d+)']) {
    const regexp = new RegExp(pattern)
    const count = commits.filter(commit => regexp.test(commit.subject)).length
    if (count > bestCount) { best = pattern; bestCount = count }
  }
  return best
}

export function validateIssueRule(rule: IssueRule) {
  let groupCount: number
  // The empty alternative guarantees a match and the engine reports all numbered groups.
  try { groupCount = new RegExp(`(?:${rule.issue})|`, 'u').exec('')!.length - 1 }
  catch (error) { return { kind: 'syntax', message: String(error) } as const }
  if (groupCount === 0) return { kind: 'group' } as const
  const placeholders = [...rule.url.matchAll(/\$([1-9]\d*)/gu)]
  if (placeholders.length === 0 || placeholders.some(([, group]) => Number(group) > groupCount)) return { kind: 'url' } as const
  return null
}

export function compileIssueRule(rule: IssueRule | null) {
  if (!rule || validateIssueRule(rule) !== null) return null
  try { return { regexp: new RegExp(rule.issue, 'gu'), url: rule.url } }
  catch { return null }
}

export type CompiledIssueRule = ReturnType<typeof compileIssueRule>

export function issueMatches(line: string, rule: NonNullable<CompiledIssueRule>) {
  const links: { start: number; end: number; label: string; href: string }[] = []
  const placeholders = [...rule.url.matchAll(/\$([1-9]\d*)/gu)]
  for (const match of line.matchAll(rule.regexp)) {
    if (!match[0].length) break
    if (placeholders.some(([, group]) => match[Number(group)] === undefined)) continue
    const href = rule.url.replace(/\$([1-9]\d*)/gu, (_, group: string) => match[Number(group)]!)
    // A browser anchor is an execution surface. Only absolute tracker web
    // URLs are actionable; other schemes keep their original visible text.
    if (!URL.canParse(href) || !['https:', 'http:'].includes(new URL(href).protocol)) continue
    links.push({ start: match.index, end: match.index + match[0].length, label: match[0], href })
  }
  return links
}
