// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import type { GitGraphRepository } from '../src/domain.ts'
import { DEFAULT_REPOSITORY_PREFERENCES, loadRepositoryPreferences, nextRepository, saveRepositoryPreferences } from '../src/client/repository-preferences.ts'

const main: GitGraphRepository = {
  id: null, path: '/repo', label: 'repo', kind: 'main', available: true, added: false,
}
const frontend: GitGraphRepository = {
  id: 'ws:frontend/shared', path: 'frontend/shared', label: 'frontend/shared', kind: 'workspace', available: true, added: true,
}
const backend: GitGraphRepository = {
  id: 'ws:backend/shared', path: 'backend/shared', label: 'backend/shared', kind: 'workspace', available: true, added: false,
}

beforeEach(() => { window.localStorage.clear() })

describe('workspace repository preferences', () => {
  it('starts at depth zero and isolates preferences by canonical workspace', () => {
    expect(loadRepositoryPreferences('/a')).toEqual(DEFAULT_REPOSITORY_PREFERENCES)
    saveRepositoryPreferences('/a', { scanDepth: 2, added: ['frontend/shared'], ignored: ['main'] })
    saveRepositoryPreferences('/b', { scanDepth: 1, added: [], ignored: [] })
    expect(loadRepositoryPreferences('/a')).toEqual({ scanDepth: 2, added: ['frontend/shared'], ignored: ['main'] })
    expect(loadRepositoryPreferences('/b')).toEqual({ scanDepth: 1, added: [], ignored: [] })
    expect(loadRepositoryPreferences('/c')).toEqual(DEFAULT_REPOSITORY_PREFERENCES)
  })

  it('drops malformed, absolute, escaping and unbounded entries', () => {
    window.localStorage.setItem('dsh-git-graph:repos:/a', JSON.stringify({
      scanDepth: 9,
      added: ['frontend/shared', 'frontend/shared', '/outside', '../outside', 'a\\b', ''],
      ignored: ['main', 'ws:frontend/shared', 'ws:frontend/shared', 'raw/path', 'ws:../outside'],
    }))
    expect(loadRepositoryPreferences('/a')).toEqual({
      scanDepth: 0,
      added: ['frontend/shared', 'a/b'],
      ignored: ['main', 'ws:frontend/shared'],
    })
  })

  it('keeps a valid selection and otherwise falls back away from ignored or stale entries', () => {
    const entries = [main, frontend, backend]
    expect(nextRepository(entries, 'ws:backend/shared', [])).toBe('ws:backend/shared')
    expect(nextRepository(entries, 'ws:missing', [])).toBeNull()
    expect(nextRepository(entries, null, ['main'])).toBeUndefined()
    expect(nextRepository(entries, null, ['main'], true)).toBe('ws:frontend/shared')
    expect(nextRepository(entries, 'ws:backend/shared', ['ws:backend/shared'])).toBeNull()
    expect(nextRepository([{ ...main, available: false }], null, ['main'])).toBeUndefined()
    expect(nextRepository([], undefined, [])).toBeUndefined()
  })
})
