import type { GitGraphDiffLine } from '../domain.ts'

export type Range = readonly [number, number]
export interface DiffCell {
  line: GitGraphDiffLine
  edits: Range[]
}
export type DiffRow = readonly [DiffCell | undefined, DiffCell | undefined]

/** Weighted sequence alignment. A gap preserves the opposite side's line numbers. */
function align(m: number, n: number, score: (a: number, b: number) => number): [number, number][] {
  const width = n + 1
  const table = new Float64Array((m + 1) * width)
  const paired = new Uint8Array(table.length)
  for (let a = m - 1; a >= 0; a--) {
    for (let b = n - 1; b >= 0; b--) {
      const k = a * width + b
      const skip = Math.max(table[k + width]!, table[k + 1]!)
      const weight = score(a, b)
      const match = weight + table[k + width + 1]!
      table[k] = Math.max(skip, match)
      // Prefer the common prefix when repeated characters have equal scores.
      if (weight > 0 && match >= skip) paired[k] = 1
    }
  }
  const result: [number, number][] = []
  for (let a = 0, b = 0; a < m && b < n;) {
    const k = a * width + b
    if (paired[k]) result.push([a++, b++])
    else if (table[k + width]! >= table[k + 1]!) a++
    else b++
  }
  return result
}

function differences(text: string[], matching: number[]): Range[] {
  const ranges: Range[] = []
  let cursor = 0, offset = 0
  for (const index of [...matching, text.length]) {
    const start = offset
    while (cursor < index) offset += text[cursor++]!.length
    if (offset > start) ranges.push([start, offset])
    offset += text[cursor++]?.length ?? 0
  }
  return ranges
}

function tokens(text: string): Set<string> {
  return new Set(text.slice(0, 256).match(/[\p{L}\p{N}_]+|[^\s]/gu))
}

export function diffBlocks(lines: GitGraphDiffLine[]): DiffRow[][] {
  const blocks: DiffRow[][] = []
  let budget = 600_000
  for (let i = 0; i < lines.length;) {
    if (lines[i]!.type === 'context') {
      const cell = { line: lines[i++]!, edits: [] }
      blocks.push([[cell, cell]])
      continue
    }
    const old: DiffCell[] = []
    const next: DiffCell[] = []
    while (i < lines.length && lines[i]!.type !== 'context') {
      const line = lines[i++]!
      const side = line.type === 'added' ? next : old
      side.push({ line, edits: [] })
    }
    const rows: DiffRow[] = []
    let l = 0, r = 0
    const pair = () => {
      const a = old[l++]!, b = next[r++]!
      rows.push([a, b])
      const size = a.line.content.length * b.line.content.length
      if (size === 0 || size > 65000 || size > budget) return
      budget -= size
      const x = Array.from(a.line.content), y = Array.from(b.line.content)
      const matches = align(x.length, y.length, (i, j) => x[i] === y[j] ? 1 : 0)
      a.edits = differences(x, matches.map(([p]) => p))
      b.edits = differences(y, matches.map(([, q]) => q))
    }
    const gap = (a: number, b: number) => {
      while (l < a && r < b) pair()
      while (l < a) rows.push([old[l++], undefined])
      while (r < b) rows.push([undefined, next[r++]])
    }
    const cost = old.length * next.length
    if (cost > 1 && cost <= 10000 && cost <= budget) {
      budget -= cost
      const left = old.map(cell => tokens(cell.line.content))
      const right = next.map(cell => tokens(cell.line.content))
      const matches = align(old.length, next.length, (i, j) => {
        const x = left[i]!, y = right[j]!
        let common = 0
        for (const key of x) if (y.has(key)) common++
        const similarity = 2 * common / (x.size + y.size || 1)
        return similarity < .35 ? 0 : similarity ** 2
      })
      for (const [a, b] of matches) { gap(a, b); pair() }
    }
    gap(old.length, next.length)
    blocks.push(rows)
  }
  return blocks
}
