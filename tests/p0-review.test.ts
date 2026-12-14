import { expect, it } from 'vitest'
import type { GitGraphDiffLine } from '../src/domain.ts'
import { diffBlocks } from '../src/client/diff-model.ts'
import { relevantChange } from '../src/watch.ts'

function line(content: string, type: GitGraphDiffLine['type']): GitGraphDiffLine {
  return { content, type, oldLine: type === 'added' ? null : 1, newLine: type === 'removed' ? null : 1 }
}

it('aligns related edits across insertions without shifting later context', () => {
  const blocks = diffBlocks([line('const total = 10', 'removed'), line('// inserted', 'added'),
    line('const total = 11', 'added'), line('return total', 'context')])
  expect(blocks[0]?.[0]?.[0]).toBeUndefined()
  expect(blocks[0]?.[1]?.[0]?.edits).toEqual([[15,16]])
  expect(blocks[0]?.[1]?.[1]?.edits).toEqual([[15,16]])
  expect(blocks[1]?.[0]?.[0]).toBe(blocks[1]?.[0]?.[1])
})

it('highlights separate edits without cutting a Unicode code point', () => {
  const pair = diffBlocks([line('a🌱xyz1','removed'),line('a🌲xyz2','added')])[0]?.[0]
  expect(pair?.[0]?.edits).toEqual([[1,3],[6,7]])
  expect(pair?.[1]?.edits).toEqual([[1,3],[6,7]])
})

it('watches worktree files and refs, skipping transient locks and Git objects', () => {
  for (const name of ['.git/index','.git/refs/heads/main','src/index.ts','.gitignore']) expect(relevantChange(name)).toBe(true)
  for (const name of ['.git/index.lock','.git/objects/a/b','node_modules/file','.git/refs/heads/x.lock']) expect(relevantChange(name)).toBe(false)
})
