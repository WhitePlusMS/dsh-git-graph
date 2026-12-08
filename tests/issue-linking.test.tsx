// @vitest-environment jsdom
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { IssueContext } from '../src/client/IssueLink.tsx'
import { MessageText } from '../src/client/RichMessage.tsx'
import { compileIssueRule, detectIssueRegex, issueMatches, validateIssueRule } from '../src/client/issue-linking.ts'

const url = 'https://tracker.invalid/$1'
const compile = (issue: string) => compileIssueRule({ issue, url })!

describe('upstream issue-linking rules', () => {
  it('requires strictly over 10% and uses upstream order to break ties', () => {
    const commits = Array.from({ length: 10 }, () => ({ subject: 'ordinary' }))
    commits[0] = { subject: '#42' }
    expect(detectIssueRegex(commits)).toBe('')
    commits[1] = { subject: '42: fix #17' }
    commits[2] = { subject: '42: more' }
    expect(detectIssueRegex(commits)).toBe('#(\\d+)')
    expect(detectIssueRegex([{ subject: '42. fix' }])).toBe('^(\\d+)\\.(?=\\s|$)')
  })

  it('substitutes repeated groups and omits a link when an optional group did not match', () => {
    const rule = compileIssueRule({ issue: '(ABC)(?:-(\\d+))?', url: 'https://tracker.invalid/$1/$2/$1' })!
    const links = issueMatches('ABC-10; ABC', rule)
    expect(links.map(link => link.href)).toEqual([
      'https://tracker.invalid/ABC/10/ABC',
    ])
    expect(issueMatches('甲乙', compile('(\\p{L})')).map(link => link.label)).toEqual(['甲', '乙'])
    const ten = compileIssueRule({ issue: '(1)(2)(3)(4)(5)(6)(7)(8)(9)(0)', url: 'https://tracker.invalid/$10/$1' })!
    expect(issueMatches('1234567890', ten)[0]?.href).toBe('https://tracker.invalid/0/1')
  })

  it('stops at the first empty match, ignores broken stored regexes and leaves unsafe targets inert', () => {
    expect(issueMatches('aa bb aaa', compile('(a*)')).map(link => link.label)).toEqual(['aa'])
    expect(compileIssueRule({ issue: '([)', url })).toBeNull()
    expect(issueMatches('#1', compileIssueRule({ issue: '#(\\d+)', url: 'javascript:void($1)' })!)).toEqual([])
    expect(validateIssueRule({ issue: '(?:a)', url })?.kind).toBe('group')
    expect(validateIssueRule({ issue: '(a)', url: 'https://tracker.invalid/$2' })?.kind).toBe('url')
    expect(validateIssueRule({ issue: 'foo', url })?.kind).toBe('group')
    expect(validateIssueRule({ issue: '(a)', url: 'https://tracker.invalid/$0' })?.kind).toBe('url')
  })

  it('matches original lines, preserves surrounding emphasis and does not nest links in code or URLs', () => {
    const rule = compileIssueRule({ issue: '#(\\d+)', url: 'https://tracker.invalid/$1' })
    const container = document.createElement('div')
    const root = createRoot(container)
    flushSync(() => root.render(<IssueContext.Provider value={{ rule, t: key => key }}>
      <MessageText formatted text={'**#10**; `#20`; https://x.invalid/#30\n#40'} />
    </IssueContext.Provider>))
    try {
      expect(container.querySelectorAll('[data-issue-link]')).toHaveLength(2)
      expect(container.querySelector('strong a')?.getAttribute('href')).toBe('https://tracker.invalid/10')
      expect(container.querySelector('code')?.textContent).toBe('#20')
      expect(container.querySelector('a[href="https://x.invalid/#30"]')).not.toBeNull()
    } finally { root.unmount() }
  })
})
