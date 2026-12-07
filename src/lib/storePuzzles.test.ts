import { resetClock, setClock } from './clock'
import {
  DEFAULT_PUZZLES,
  getDailyPuzzles,
  PUZZLE_TREATS,
} from './puzzles/daily'
import { STORAGE_KEY } from './storage/persist'
import { PET_COLORS, useGameStore } from './store'
import type { PuzzleResult } from './types'

const at = (y: number, m: number, d: number, h = 12) =>
  setClock(() => new Date(y, m - 1, d, h, 0))
const get = () => useGameStore.getState()

const childInput = {
  name: 'Eli',
  color: PET_COLORS[0],
  species: 'dammis' as const,
  petName: 'Pluff',
}

const TODAY = '2026-11-25'

beforeEach(() => {
  localStorage.clear()
  get().resetAll()
  at(2026, 11, 25)
})

afterEach(() => resetClock())

const daily = (childId: string, day = TODAY) =>
  getDailyPuzzles({
    child: get().children.find((c) => c.id === childId)!,
    chores: get().chores,
    completions: get().completions,
    results: get().puzzleResults,
    today: day,
  })

const pocket = (i = 0) => get().children[i].pet.treatsInPocket

function oldResult(date: string, id: string): PuzzleResult {
  return {
    id,
    childId: 'someone',
    date,
    slot: 0,
    key: 'quiz:fotter',
    kind: 'quiz',
    level: 1,
    tries: 1,
    createdAt: '',
  }
}

describe('children and puzzle settings', () => {
  it('gives new children the default settings, or the ones given', () => {
    const a = get().addChild(childInput)
    expect(a.puzzles).toEqual(DEFAULT_PUZZLES)
    const b = get().addChild({
      ...childInput,
      name: 'Sam',
      puzzles: { math: false, quiz: true, level: 2, perDay: 5 },
    })
    expect(get().children[1]).toEqual(b)
    expect(b.puzzles).toEqual({ math: false, quiz: true, level: 2, perDay: 5 })
    const c = get().addChild({
      ...childInput,
      puzzles: { math: true, quiz: true, level: 9 as 1, perDay: 0 },
    })
    expect(c.puzzles).toEqual(DEFAULT_PUZZLES)
  })

  it('merges and normalizes a partial update', () => {
    const c = get().addChild(childInput)
    get().updateChild(c.id, { puzzles: { level: 3 } })
    expect(get().children[0].puzzles).toEqual({ ...DEFAULT_PUZZLES, level: 3 })
    get().updateChild(c.id, { puzzles: { perDay: 5, math: false } })
    expect(get().children[0].puzzles).toEqual({
      math: false,
      quiz: true,
      level: 3,
      perDay: 5,
    })
    get().updateChild(c.id, { puzzles: { perDay: 99, level: 7 as 1 } })
    expect(get().children[0].puzzles).toMatchObject({ perDay: 3, level: 1 })
    get().updateChild(c.id, { puzzles: { perDay: undefined, level: 2 } })
    expect(get().children[0].puzzles).toMatchObject({ perDay: 3, level: 2 })
    get().updateChild(c.id, { name: 'Ny' })
    expect(get().children[0].puzzles).toMatchObject({ perDay: 3, level: 2 })
  })

  it('is part of the saved data', () => {
    get().addChild(childInput)
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
    expect(parsed.state.puzzleResults).toEqual([])
    expect(parsed.state.children[0].puzzles).toEqual(DEFAULT_PUZZLES)
  })
})

