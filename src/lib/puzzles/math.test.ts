import type { PuzzleLevel } from '../types'
import {
  createMathPuzzle,
  createMathPuzzleOfType,
  MATH_PICTURES,
  MATH_TYPES,
  type MathType,
} from './math'
import { swedishNumber } from './numbers'
import { COUNTABLE_PICTURES } from './pictures'
import type { Puzzle, PuzzleOption } from './types'

const SEEDS = 320
const seedOf = (i: number) => `seed-${i}`
const LEVELS: PuzzleLevel[] = [1, 2, 3]
const CASES = LEVELS.flatMap((level) =>
  MATH_TYPES[level].map((type) => [level, type] as [PuzzleLevel, MathType]),
)

const SINGULAR = [
  'jordgubbe',
  'hjärta',
  'nalle',
  'nyckel',
  'tallrik',
  'måne',
  'hink',
  'svamp',
  'tvål',
  'tandborste',
  'krona',
  'stövel',
  'ryggsäck',
  'planta',
]
const PLURAL = [
  'jordgubbar',
  'hjärtan',
  'nallar',
  'nycklar',
  'tallrikar',
  'månar',
  'hinkar',
  'svampar',
  'tvålar',
  'tandborstar',
  'kronor',
  'stövlar',
  'ryggsäckar',
  'plantor',
]

const nums = (s: string) => (s.match(/\d+/g) ?? []).map(Number)
const answerOf = (p: Puzzle): PuzzleOption =>
  p.options.find((o) => o.id === p.answerId)!

