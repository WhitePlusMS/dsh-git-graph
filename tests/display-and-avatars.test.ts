import { describe, expect, it, vi } from 'vitest'
import { AvatarStore, githubRepository, gitHostOrigin } from '../src/avatars.ts'
import { layoutGraph } from '../src/client/graph-layout.ts'
import { DEFAULT_BRANCH_PREFERENCES, DEFAULT_DISPLAY_SETTINGS, loadBranchPreferences, loadDisplaySettings, saveBranchPreferences, saveDisplaySettings } from '../src/client/settings.ts'
import type { GitGraphCommit } from '../src/domain.ts'

describe('graph rendering data and storage', () => {
  it('keeps merge colors after lane color reuse and marks a missing tail parent', () => {
    const commit = (hash: string, parents: string[] = []): GitGraphCommit => ({ hash, parents,
      author: '', email: '', date: '', committerDate: '', subject: hash, refs: [], isHead: false })
    const graph = layoutGraph([commit('R'), commit('A', ['M']), commit('B', ['Q']), commit('M', ['P', 'Q']), commit('Q'), commit('P')])
    const merge = graph.nodes.find(node => node.commit.hash === 'M')!
    const parent = graph.nodes.find(node => node.commit.hash === 'Q')!
    expect(graph.edges).toContainEqual(expect.objectContaining({ row: merge.row, fromLane: merge.lane, toLane: parent.lane, colour: parent.colour }))
    expect(layoutGraph([commit('tip', ['missing'])]).edges).toContainEqual(expect.objectContaining({ row: 0, missingParent: true }))
  })

  it('draws a wide history and connects parents even after appending a located child', () => {
    const commit = (hash: string, parents: string[] = []): GitGraphCommit => ({ hash, parents,
      author: '', email: '', date: '', committerDate: '', subject: hash, refs: [], isHead: false })
    const root = commit('root')
    const graph = layoutGraph([...Array.from({ length: 600 }, (_, row) => commit(`leaf-${row}`, ['root'])), root])
    expect(graph.nodes).toHaveLength(601)
    expect(graph.edges.length).toBeLessThan(2000)
    expect(layoutGraph([root, commit('child', ['root'])]).edges)
      .toEqual([expect.objectContaining({ row: 1, toRow: 0, missingParent: false })])
  })

  it('ignores credentials in GitHub web remotes while recognizing SSH user names', () => {
    expect(githubRepository('https://user:placeholder@github.com/org/repo.git')).toBeNull()
    expect(githubRepository('ssh://git@github.com/org/repo.git')).toBe('org/repo')
  })

  it('isolates repositories by case-sensitive paths and tolerates a blocked storage getter', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } })
    try {
      storage.set('dsh-git-graph:s:/repo/A', JSON.stringify({ showAvatars: true }))
      expect(loadDisplaySettings('/repo/A').onlineAvatarsEnabled).toBe(false)
      saveDisplaySettings('/repo/A', { ...DEFAULT_DISPLAY_SETTINGS, onlineAvatarsEnabled: true })
      expect(loadDisplaySettings('/repo/A').onlineAvatarsEnabled).toBe(true)
      expect(loadDisplaySettings('/repo/a').onlineAvatarsEnabled).toBe(false)
      saveDisplaySettings('/repo/A', { ...DEFAULT_DISPLAY_SETTINGS, showDate: false })
      expect(loadDisplaySettings('/repo/A').showDate).toBe(false)
      expect(loadDisplaySettings('/repo/a').showDate).toBe(true)
      vi.stubGlobal('window', { get localStorage() { throw new DOMException('Blocked', 'SecurityError') } })
      expect(loadDisplaySettings('/repo/A')).toBe(DEFAULT_DISPLAY_SETTINGS)
      expect(() => saveDisplaySettings('/repo/A', DEFAULT_DISPLAY_SETTINGS)).not.toThrow()
    } finally { vi.unstubAllGlobals() }
  })

  it('isolates branch preferences and prunes invalid refs and presets', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('window', { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } })
    try {
      expect(loadBranchPreferences('/repo/A')).toEqual(DEFAULT_BRANCH_PREFERENCES)
      saveBranchPreferences('/repo/A', {
        selectedRefs: ['refs/heads/main', 'refs/remotes/origin/main', 'refs/heads/main', 'main', 'refs/tags/v1'],
        startup: 'selected', refFilter: 'remote', sort: 'topological', includeAll: false, firstParent: true,
        branchGlob: 'feat*', presets: [
          { name: 'Feature refs', glob: 'feat*' },
          { name: 'Feature refs', glob: 'other*' },
          { name: ' ', glob: 'x*' },
          { name: 'Empty', glob: ' ' },
        ],
      })
      expect(loadBranchPreferences('/repo/A')).toEqual({
        selectedRefs: ['refs/heads/main', 'refs/remotes/origin/main'],
        startup: 'selected', refFilter: 'remote', sort: 'topological', includeAll: false, firstParent: true,
        branchGlob: 'feat*', presets: [{ name: 'Feature refs', glob: 'feat*' }],
      })
      expect(loadBranchPreferences('/repo/a')).toEqual(DEFAULT_BRANCH_PREFERENCES)
      storage.set('dsh-git-graph:p:/repo/B', JSON.stringify({
        selectedRefs: [], startup: 'bogus', refFilter: 'bogus', sort: 'bogus',
        includeAll: 'no', firstParent: null, branchGlob: 'x\u0000', presets: 'bad',
      }))
      expect(loadBranchPreferences('/repo/B')).toEqual(DEFAULT_BRANCH_PREFERENCES)
    } finally { vi.unstubAllGlobals() }
  })
})

describe('avatar providers', () => {
  it('shares overlapping requests and limits aggregate concurrency', async () => {
    let calls = 0
    let active = 0
    let peak = 0
    const store = new AvatarStore(async () => {
      calls += 1
      peak = Math.max(peak, ++active)
      await new Promise(resolve => setTimeout(resolve, 10))
      active -= 1
      return new Response(null, { status: 404 })
    })
    const authors = Array.from({ length: 8 }, (_, index) => ({ email: `a${index}@example.com`, sourceEmail: `a${index}@example.com` }))
    const signal = new AbortController().signal
    const results = await Promise.all([store.read(authors, null, 'gravatar', signal), store.read(authors, null, 'gravatar', signal)])
    expect(results.map(result => result.length)).toEqual([8, 8])
    expect({ calls, peak }).toEqual({ calls: 8, peak: 4 })
  })

  it('allows retry after a provider failure and uses the SSH hostname as a Web candidate', async () => {
    let calls = 0
    const store = new AvatarStore(async input => {
      calls += 1
      if (new URL(String(input)).hostname === 'git.example.com') throw new Error('Offline')
      return new Response(null, { status: 404 })
    })
    const remote = 'ssh://git@git.example.com:2222/team/repo.git'
    expect(gitHostOrigin(remote)).toBe('https://git.example.com')
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const result = await store.read([{ email: 'a@example.com', sourceEmail: 'a@example.com' }], remote, 'auto', new AbortController().signal)
      expect(result).toMatchObject([{ image: null, unavailable: true }])
    }
    expect(calls).toBe(4)
  })
})