describe('solvePuzzle', () => {
  const setup = () => {
    const child = get().addChild(childInput)
    return { child, id: child.id }
  }

  it('gives one treat per slot and saves the result', () => {
    const { id } = setup()
    const p = daily(id)
    expect(p).toHaveLength(3)
    for (const [i, d] of p.entries()) {
      expect(get().solvePuzzle(id, d.slot, d.puzzle.key, 2)).toEqual({
        ok: true,
        treats: PUZZLE_TREATS,
      })
      expect(pocket()).toBe(i + 1)
    }
    expect(get().puzzleResults).toHaveLength(3)
    expect(get().puzzleResults[0]).toMatchObject({
      childId: id,
      date: TODAY,
      slot: 0,
      key: p[0].puzzle.key,
      kind: p[0].puzzle.kind,
      level: p[0].puzzle.level,
      tries: 2,
    })
    expect(get().puzzleResults[0].id).toBeTruthy()
    expect(get().puzzleResults[0].createdAt).toMatch(/^2026-11-25T/)
    expect(daily(id).every((d) => d.solved)).toBe(true)
  })

  it('refuses a second solve of the same slot', () => {
    const { id } = setup()
    const d = daily(id)[0]
    expect(get().solvePuzzle(id, 0, d.puzzle.key, 1).ok).toBe(true)
    expect(get().solvePuzzle(id, 0, d.puzzle.key, 1)).toEqual({
      ok: false,
      treats: 0,
    })
    expect(pocket()).toBe(1)
    expect(get().puzzleResults).toHaveLength(1)
  })

  it('refuses a wrong key, a locked slot and unknown children or slots', () => {
    const { id } = setup()
    const d = daily(id)
    const none = { ok: false, treats: 0 }
    expect(get().solvePuzzle(id, 0, 'nope', 1)).toEqual(none)
    expect(get().solvePuzzle(id, 0, d[1].puzzle.key, 1)).toEqual(none)
    expect(get().solvePuzzle(id, 3, 'x', 1)).toEqual(none)
    expect(get().solvePuzzle(id, -1, d[0].puzzle.key, 1)).toEqual(none)
    expect(get().solvePuzzle(id, 0.5, d[0].puzzle.key, 1)).toEqual(none)
    expect(get().solvePuzzle('ghost', 0, d[0].puzzle.key, 1)).toEqual(none)
    expect(pocket()).toBe(0)
    expect(get().puzzleResults).toEqual([])

    // Locked: a chore is left to do and nothing is finished.
    get().addChore({
      icon: '🛏️',
      title: 'Bädda',
      childIds: [id],
      size: 1,
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
    expect(daily(id)).toEqual([])
    expect(get().solvePuzzle(id, 0, d[0].puzzle.key, 1)).toEqual(none)
    expect(pocket()).toBe(0)
  })

  it('opens one slot per finished chore', () => {
    const { id } = setup()
    const chores = ['a', 'b'].map((title) =>
      get().addChore({
        icon: '🛏️',
        title,
        childIds: [id],
        size: 1,
        schedule: { kind: 'daily' },
        requiresApproval: false,
      }),
    )
    get().completeChore(id, chores[0].id)
    const before = pocket()
    const d = daily(id)
    expect(d).toHaveLength(1)
    expect(get().solvePuzzle(id, 0, d[0].puzzle.key, 1).ok).toBe(true)
    expect(pocket()).toBe(before + 1)
    expect(get().solvePuzzle(id, 1, 'any', 1).ok).toBe(false)
  })

  it('clamps tries to a whole number from 1 to 99', () => {
    const { id } = setup()
    const d = daily(id)
    const tries = [0, 500, 2.6]
    for (const [i, t] of tries.entries())
      get().solvePuzzle(id, i, d[i].puzzle.key, t)
    expect(get().puzzleResults.map((r) => r.tries)).toEqual([1, 99, 3])
    const again = get().addChild({ ...childInput, name: 'Sam' })
    const e = daily(again.id)
    get().solvePuzzle(again.id, 0, e[0].puzzle.key, NaN)
    get().solvePuzzle(again.id, 1, e[1].puzzle.key, -5)
    expect(
      get()
        .puzzleResults.slice(3)
        .map((r) => r.tries),
    ).toEqual([1, 1])
  })

  it('rejects a puzzle opened before midnight and solved after', () => {
    const { id } = setup()
    at(2026, 11, 25, 23)
    const opened = daily(id)[0].puzzle
    at(2026, 11, 26, 0)
    const tomorrow = daily(id, '2026-11-26')[0].puzzle
    expect(tomorrow.key).not.toBe(opened.key)
    expect(get().solvePuzzle(id, 0, opened.key, 1)).toEqual({
      ok: false,
      treats: 0,
    })
    expect(get().solvePuzzle(id, 0, tomorrow.key, 1).ok).toBe(true)
    expect(get().puzzleResults[0].date).toBe('2026-11-26')
  })

  it('rejects a puzzle when the settings changed while it was open', () => {
    const { id } = setup()
    const opened = daily(id)[0].puzzle
    get().updateChild(id, { puzzles: { level: 3, math: true, quiz: false } })
    const now = daily(id)[0].puzzle
    expect(now.key).not.toBe(opened.key)
    expect(get().solvePuzzle(id, 0, opened.key, 1).ok).toBe(false)
    expect(get().solvePuzzle(id, 0, now.key, 1).ok).toBe(true)
    expect(get().puzzleResults[0].level).toBe(3)
  })

  it('does not touch the boss, the bonus, completions or other children', () => {
    const { id } = setup()
    const other = get().addChild({ ...childInput, name: 'Sam' })
    get().addChore({
      icon: '🛏️',
      title: 'Bädda',
      childIds: [id],
      size: 2,
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
    const chore = get().chores[0]
    get().completeChore(id, chore.id)
    const bosses = structuredClone(get().bosses)
    const completions = structuredClone(get().completions)
    const lastBonusOn = get().children[0].lastBonusOn
    const otherBefore = structuredClone(get().children[1])
    for (const d of daily(id))
      expect(get().solvePuzzle(id, d.slot, d.puzzle.key, 1).ok).toBe(true)
    expect(get().bosses).toEqual(bosses)
    expect(get().completions).toEqual(completions)
    expect(get().children[0].lastBonusOn).toBe(lastBonusOn)
    expect(get().children[1]).toEqual(otherBefore)
    expect(other.id).toBe(get().children[1].id)
    // Treats came from the puzzles only, on top of the chore.
    expect(pocket()).toBe(2 + 1 + 3)
  })

  it('does not give the all-done bonus or take it away', () => {
    const { id } = setup()
    get().addChore({
      icon: '🛏️',
      title: 'Bädda',
      childIds: [id],
      size: 1,
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
    const first = get().completeChore(id, get().chores[0].id)
    expect(first.bonus).toBe(1)
    for (const d of daily(id)) get().solvePuzzle(id, d.slot, d.puzzle.key, 1)
    expect(get().children[0].lastBonusOn).toBe(TODAY)
    expect(pocket()).toBe(1 + 1 + 3)
  })

  it('removes the results of a removed child', () => {
    const { id } = setup()
    const other = get().addChild({ ...childInput, name: 'Sam' })
    for (const cid of [id, other.id]) {
      const d = daily(cid)[0]
      get().solvePuzzle(cid, 0, d.puzzle.key, 1)
    }
    expect(get().puzzleResults).toHaveLength(2)
    get().removeChild(id)
    expect(get().puzzleResults.map((r) => r.childId)).toEqual([other.id])
  })

  it('drops results older than 60 days when saving', () => {
    const { id } = setup()
    useGameStore.setState({
      puzzleResults: [
        oldResult('2026-09-01', 'too-old'),
        oldResult('2026-09-26', 'edge-old'), // 60 days ago
        oldResult('2026-09-25', 'just-too-old'), // 61 days ago
        oldResult('2026-11-20', 'recent'),
      ],
    })
    const d = daily(id)[0]
    expect(get().solvePuzzle(id, 0, d.puzzle.key, 1).ok).toBe(true)
    expect(
      get()
        .puzzleResults.map((r) => r.id)
        .slice(0, 2),
    ).toEqual(['edge-old', 'recent'])
    expect(get().puzzleResults).toHaveLength(3)
  })

  it('is saved and loaded again', async () => {
    const { id } = setup()
    const d = daily(id)[0]
    get().solvePuzzle(id, 0, d.puzzle.key, 1)
    const saved = get().puzzleResults
    const raw = localStorage.getItem(STORAGE_KEY)!
    useGameStore.setState({ puzzleResults: [] })
    localStorage.setItem(STORAGE_KEY, raw)
    await useGameStore.persist.rehydrate()
    expect(get().puzzleResults).toEqual(saved)
  })

  it('is cleared by resetAll', () => {
    const { id } = setup()
    get().solvePuzzle(id, 0, daily(id)[0].puzzle.key, 1)
    get().resetAll()
    expect(get().puzzleResults).toEqual([])
  })
})
