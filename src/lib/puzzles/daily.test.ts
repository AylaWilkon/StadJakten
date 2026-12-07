import { toISODate } from '../game/dates'
import type {
  Child,
  Chore,
  Completion,
  ISODate,
  PuzzleResult,
  PuzzleSettings,
} from '../types'
import { QUIZ_BANK } from './bank'
import {
  DEFAULT_PUZZLES,
  getDailyPuzzles,
  normalizePuzzles,
  puzzleStats,
  PUZZLE_TREATS,
  unlockedPuzzles,
} from './daily'

const TODAY = '2026-11-25' // a Wednesday

function child(puzzles: Partial<PuzzleSettings> = {}, id = 'k1'): Child {
  return {
    id,
    name: 'Eli',
    color: '#ff6b6b',
    pet: {
      species: 'dammis',
      name: 'Pluff',
      color: '#ff6b6b',
      treatsEaten: 0,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
    },
    badges: [],
    lastBonusOn: null,
    puzzles: { ...DEFAULT_PUZZLES, ...puzzles },
    createdAt: '2026-11-01T10:00:00.000Z',
  }
}

function chore(id: string, extra: Partial<Chore> = {}): Chore {
  return {
    id,
    icon: '🛏️',
    title: id,
    childIds: ['k1'],
    size: 1,
    schedule: { kind: 'daily' },
    requiresApproval: false,
    archived: false,
    ...extra,
  }
}

function done(choreId: string, extra: Partial<Completion> = {}): Completion {
  return {
    id: `c-${choreId}-${extra.date ?? TODAY}-${extra.status ?? 'approved'}`,
    choreId,
    childId: 'k1',
    date: TODAY,
    status: 'approved',
    treats: 1,
    createdAt: '',
    ...extra,
  }
}

function result(
  slot: number,
  key: string,
  extra: Partial<PuzzleResult> = {},
): PuzzleResult {
  return {
    id: `r-${extra.date ?? TODAY}-${slot}-${key}`,
    childId: 'k1',
    date: TODAY,
    slot,
    key,
    kind: key.startsWith('quiz:') ? 'quiz' : 'math',
    level: 1,
    tries: 1,
    createdAt: '',
    ...extra,
  }
}

const daily = (
  c: Child,
  o: {
    chores?: Chore[]
    completions?: Completion[]
    results?: PuzzleResult[]
    today?: ISODate
  } = {},
) =>
  getDailyPuzzles({
    child: c,
    chores: o.chores ?? [],
    completions: o.completions ?? [],
    results: o.results ?? [],
    today: o.today ?? TODAY,
  })

const days = (n: number): ISODate[] =>
  Array.from({ length: n }, (_, i) => toISODate(new Date(2026, 10, 1 + i)))

describe('normalizePuzzles', () => {
  it('keeps valid settings', () => {
    const s = { math: false, quiz: true, level: 3, perDay: 5 }
    expect(normalizePuzzles(s)).toEqual(s)
  })

  it('falls back to the default per field', () => {
    for (const bad of [undefined, null, 'x', 5, [], {}])
      expect(normalizePuzzles(bad)).toEqual(DEFAULT_PUZZLES)
    expect(
      normalizePuzzles({ math: 'yes', quiz: false, level: 4, perDay: 2 }),
    ).toEqual({ math: true, quiz: false, level: 1, perDay: 2 })
    for (const perDay of [0, 6, 2.5, '3', NaN, null, -1])
      expect(normalizePuzzles({ perDay }).perDay).toBe(3)
    for (const level of [0, 4, '2', 1.5, null])
      expect(normalizePuzzles({ level }).level).toBe(1)
  })

  it('has the documented defaults', () => {
    expect(DEFAULT_PUZZLES).toEqual({
      math: true,
      quiz: true,
      level: 1,
      perDay: 3,
    })
    expect(PUZZLE_TREATS).toBe(1)
  })
})