/** Whole-word search that also works for å, ä and ö. */
function mentions(text: string, token: string): boolean {
  const esc = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\p{L}\\d])${esc}(?![\\p{L}\\d])`, 'iu').test(text)
}

/** The texts of the options that are right, found by reading the prompt. */
function solve(p: Puzzle): string[] {
  const t = p.prompt
  const texts = p.options.map((o) => o.text)
  const only = (pred: (text: string) => boolean) => texts.filter(pred)
  let m: RegExpMatchArray | null
  if (t.startsWith('Hur många')) {
    const v = p.visual
    if (v?.type !== 'groups') throw new Error('count needs groups')
    return only((x) => Number(x) === v.groups[0])
  }
  if ((m = t.match(/^Vilken hög har (flest|minst)/))) {
    const v = p.visual
    if (v?.type !== 'groups' || !v.labels) throw new Error('piles need labels')
    const target =
      m[1] === 'flest' ? Math.max(...v.groups) : Math.min(...v.groups)
    return only((x) => v.groups[v.labels!.indexOf(x)] === target)
  }
  if ((m = t.match(/^Vilket tal kommer (efter|före) (\d+)\?$/))) {
    const n = Number(m[2]) + (m[1] === 'efter' ? 1 : -1)
    return only((x) => Number(x) === n)
  }
  if (t === 'Vilken bild passar i den tomma rutan?') {
    const v = p.visual
    if (v?.type !== 'pattern') throw new Error('pattern needs items')
    const items = v.items
    let period = 1
    while (!items.every((x, i) => i < period || x === items[i - period]))
      period++
    const next = items[items.length - period]
    return p.options.filter((o) => o.picture === next).map((o) => o.text)
  }
  if ((m = t.match(/^(\d+) ([+−×]) (\d+) = \?$/))) {
    const a = Number(m[1])
    const b = Number(m[3])
    const r = m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b
    return only((x) => Number(x) === r)
  }
  if ((m = t.match(/^(\d+) \+ \? = 10$/)))
    return only((x) => Number(x) === 10 - Number(m![1]))
  if ((m = t.match(/^Vad är dubbelt så mycket som (\d+)\?$/)))
    return only((x) => Number(x) === 2 * Number(m![1]))
  if ((m = t.match(/^Hälften av (\d+) = \?$/)))
    return only((x) => Number(x) * 2 === Number(m![1]))
  if ((m = t.match(/^\? \+ (\d+) = (\d+)$/)))
    return only((x) => Number(x) + Number(m![1]) === Number(m![2]))
  if ((m = t.match(/^(\d+) − \? = (\d+)$/)))
    return only((x) => Number(m![1]) - Number(x) === Number(m![2]))
  if (
    (m = t.match(
      /^Vilket tal (är störst|är minst|ligger mellan de andra två):/,
    ))
  ) {
    const shown = nums(t.split(':')[1])
    const sorted = [...shown].sort((a, b) => a - b)
    const target =
      m[1] === 'är störst'
        ? sorted[2]
        : m[1] === 'är minst'
          ? sorted[0]
          : sorted[1]
    return only((x) => Number(x) === target)
  }
  if ((m = t.match(/^Vilket av talen är (udda|jämnt):/))) {
    const want = m[1] === 'udda' ? 1 : 0
    return only((x) => Number(x) % 2 === want)
  }
  throw new Error(`unknown prompt: ${t}`)
}

/** Every equation in a text must be true. */
function checkEquations(text: string): number {
  let n = 0
  for (const m of text.matchAll(/(\d+) ([+−×]) (\d+) = (\d+)/g)) {
    const a = Number(m[1])
    const b = Number(m[3])
    const r = m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b
    expect(r, text).toBe(Number(m[4]))
    n++
  }
  return n
}

function leakTokens(p: Puzzle): string[] {
  const a = answerOf(p)
  if (/^\d+$/.test(a.text)) {
    const n = Number(a.text)
    return n <= 100 ? [a.text, swedishNumber(n)] : [a.text]
  }
  const tokens = [a.text]
  const hog = a.text.match(/^Hög (\d+)$/)
  if (hog) tokens.push(hog[1], swedishNumber(Number(hog[1])))
  return tokens
}

const puzzles = (level: PuzzleLevel, type: MathType) =>
  Array.from({ length: SEEDS }, (_, i) =>
    createMathPuzzleOfType(level, type, seedOf(i)),
  )

describe.each(CASES)('math level %i, type %s', (level, type) => {
  const all = puzzles(level, type)

  it('has exactly three unique options and exactly one right answer', () => {
    for (const p of all) {
      expect(p.options).toHaveLength(3)
      expect(new Set(p.options.map((o) => o.id)).size).toBe(3)
      expect(new Set(p.options.map((o) => o.text)).size).toBe(3)
      expect(p.options.filter((o) => o.id === p.answerId)).toHaveLength(1)
      const right = solve(p)
      expect(right, p.key + ' ' + p.prompt).toEqual([answerOf(p).text])
    }
  })

  it('has a key that identifies the problem, not the option order', () => {
    const seen = new Map<string, { prompt: string; answer: string }>()
    for (const p of all) {
      expect(p.key.startsWith(`math:${type}:`)).toBe(true)
      expect(p.kind).toBe('math')
      expect(p.level).toBe(level)
      const prev = seen.get(p.key)
      const now = { prompt: p.prompt, answer: answerOf(p).text }
      if (prev) expect(now).toEqual(prev)
      seen.set(p.key, now)
    }
    expect(seen.size).toBeGreaterThan(8)
  })

  it('keeps numbers in range', () => {
    for (const p of all) {
      for (const o of p.options) {
        if (!/^\d+$/.test(o.text)) continue
        const n = Number(o.text)
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThanOrEqual(level === 1 ? 10 : 100)
      }
    }
  })

  it('has a hint that never gives the answer away', () => {
    for (const p of all) {
      expect(p.hint.length).toBeGreaterThan(10)
      const sentences = p.hint.split(/[.!?](?:\s|$)/).filter(Boolean)
      expect(sentences.length, p.hint).toBeLessThanOrEqual(2)
      for (const token of leakTokens(p))
        expect(mentions(p.hint, token), `${p.prompt} -> ${p.hint}`).toBe(false)
      if (p.hintVisual?.type === 'numberline') {
        const a = Number(answerOf(p).text)
        expect(p.hintVisual.marks).not.toContain(a)
        for (const j of p.hintVisual.jumps ?? []) expect(j.to).not.toBe(a)
      }
    }
  })

  it('has spoken text without digits or symbols that asks the same', () => {
    for (const p of all) {
      expect(p.spoken, p.prompt).toMatch(/^[\p{L}\s,.:?!]+$/u)
      expect(p.spoken).not.toMatch(/\d/)
      // The same numbers, in the same order, as words.
      const words = nums(p.prompt).map((n) => swedishNumber(n))
      let from = 0
      for (const w of words) {
        const i = p.spoken.toLowerCase().indexOf(w, from)
        expect(i, `${p.prompt} / ${p.spoken}`).toBeGreaterThanOrEqual(0)
        from = i + w.length
      }
      if (p.prompt.includes('+')) expect(p.spoken).toContain('plus')
      if (p.prompt.includes('−')) expect(p.spoken).toContain('minus')
      if (p.prompt.includes('×')) expect(p.spoken).toContain('gånger')
      if (nums(p.prompt).length === 0) expect(p.spoken).toBe(p.prompt)
    }
  })

  it('has a true fact', () => {
    for (const p of all) {
      expect(p.fact.length).toBeGreaterThan(8)
      checkEquations(p.fact)
    }
  })

  it('is deterministic', () => {
    for (let i = 0; i < 30; i++) {
      expect(createMathPuzzleOfType(level, type, seedOf(i))).toEqual(all[i])
    }
  })

  it('spreads the answer over every position', () => {
    const pos = [0, 0, 0]
    for (const p of all) pos[p.options.findIndex((o) => o.id === p.answerId)]++
    for (const c of pos) expect(c / all.length).toBeGreaterThan(0.2)
  })

  it('spreads the answer over every rank when the options are numbers', () => {
    if (!all.every((p) => p.options.every((o) => /^\d+$/.test(o.text)))) return
    const rank = [0, 0, 0]
    for (const p of all) {
      const sorted = p.options.map((o) => Number(o.text)).sort((a, b) => a - b)
      rank[sorted.indexOf(Number(answerOf(p).text))]++
    }
    // "next" can't have a bigger option after 10, so allow a little less.
    const min = type === 'next' ? 0.12 : 0.2
    for (const c of rank)
      expect(c / all.length, rank.join()).toBeGreaterThan(min)
  })
})

describe('pictures', () => {
  it('only counts countable pictures, on every level, type and seed', () => {
    const ok: readonly string[] = COUNTABLE_PICTURES
    for (const [level, type] of CASES)
      for (const p of puzzles(level, type))
        for (const v of [p.visual, p.hintVisual]) {
          if (
            v &&
            (v.type === 'groups' || v.type === 'takeaway' || v.type === 'rows')
          )
            expect(ok, `${p.key}`).toContain(v.picture)
        }
  })

  it('shows clearly different pictures in one pattern', () => {
    for (let i = 0; i < SEEDS; i++) {
      const p = createMathPuzzleOfType(1, 'pattern', seedOf(i))
      if (p.visual?.type !== 'pattern') throw new Error('pattern')
      const used = new Set(p.visual.items)
      expect(used.size).toBeGreaterThanOrEqual(2)
    }
  })
})

describe('level 1', () => {
  const l1 = (type: MathType) => puzzles(1, type)

  it('always has a visual a child can count', () => {
    for (const type of MATH_TYPES[1]) {
      for (const p of l1(type)) expect(p.visual, p.key).not.toBeNull()
    }
  })

  it('count: 1-10 things, matching the visual', () => {
    for (const p of l1('count')) {
      const v = p.visual
      if (v?.type !== 'groups') throw new Error('groups')
      expect(v.groups).toHaveLength(1)
      expect(v.groups[0]).toBeGreaterThanOrEqual(1)
      expect(v.groups[0]).toBeLessThanOrEqual(10)
      expect(MATH_PICTURES).toContain(v.picture)
    }
  })

  it('piles: three piles, at least 2 apart, labels match the options', () => {
    const asked = new Set<string>()
    for (const p of l1('piles')) {
      const v = p.visual
      if (v?.type !== 'groups' || !v.labels) throw new Error('groups')
      expect(v.groups).toHaveLength(3)
      expect(v.labels).toEqual(['Hög 1', 'Hög 2', 'Hög 3'])
      expect(p.options.map((o) => o.text).sort()).toEqual(v.labels)
      for (const g of v.groups) {
        expect(g).toBeGreaterThanOrEqual(1)
        expect(g).toBeLessThanOrEqual(10)
      }
      for (let i = 0; i < 3; i++)
        for (let j = i + 1; j < 3; j++)
          expect(Math.abs(v.groups[i] - v.groups[j])).toBeGreaterThanOrEqual(2)
      asked.add(p.prompt.includes('flest') ? 'flest' : 'minst')
      expect(v.op).toBeUndefined()
    }
    expect([...asked].sort()).toEqual(['flest', 'minst'])
  })

  it('piles: the answers come in the same order as the piles', () => {
    for (const p of l1('piles'))
      expect(p.options.map((o) => o.text)).toEqual(['Hög 1', 'Hög 2', 'Hög 3'])
  })

  it('piles: the pile with the most or fewest is spread over the piles', () => {
    const idx = [0, 0, 0]
    for (const p of l1('piles')) idx[Number(answerOf(p).text.slice(-1)) - 1]++
    for (const c of idx) expect(c / SEEDS).toBeGreaterThan(0.2)
  })

  it('next: shows a frame with the number to continue from', () => {
    for (const p of l1('next')) {
      const n = Number(p.prompt.match(/\d+/)![0])
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(9)
      expect(p.visual).toEqual({ type: 'frame', filled: n })
    }
  })

  it('pattern: AB, AAB or ABC with two full repeats, picture options', () => {
    const shapes = new Set<string>()
    for (const p of l1('pattern')) {
      const v = p.visual
      if (v?.type !== 'pattern') throw new Error('pattern')
      let period = 1
      while (!v.items.every((x, i) => i < period || x === v.items[i - period]))
        period++
      expect(v.items.length).toBeGreaterThanOrEqual(2 * period)
      expect(v.items.length).toBeLessThan(3 * period)
      const distinct = new Set(v.items).size
      shapes.add(`${period}:${distinct}`)
      expect(p.options).toHaveLength(3)
      for (const o of p.options) {
        expect(o.picture).toBeTruthy()
        expect(o.text.length).toBeGreaterThan(1)
        expect(o.id).toBe(o.picture)
      }
      expect(new Set(p.options.map((o) => o.picture)).size).toBe(3)
      expect(
        p.options.filter((o) => o.picture === answerOf(p).picture),
      ).toHaveLength(1)
    }
    expect([...shapes].sort()).toEqual(['2:2', '3:2', '3:3'])
  })

  it('add5: two piles, sum at most 5, each pile at least 1', () => {
    for (const p of l1('add5')) {
      const [a, b] = nums(p.prompt)
      expect(a).toBeGreaterThanOrEqual(1)
      expect(b).toBeGreaterThanOrEqual(1)
      expect(a + b).toBeLessThanOrEqual(5)
      const v = p.visual
      if (v?.type !== 'groups') throw new Error('groups')
      expect(v.groups).toEqual([a, b])
      expect(v.op).toBe('+')
    }
  })

  it('uses correct grammar for one', () => {
    const count = l1('count').filter(
      (p) => p.visual?.type === 'groups' && p.visual.groups[0] === 1,
    )
    expect(count.length).toBeGreaterThan(5)
    for (const p of count) {
      const m = p.fact.match(/^Det är (en|ett) (\p{L}+)\.$/u)
      expect(m, p.fact).not.toBeNull()
      expect(SINGULAR).toContain(m![2])
      expect(m![1]).toBe(m![2] === 'hjärta' ? 'ett' : 'en')
    }
    for (const p of l1('count')) {
      const m = p.prompt.match(/^Hur många (\p{L}+) är det\?$/u)
      expect(PLURAL).toContain(m![1])
    }
    const adds = l1('add5').filter((p) => nums(p.prompt).includes(1))
    expect(adds.length).toBeGreaterThan(5)
    for (const p of adds) {
      expect(p.fact).not.toMatch(/\b(1|ett|en) \p{L}+(ar|or|an)\b/u)
      expect(p.fact).not.toMatch(
        /\b(två|tre|fyra|fem) (jordgubbe|hjärta|nyckel)\b/u,
      )
    }
  })

  it('never hints with a number for counting things', () => {
    for (const type of ['count', 'piles', 'pattern', 'add5'] as const)
      for (const p of l1(type)) expect(p.hint).not.toMatch(/\d/)
  })
})

describe('level 2 and 3 specifics', () => {
  it('add20 and sub20 stay within 20 and cross ten sometimes', () => {
    let crossing = 0
    for (const p of puzzles(2, 'add20')) {
      const [a, b] = nums(p.prompt)
      expect(a + b).toBeLessThanOrEqual(20)
      if (a < 10 && a + b > 10) crossing++
    }
    expect(crossing).toBeGreaterThan(SEEDS / 4)
    for (const p of puzzles(2, 'sub20')) {
      const [a, b] = nums(p.prompt)
      expect(a).toBeLessThanOrEqual(20)
      expect(a - b).toBeGreaterThanOrEqual(0)
    }
  })

  it('doubles go up to 10 + 10', () => {
    const seen = new Set<number>()
    for (const p of puzzles(2, 'double')) seen.add(Number(answerOf(p).text))
    expect(Math.max(...seen)).toBe(20)
    expect(Math.min(...seen)).toBe(2)
  })

  it('extreme: asks for largest, smallest and the one in the middle', () => {
    const kinds = new Set<string>()
    for (const p of puzzles(2, 'extreme')) {
      kinds.add(p.prompt.split(':')[0])
      const shown = nums(p.prompt.split(':')[1])
      expect(new Set(shown).size).toBe(3)
      for (const n of shown) {
        expect(n).toBeGreaterThanOrEqual(10)
        expect(n).toBeLessThanOrEqual(99)
      }
      expect(p.options.map((o) => Number(o.text)).sort()).toEqual(
        [...shown].sort((a, b) => a - b),
      )
    }
    expect(kinds.size).toBe(3)
  })

  it('neighbor asks both before and after, within 100', () => {
    const dirs = new Set<string>()
    for (const p of puzzles(2, 'neighbor')) {
      dirs.add(p.prompt.includes('efter') ? 'efter' : 'före')
      expect(nums(p.prompt)[0]).toBeLessThanOrEqual(100)
    }
    expect(dirs.size).toBe(2)
  })

  it('add100 and sub100 mix crossing and not crossing tens', () => {
    let crossAdd = 0
    for (const p of puzzles(3, 'add100')) {
      const [a, b] = nums(p.prompt)
      expect(a + b).toBeLessThanOrEqual(100)
      if ((a % 10) + (b % 10) >= 10) crossAdd++
    }
    expect(crossAdd).toBeGreaterThan(SEEDS / 4)
    expect(crossAdd).toBeLessThan((SEEDS * 3) / 4)
    let crossSub = 0
    for (const p of puzzles(3, 'sub100')) {
      const [a, b] = nums(p.prompt)
      expect(a - b).toBeGreaterThanOrEqual(0)
      if (b % 10 > a % 10) crossSub++
    }
    expect(crossSub).toBeGreaterThan(SEEDS / 4)
    expect(crossSub).toBeLessThan((SEEDS * 3) / 4)
  })

  it('oddeven asks both ways', () => {
    const dirs = new Set<string>()
    for (const p of puzzles(3, 'oddeven')) dirs.add(p.prompt.split(':')[0])
    expect(dirs.size).toBe(2)
  })

  it('half is of an even number up to 40', () => {
    for (const p of puzzles(3, 'half')) {
      const n = nums(p.prompt)[0]
      expect(n % 2).toBe(0)
      expect(n).toBeGreaterThanOrEqual(2)
      expect(n).toBeLessThanOrEqual(40)
    }
  })

  it('tables are 2, 5 and 10 with factors 1-10', () => {
    const tables = new Set<number>()
    const factors = new Set<number>()
    for (const p of puzzles(3, 'table')) {
      const [a, b] = nums(p.prompt)
      tables.add(a)
      factors.add(b)
    }
    expect([...tables].sort((a, b) => a - b)).toEqual([2, 5, 10])
    expect(factors.size).toBe(10)
  })

  it('tens gaps are in whole tens, in both forms', () => {
    const forms = new Set<string>()
    for (const p of puzzles(3, 'tens')) {
      forms.add(p.prompt.startsWith('?') ? 'plus' : 'minus')
      for (const n of nums(p.prompt)) expect(n % 10).toBe(0)
      for (const o of p.options) expect(Number(o.text) % 10).toBe(0)
    }
    expect(forms.size).toBe(2)
  })

  it('shows hints for level 2 and 3 as hints, not as the question', () => {
    for (const level of [2, 3] as const)
      for (const type of MATH_TYPES[level])
        for (const p of puzzles(level, type)) expect(p.visual).toBeNull()
  })
})

describe('createMathPuzzle', () => {
  it('is fully determined by level and seed', () => {
    for (const level of LEVELS)
      for (let i = 0; i < 50; i++)
        expect(createMathPuzzle(level, seedOf(i))).toEqual(
          createMathPuzzle(level, seedOf(i)),
        )
  })

  it('mixes all types of the level evenly', () => {
    for (const level of LEVELS) {
      const counts = new Map<string, number>()
      const n = 600
      for (let i = 0; i < n; i++) {
        const p = createMathPuzzle(level, seedOf(i))
        expect(p.level).toBe(level)
        const type = p.key.split(':')[1]
        counts.set(type, (counts.get(type) ?? 0) + 1)
      }
      const types = MATH_TYPES[level]
      expect([...counts.keys()].sort()).toEqual([...types].sort())
      for (const c of counts.values())
        expect(c / n).toBeGreaterThan(0.5 / types.length)
    }
  })

  it('varies with the seed', () => {
    const keys = new Set<string>()
    for (let i = 0; i < 200; i++) keys.add(createMathPuzzle(2, seedOf(i)).key)
    expect(keys.size).toBeGreaterThan(50)
  })

  it('does not always put the right answer in the same place', () => {
    for (const level of LEVELS) {
      const pos = [0, 0, 0]
      const n = 600
      for (let i = 0; i < n; i++) {
        const p = createMathPuzzle(level, seedOf(i))
        pos[p.options.findIndex((o) => o.id === p.answerId)]++
      }
      for (const c of pos) expect(c / n).toBeGreaterThan(0.25)
    }
  })
})
