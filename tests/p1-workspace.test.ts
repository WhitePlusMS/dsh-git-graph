import { describe, expect, it } from 'vitest'
import { webRepo, pullLink } from '../src/client/pull-request.ts'
import { workspaceInput } from '../src/workspace-contract.ts'
import { parseStatus } from '../src/workspace.ts'

describe('P1 workspace controls', () => {
  it('keeps both versions of a file and consumes rename pairs and conflicts', () => {
    expect(parseStatus('RM new\0old\0UU clash\0?? next\0')).toEqual([
      { path: 'new', oldPath: 'old', index: 'R', work: 'M', conflict: false },
      { path: 'clash', oldPath: 'clash', index: 'U', work: 'U', conflict: true },
      { path: 'next', oldPath: 'next', index: ' ', work: '?', conflict: false },
    ])
  })
  it('rejects invalid action shapes before Git', () => {
    for (const q of [
      { action: 'status', force: true },
      { action: '__proto__' },
      { action: 'commit', message: 'x' },
      { action: 'preview', path: 'a', hash: '--help' },
      { action: 'image', path: 'x\0', hash: 'WORKTREE' },
    ]) {
      expect(() => workspaceInput.parse(q)).toThrow()
    }
  })
  it('maps remotes to web links without exposing credentials', () => {
    const repo = 'https://github.com/me/project'
    expect(webRepo('git@github.com:me/project.git')).toBe(repo)
    expect(webRepo('https://name:password@github.com/me/project.git?token=hidden')).toBe(repo)
    expect(webRepo('ssh://git@gitlab.com:22/group/sub/project.git')).toBe('https://gitlab.com/group/sub/project')
    expect(webRepo('file:///repo')).toBeUndefined()
    expect(pullLink(repo, 'GitHub', 'fix/a#b', 'main', '')).toBe(repo + '/compare/main...fix%2Fa%23b?expand=1')
    expect(pullLink(repo, 'custom', 'a', 'b', 'javascript:alert(1)')).toBeUndefined()
    for (const provider of ['Gitee', 'Gitea', 'Bitbucket', 'GitLab', 'custom']) {
      const link = pullLink(repo, provider, 'a&x', 'b', '/compare/{target}...{source}')
      expect(link).toContain('a%26x')
      expect(link).toContain(repo + '/')
    }
  })
})