describe('unlockedPuzzles', () => {
  const u = (
    c: Child,
    chores: Chore[],
    completions: Completion[],
    today = TODAY,
  ) => unlockedPuzzles({ child: c, chores, completions, today })

  it('is 0 when both kinds are off', () => {
    expect(u(child({ math: false, quiz: false }), [], [])).toBe(0)
    expect(
      u(child({ math: false, quiz: false }), [chore('a')], [done('a')]),
    ).toBe(0)
  })

  it('gives all of them when there are no chores today', () => {
    expect(u(child(), [], [])).toBe(3)
    expect(u(child({ perDay: 5 }), [], [])).toBe(5)
    const monOnly = chore('a', { schedule: { kind: 'weekdays', days: [1] } })
    expect(u(child(), [monOnly], [])).toBe(3)
    expect(u(child(), [chore('x', { archived: true })], [])).toBe(3)
    expect(u(child(), [chore('x', { childIds: ['other'] })], [])).toBe(3)
  })

  it('gives all of them when nothing is left to do', () => {
    expect(u(child(), [chore('a'), chore('b')], [done('a'), done('b')])).toBe(3)
  })

  it('gives one per finished chore, up to perDay', () => {
    const chores = ['a', 'b', 'c', 'd', 'e'].map((id) => chore(id))
    const c = child({ perDay: 3 })
    expect(u(c, chores, [])).toBe(0)
    expect(u(c, chores, [done('a')])).toBe(1)
    expect(u(c, chores, [done('a'), done('b')])).toBe(2)
    expect(
      u(
        c,
        chores,
        ['a', 'b', 'c', 'd'].map((id) => done(id)),
      ),
    ).toBe(3)
  })

  it('counts each chore once', () => {
    const chores = [chore('a'), chore('b')]
    expect(u(child(), chores, [done('a'), done('a', { id: 'again' })])).toBe(1)
  })

  it('ignores rejected completions and other days and children', () => {
    const chores = [chore('a'), chore('b')]
    expect(u(child(), chores, [done('a', { status: 'rejected' })])).toBe(0)
    expect(u(child(), chores, [done('a', { date: '2026-11-24' })])).toBe(0)
    expect(u(child(), chores, [done('a', { childId: 'k2' })])).toBe(0)
    expect(u(child(), chores, [done('a', { status: 'pending' })])).toBe(1)
  })

  it('counts a weekly chore already done earlier this week as nothing left', () => {
    const weekly = chore('w', { schedule: { kind: 'weekly' } })
    expect(u(child(), [weekly], [done('w', { date: '2026-11-23' })])).toBe(3)
    expect(u(child(), [weekly], [])).toBe(0)
  })

  it('works with broken settings', () => {
    const c = { ...child(), puzzles: undefined } as unknown as Child
    expect(u(c, [], [])).toBe(3)
  })
})

