import { describe, expect, it } from 'vitest'
import type {
  PuzzleKind,
  PuzzleLevel,
  PuzzleResult,
  PuzzleSettings,
} from '../../lib/types'
import {
  ADVICE_DOWN,
  ADVICE_UP,
  adviceText,
  puzzleAdvice,
} from './puzzleAdvice'

const TODAY = '2026-11-25'
let n = 0

function res(
  kind: PuzzleKind,
  tries: number,
  over: Partial<PuzzleResult> = {},
): PuzzleResult {
  n++
  return {
    id: `r${n}`,
    childId: 'a',
    date: TODAY,
    slot: 0,
    key: `${kind}:${n}`,
    kind,
    level: 2,
    tries,
    createdAt: '',
    ...over,
  }
}

/** `solved` results of a kind, `firstTry` of them on the first try. */
function many(
  kind: PuzzleKind,
  solved: number,
  firstTry: number,
  over: Partial<PuzzleResult> = {},
): PuzzleResult[] {
  return Array.from({ length: solved }, (_, i) =>
    res(kind, i < firstTry ? 1 : 3, over),
  )
}

const settings = (over: Partial<PuzzleSettings> = {}): PuzzleSettings => ({
  math: true,
  quiz: false,
  level: 2,
  perDay: 3,
  ...over,
})

const advice = (r: PuzzleResult[], s: PuzzleSettings = settings()) =>
  puzzleAdvice(r, 'a', s, TODAY)

describe('puzzleAdvice', () => {
  it('says nothing below 8 solved, and speaks at exactly 8', () => {
    expect(advice(many('math', 7, 7))).toBeNull()
    expect(advice(many('math', 7, 0))).toBeNull()
    expect(advice(many('math', 8, 8))).toBe('up')
    expect(advice(many('math', 8, 0))).toBe('down')
    expect(advice([])).toBeNull()
  })

  it('suggests the next level at 90 percent, not at 89', () => {
    expect(advice(many('math', 10, 9))).toBe('up')
    expect(advice(many('math', 10, 10))).toBe('up')
    expect(advice(many('math', 10, 8))).toBeNull()
    // 17/19 is 89.5 percent, 18/20 is exactly 90.
    expect(advice(many('math', 19, 17))).toBeNull()
    expect(advice(many('math', 20, 18))).toBe('up')
  })

  it('suggests the level below at 40 percent, not at 41', () => {
    expect(advice(many('math', 10, 4))).toBe('down')
    expect(advice(many('math', 10, 0))).toBe('down')
    expect(advice(many('math', 10, 5))).toBeNull()
    // 8/20 is exactly 40, 9/21 is 42.9.
    expect(advice(many('math', 20, 8))).toBe('down')
    expect(advice(many('math', 21, 9))).toBeNull()
    expect(advice(many('math', 12, 5))).toBeNull() // 41.7 percent
  })

  it('never suggests above level 3 or below level 1', () => {
    expect(
      advice(many('math', 10, 10, { level: 3 }), settings({ level: 3 })),
    ).toBeNull()
    expect(
      advice(many('math', 10, 0, { level: 3 }), settings({ level: 3 })),
    ).toBe('down')
    expect(
      advice(many('math', 10, 0, { level: 1 }), settings({ level: 1 })),
    ).toBeNull()
    expect(
      advice(many('math', 10, 10, { level: 1 }), settings({ level: 1 })),
    ).toBe('up')
  })

  it('only counts results from the current level', () => {
    const old = many('math', 10, 10, { level: 1 })
    expect(advice(old)).toBeNull()
    // 5 at level 2 plus 5 at level 1 never adds up to 8.
    expect(
      advice([...many('math', 5, 5), ...many('math', 5, 5, { level: 1 })]),
    ).toBeNull()
    // Level 2 results decide, whatever happened at other levels.
    expect(
      advice([...many('math', 8, 0), ...many('math', 20, 20, { level: 3 })]),
    ).toBe('down')
  })

  it('only counts the last 7 days, today included', () => {
    expect(advice(many('math', 8, 8, { date: '2026-11-19' }))).toBe('up')
    expect(advice(many('math', 8, 8, { date: '2026-11-18' }))).toBeNull()
    expect(advice(many('math', 8, 8, { date: '2026-11-26' }))).toBeNull()
  })

  it('only counts this child', () => {
    expect(advice(many('math', 8, 8, { childId: 'b' }))).toBeNull()
  })

  it('looks at kinds that are on, and ignores a kind that is off', () => {
    const r = many('quiz', 10, 10)
    expect(advice(r, settings({ math: true, quiz: false }))).toBeNull()
    expect(advice(r, settings({ math: false, quiz: true }))).toBe('up')
    expect(advice(r, settings({ math: false, quiz: false }))).toBeNull()
  })

  it('with two kinds: one is enough when the other has too little to say', () => {
    const both = settings({ quiz: true })
    expect(advice([...many('math', 9, 9), ...many('quiz', 3, 0)], both)).toBe(
      'up',
    )
    expect(advice([...many('math', 9, 0), ...many('quiz', 3, 3)], both)).toBe(
      'down',
    )
  })

  it('with two kinds: one is enough when the other is in the middle', () => {
    const both = settings({ quiz: true })
    expect(
      advice([...many('math', 10, 10), ...many('quiz', 10, 7)], both),
    ).toBe('up')
  })

  it('with two kinds: agreeing kinds give one suggestion', () => {
    const both = settings({ quiz: true })
    expect(
      advice([...many('math', 10, 10), ...many('quiz', 10, 10)], both),
    ).toBe('up')
    expect(advice([...many('math', 10, 0), ...many('quiz', 10, 1)], both)).toBe(
      'down',
    )
  })

  it('with two kinds: opposing kinds give no suggestion', () => {
    const both = settings({ quiz: true })
    expect(
      advice([...many('math', 10, 10), ...many('quiz', 10, 0)], both),
    ).toBeNull()
    expect(
      advice([...many('math', 10, 0), ...many('quiz', 10, 10)], both),
    ).toBeNull()
  })

  it('opposing kinds give no suggestion at the lowest and highest level either', () => {
    for (const level of [1, 3] as const) {
      const both = settings({ quiz: true, level })
      const easyMath = many('math', 10, 10, { level })
      const hardQuiz = many('quiz', 10, 2, { level })
      expect(advice([...easyMath, ...hardQuiz], both)).toBeNull()
      const hardMath = many('math', 10, 2, { level })
      const easyQuiz = many('quiz', 10, 10, { level })
      expect(advice([...hardMath, ...easyQuiz], both)).toBeNull()
    }
  })

  it('has the exact gentle texts, without numbers', () => {
    expect(adviceText('up')).toBe(
      'Nästan allt går på första försöket. Prova gärna nästa nivå om barnet vill.',
    )
    expect(adviceText('down')).toBe(
      'Det kan kännas svårt just nu. Prova gärna nivån under.',
    )
    expect(adviceText(null)).toBeNull()
    for (const t of [ADVICE_UP, ADVICE_DOWN]) expect(t).not.toMatch(/\d|%/)
  })

  it('covers every level with the right direction', () => {
    const levels: PuzzleLevel[] = [1, 2, 3]
    const up = levels.map((level) =>
      advice(many('math', 8, 8, { level }), settings({ level })),
    )
    const down = levels.map((level) =>
      advice(many('math', 8, 0, { level }), settings({ level })),
    )
    expect(up).toEqual(['up', 'up', null])
    expect(down).toEqual([null, 'down', 'down'])
  })
})