describe('getDailyPuzzles', () => {
  it('returns the unlocked slots in order with different puzzles', () => {
    for (const level of [1, 2, 3] as const)
      for (const kinds of [
        { math: true, quiz: true },
        { math: true, quiz: false },
        { math: false, quiz: true },
      ]) {
        const out = daily(child({ ...kinds, level, perDay: 5 }))
        expect(out.map((d) => d.slot)).toEqual([0, 1, 2, 3, 4])
        expect(out.every((d) => !d.solved)).toBe(true)
        expect(new Set(out.map((d) => d.puzzle.key)).size).toBe(5)
        for (const d of out) {
          expect(d.puzzle.level).toBe(level)
          expect(d.puzzle.options).toHaveLength(3)
          if (!kinds.math) expect(d.puzzle.kind).toBe('quiz')
          if (!kinds.quiz) expect(d.puzzle.kind).toBe('math')
        }
      }
  })

  it('returns nothing when locked or off', () => {
    expect(daily(child(), { chores: [chore('a')] })).toEqual([])
    expect(daily(child({ math: false, quiz: false }))).toEqual([])
  })

  it('unlocks slot by slot', () => {
    const chores = [chore('a'), chore('b')]
    const one = daily(child(), { chores, completions: [done('a')] })
    expect(one.map((d) => d.slot)).toEqual([0])
    const two = daily(child(), { chores, completions: [done('a'), done('b')] })
    expect(two.map((d) => d.slot)).toEqual([0, 1, 2])
    expect(two[0].puzzle).toEqual(one[0].puzzle)
  })

  it('has no repeats within a day, with one kind only and perDay 5', () => {
    for (const day of days(40))
      for (const kinds of [
        { math: true, quiz: false },
        { math: false, quiz: true },
        { math: true, quiz: true },
      ])
        for (const level of [1, 2, 3] as const) {
          const out = daily(child({ ...kinds, level, perDay: 5 }), {
            today: day,
          })
          expect(new Set(out.map((d) => d.puzzle.key)).size).toBe(5)
        }
  })

  it('alternates the kinds when both are on, and varies which comes first', () => {
    const firsts = new Set<string>()
    for (const day of days(30)) {
      const out = daily(child({ perDay: 5 }), { today: day })
      const kinds = out.map((d) => d.puzzle.kind)
      for (let i = 1; i < kinds.length; i++)
        expect(kinds[i]).not.toBe(kinds[i - 1])
      firsts.add(kinds[0])
    }
    expect(firsts.size).toBe(2)
  })

  it('is stable: same child, day, slot and settings give the same puzzle', () => {
    const c = child({ perDay: 5 })
    const base = daily(c)
    expect(daily(c)).toEqual(base)
    expect(daily(JSON.parse(JSON.stringify(c)))).toEqual(base)
    // The first puzzles differ from day to day and between children.
    expect(daily(c, { today: '2026-11-26' })).not.toEqual(base)
    expect(daily(child({ perDay: 5 }, 'k2'))).not.toEqual(base)
  })

  it('does not change unsolved slots when other slots are solved', () => {
    const c = child({ perDay: 5 })
    const base = daily(c)
    const solved = [
      result(0, base[0].puzzle.key, { kind: base[0].puzzle.kind }),
      result(3, base[3].puzzle.key, { kind: base[3].puzzle.kind }),
    ]
    const after = daily(c, { results: solved })
    expect(after.map((d) => d.puzzle.key)).toEqual(
      base.map((d) => d.puzzle.key),
    )
    expect(after.map((d) => d.solved)).toEqual([
      true,
      false,
      false,
      true,
      false,
    ])
    for (const i of [1, 2, 4]) expect(after[i].puzzle).toEqual(base[i].puzzle)
  })

  it('does not change when chores are added or completed', () => {
    const c = child({ perDay: 5 })
    const base = daily(c)
    const chores = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => chore(id))
    let prev = daily(c, { chores, completions: [done('a')] })
    expect(prev[0].puzzle).toEqual(base[0].puzzle)
    for (let n = 2; n <= 5; n++) {
      const next = daily(c, {
        chores,
        completions: chores.slice(0, n).map((x) => done(x.id)),
      })
      for (let i = 0; i < prev.length; i++)
        expect(next[i].puzzle).toEqual(prev[i].puzzle)
      expect(next.length).toBe(n)
      prev = next
    }
    expect(prev.every((d, i) => d.puzzle.key === base[i].puzzle.key)).toBe(true)
  })

  it('does not change after midnight for the slots of the earlier day', () => {
    const c = child({ perDay: 5 })
    const mon = daily(c, { today: '2026-11-24' })
    const monAgain = daily(c, { today: '2026-11-24' })
    expect(monAgain).toEqual(mon)
    const tue = daily(c, { today: '2026-11-25' })
    expect(tue.map((d) => d.puzzle.key)).not.toEqual(
      mon.map((d) => d.puzzle.key),
    )
  })

  it('ignores results dated today when choosing quiz questions', () => {
    const c = child({ math: false, perDay: 5 })
    const base = daily(c)
    const noise = QUIZ_BANK.filter((q) => q.level === 1)
      .slice(0, 12)
      .map((q, i) => result(5 + (i % 4), `quiz:${q.id}`))
    const after = daily(c, { results: noise })
    expect(after.filter((d) => !d.solved).map((d) => d.puzzle)).toEqual(
      base.map((d) => d.puzzle),
    )
  })

  it('chooses quiz questions solved longest ago or never first', () => {
    const c = child({ math: false, perDay: 5 })
    const bank = QUIZ_BANK.filter((q) => q.level === 1)
    // All but five were solved recently, two of those long ago.
    const fresh = bank.slice(0, 5)
    const rest = bank.slice(5)
    const results = rest.map((q, i) =>
      result(0, `quiz:${q.id}`, {
        date: i < 2 ? '2026-10-01' : '2026-11-20',
        id: `old-${i}`,
      }),
    )
    const out = daily(c, { results })
    const keys = out.map((d) => d.puzzle.key)
    expect(new Set(keys).size).toBe(5)
    expect(keys.sort()).toEqual(fresh.map((q) => `quiz:${q.id}`).sort())
    // With only some fresh ones left, the long ago ones come before recent ones.
    const results2 = bank.map((q, i) =>
      result(0, `quiz:${q.id}`, {
        date: i < 5 ? '2026-10-01' : '2026-11-20',
        id: `o-${i}`,
      }),
    )
    const out2 = daily(c, { results: results2 })
    expect(out2.map((d) => d.puzzle.key).sort()).toEqual(
      bank
        .slice(0, 5)
        .map((q) => `quiz:${q.id}`)
        .sort(),
    )
  })

  it('uses the questions of the childs level only', () => {
    for (const level of [1, 2, 3] as const) {
      const out = daily(child({ math: false, level, perDay: 5 }))
      for (const d of out) {
        const q = QUIZ_BANK.find((x) => `quiz:${x.id}` === d.puzzle.key)!
        expect(q.level).toBe(level)
      }
    }
  })

  it('can repeat quiz questions after a while but never in one day', () => {
    // Everything solved yesterday: the bank is used again.
    const bank = QUIZ_BANK.filter((q) => q.level === 1)
    const results = bank.map((q, i) =>
      result(0, `quiz:${q.id}`, { date: '2026-11-24', id: `y-${i}` }),
    )
    const out = daily(child({ math: false, perDay: 5 }), { results })
    expect(out).toHaveLength(5)
    expect(new Set(out.map((d) => d.puzzle.key)).size).toBe(5)
  })

  it('avoids math problems solved in the last 7 days', () => {
    for (const level of [1, 2, 3] as const) {
      let clashes = 0
      for (const day of days(15).slice(8)) {
        const c = child({ quiz: false, level, perDay: 5 })
        const first = daily(c, { today: day })
        const yesterday = toISODate(
          new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8) - 1),
        )
        const results = first.map((d, i) =>
          result(i, d.puzzle.key, {
            date: yesterday,
            id: `m-${day}-${i}`,
            level,
          }),
        )
        const second = daily(c, { today: day, results })
        const old = new Set(first.map((d) => d.puzzle.key))
        clashes += second.filter((d) => old.has(d.puzzle.key)).length
        expect(new Set(second.map((d) => d.puzzle.key)).size).toBe(5)
      }
      expect(clashes).toBe(0)
    }
  })

  it('keeps a solved slot after the settings change', () => {
    const c = child({ perDay: 5 })
    const base = daily(c)
    const results = [
      result(1, base[1].puzzle.key, {
        kind: base[1].puzzle.kind,
        level: base[1].puzzle.level,
      }),
      result(4, base[4].puzzle.key, {
        kind: base[4].puzzle.kind,
        level: base[4].puzzle.level,
      }),
    ]
    for (const settings of [
      { perDay: 1 },
      { level: 3 as const },
      { math: false, quiz: false },
      { math: false },
      { quiz: false, level: 2 as const },
    ]) {
      const out = daily(child({ perDay: 5, ...settings }), { results })
      const slots = out.filter((d) => d.solved)
      expect(slots.map((d) => d.slot)).toEqual([1, 4])
      for (const d of slots) {
        const original = base[d.slot].puzzle
        expect(d.puzzle).toEqual(original)
      }
    }
  })

  it('shows a solved slot even when it is beyond what is unlocked', () => {
    const c = child({ perDay: 5 })
    const base = daily(c)
    const chores = [chore('a'), chore('b')]
    const out = daily(c, {
      chores,
      completions: [done('a')],
      results: [result(3, base[3].puzzle.key, { kind: base[3].puzzle.kind })],
    })
    expect(out.map((d) => d.slot)).toEqual([0, 3])
    expect(out[1].solved).toBe(true)
  })

  it('does not crash on unknown keys, kinds or slots', () => {
    const c = child({ perDay: 5 })
    const results = [
      result(0, 'math:nothing:1+1'),
      result(1, 'quiz:does-not-exist'),
      result(2, 'garbage', { kind: 'math', level: 3 }),
      result(3, '', { kind: 'quiz' }),
      result(4, 'math:add20:7+5', { level: 2 }),
      result(99, 'quiz:x'),
      result(-1, 'quiz:x'),
    ]
    const out = daily(c, { results })
    expect(out.map((d) => d.slot)).toEqual([0, 1, 2, 3, 4])
    expect(out.every((d) => d.solved)).toBe(true)
    for (const d of out) expect(d.puzzle.options).toHaveLength(3)
    // A math problem that can be found again is shown as it was.
    expect(() =>
      daily(child({ perDay: 5 }), { results: [result(0, 'x')] }),
    ).not.toThrow()
  })

  it('rebuilds a solved quiz question from its key', () => {
    const q = QUIZ_BANK.find((x) => x.level === 2)!
    const out = daily(child({ level: 1 }), {
      results: [result(0, `quiz:${q.id}`, { level: 2 })],
    })
    expect(out[0].puzzle.key).toBe(`quiz:${q.id}`)
    expect(out[0].puzzle.prompt).toBe(q.prompt)
    expect(out[0].solved).toBe(true)
  })

  it('works with broken child settings and results of other children', () => {
    const broken = { ...child(), puzzles: { math: 'x' } } as unknown as Child
    expect(daily(broken)).toHaveLength(3)
    const other = daily(child(), {
      results: [result(0, 'quiz:fotter', { childId: 'k2' })],
    })
    expect(other.every((d) => !d.solved)).toBe(true)
  })
})

describe('puzzleStats', () => {
  const r = (date: ISODate, kind: 'math' | 'quiz', tries: number, i: number) =>
    result(0, `${kind}:${i}`, { date, kind, tries, id: `s${i}`, childId: 'k1' })

  it('counts the 7 days ending today, inclusive', () => {
    const results = [
      r('2026-11-25', 'math', 1, 1), // today
      r('2026-11-19', 'math', 3, 2), // 6 days ago: in
      r('2026-11-18', 'math', 1, 3), // 7 days ago: out
      r('2026-11-24', 'quiz', 1, 4),
      r('2026-11-22', 'quiz', 2, 5),
      r('2026-11-26', 'quiz', 1, 6), // the future: out
    ]
    expect(puzzleStats(results, 'k1', TODAY)).toEqual({
      math: { solved: 2, firstTry: 1 },
      quiz: { solved: 2, firstTry: 1 },
    })
  })

  it('is per child and zero when empty', () => {
    expect(puzzleStats([], 'k1', TODAY)).toEqual({
      math: { solved: 0, firstTry: 0 },
      quiz: { solved: 0, firstTry: 0 },
    })
    const results = [{ ...r('2026-11-25', 'math', 1, 1), childId: 'k2' }]
    expect(puzzleStats(results, 'k1', TODAY).math.solved).toBe(0)
    expect(puzzleStats(results, 'k2', TODAY).math.solved).toBe(1)
  })

  it('counts month and year boundaries correctly', () => {
    const results = [
      r('2026-12-30', 'math', 1, 1),
      r('2026-12-25', 'math', 1, 2),
    ]
    expect(puzzleStats(results, 'k1', '2027-01-02').math.solved).toBe(1)
  })
})
