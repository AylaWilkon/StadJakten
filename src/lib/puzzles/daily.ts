import { daysBetween } from '../game/dates'
import { getTodaysChores } from '../game/schedule'
import type {
  Child,
  Chore,
  Completion,
  ISODate,
  PuzzleKind,
  PuzzleResult,
  PuzzleSettings,
} from '../types'
import { QUIZ_BANK, type QuizQuestion } from './bank'
import { createMathPuzzle } from './math'
import { createRandom, shuffle } from './random'
import type { Puzzle } from './types'

export const DEFAULT_PUZZLES: PuzzleSettings = {
  math: true,
  quiz: true,
  level: 1,
  perDay: 3,
}

/** Treats for every solved puzzle, no matter how many tries it took. */
export const PUZZLE_TREATS = 1

/** The highest slot number we ever look at (perDay is at most 5). */
const MAX_SLOT = 9
const RECENT_DAYS = 7
const MATH_ATTEMPTS = 8
const MATH_EXTRA_ATTEMPTS = 40

export function normalizePuzzles(value: unknown): PuzzleSettings {
  const v =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {}
  const level = v.level
  const perDay = v.perDay
  return {
    math: typeof v.math === 'boolean' ? v.math : DEFAULT_PUZZLES.math,
    quiz: typeof v.quiz === 'boolean' ? v.quiz : DEFAULT_PUZZLES.quiz,
    level:
      level === 1 || level === 2 || level === 3 ? level : DEFAULT_PUZZLES.level,
    perDay:
      typeof perDay === 'number' &&
      Number.isInteger(perDay) &&
      perDay >= 1 &&
      perDay <= 5
        ? perDay
        : DEFAULT_PUZZLES.perDay,
  }
}

export interface DailyPuzzle {
  slot: number
  puzzle: Puzzle
  solved: boolean
}

/** How many envelopes are open today. */
export function unlockedPuzzles(a: {
  child: Child
  chores: Chore[]
  completions: Completion[]
  today: ISODate
}): number {
  const s = normalizePuzzles(a.child.puzzles)
  if (!s.math && !s.quiz) return 0
  const todays = getTodaysChores(a.chores, a.completions, a.child.id, a.today)
  if (todays.every((t) => t.done)) return s.perDay
  const done = new Set(
    a.completions
      .filter(
        (c) =>
          c.childId === a.child.id &&
          c.date === a.today &&
          c.status !== 'rejected',
      )
      .map((c) => c.choreId),
  )
  return Math.min(s.perDay, done.size)
}

// ---------------------------------------------------------------- building

/** A quiz question as a puzzle. The right answer is first in the bank. */
export function createQuizPuzzle(q: QuizQuestion, seed: string): Puzzle {
  const options = shuffle(
    createRandom(seed),
    q.options.map((o, i) => ({
      id: `o${i + 1}`,
      text: o.text,
      ...(o.picture ? { picture: o.picture } : {}),
    })),
  )
  return {
    key: `quiz:${q.id}`,
    kind: 'quiz',
    level: q.level,
    prompt: q.prompt,
    spoken: q.prompt,
    options,
    answerId: 'o1',
    visual: null,
    hint: q.hint,
    hintVisual: null,
    fact: q.fact,
  }
}

const mathSeed = (childId: string, day: ISODate, slot: number, n: number) =>
  `math|${childId}|${day}|${slot}|${n}`

interface Plan {
  child: Child
  settings: PuzzleSettings
  today: ISODate
  results: PuzzleResult[]
}

function kindOfSlot(p: Plan, slot: number): PuzzleKind {
  const { math, quiz } = p.settings
  if (math && !quiz) return 'math'
  if (quiz && !math) return 'quiz'
  const mathFirst = createRandom(`start|${p.child.id}|${p.today}`)() < 0.5
  return (slot % 2 === 0) === mathFirst ? 'math' : 'quiz'
}

/** Quiz questions of the level: not solved or solved longest ago first. */
function quizOrder(p: Plan): QuizQuestion[] {
  const last = new Map<string, ISODate>()
  for (const r of p.results) {
    if (r.childId !== p.child.id || r.date >= p.today) continue
    const seen = last.get(r.key)
    if (seen === undefined || r.date > seen) last.set(r.key, r.date)
  }
  const bank = QUIZ_BANK.filter((q) => q.level === p.settings.level)
  const mixed = shuffle(
    createRandom(`quiz|${p.child.id}|${p.today}|${p.settings.level}`),
    bank,
  )
  return mixed.sort((a, b) =>
    (last.get(`quiz:${a.id}`) ?? '').localeCompare(
      last.get(`quiz:${b.id}`) ?? '',
    ),
  )
}

/** The puzzles planned for slots 0..count-1. Slot n only depends on earlier slots. */
function planDay(p: Plan, count: number): Puzzle[] {
  const recent = new Set(
    p.results
      .filter(
        (r) =>
          r.childId === p.child.id &&
          r.kind === 'math' &&
          r.date < p.today &&
          daysBetween(r.date, p.today) <= RECENT_DAYS,
      )
      .map((r) => r.key),
  )
  const order = p.settings.quiz ? quizOrder(p) : []
  const used = new Set<string>()
  const out: Puzzle[] = []
  let quizCount = 0
  for (let slot = 0; slot < count; slot++) {
    let puzzle: Puzzle
    if (kindOfSlot(p, slot) === 'quiz' && order.length > 0) {
      const q = order[quizCount % order.length]
      quizCount++
      puzzle = createQuizPuzzle(q, `quizopts|${p.child.id}|${p.today}|${slot}`)
    } else {
      puzzle = createMathPuzzle(
        p.settings.level,
        mathSeed(p.child.id, p.today, slot, 0),
      )
      let fresh: Puzzle | null = null
      for (let n = 0; n < MATH_ATTEMPTS + MATH_EXTRA_ATTEMPTS; n++) {
        const c = createMathPuzzle(
          p.settings.level,
          mathSeed(p.child.id, p.today, slot, n),
        )
        if (used.has(c.key)) continue
        if (n < MATH_ATTEMPTS && recent.has(c.key)) {
          fresh ??= c // good enough if every try was recent
          continue
        }
        puzzle = c
        fresh = null
        break
      }
      if (fresh) puzzle = fresh
    }
    used.add(puzzle.key)
    out.push(puzzle)
  }
  return out
}

/** The puzzle of a solved result, as it was shown, where it can be found. */
function rebuild(r: PuzzleResult, p: Plan, planned: () => Puzzle): Puzzle {
  try {
    if (r.kind === 'quiz') {
      const q = QUIZ_BANK.find((x) => `quiz:${x.id}` === r.key)
      if (q)
        return createQuizPuzzle(q, `quizopts|${p.child.id}|${r.date}|${r.slot}`)
    } else {
      for (let n = 0; n < MATH_ATTEMPTS + MATH_EXTRA_ATTEMPTS; n++) {
        const c = createMathPuzzle(
          r.level,
          mathSeed(p.child.id, r.date, r.slot, n),
        )
        if (c.key === r.key) return c
      }
    }
  } catch {
    // fall through to the planned puzzle
  }
  return planned()
}

export function getDailyPuzzles(a: {
  child: Child
  chores: Chore[]
  completions: Completion[]
  results: PuzzleResult[]
  today: ISODate
}): DailyPuzzle[] {
  const settings = normalizePuzzles(a.child.puzzles)
  const unlocked = unlockedPuzzles(a)
  const solvedBySlot = new Map<number, PuzzleResult>()
  for (const r of a.results) {
    if (
      r.childId === a.child.id &&
      r.date === a.today &&
      Number.isInteger(r.slot) &&
      r.slot >= 0 &&
      r.slot <= MAX_SLOT &&
      !solvedBySlot.has(r.slot)
    )
      solvedBySlot.set(r.slot, r)
  }
  const slots = new Set<number>()
  for (let i = 0; i < unlocked; i++) slots.add(i)
  for (const s of solvedBySlot.keys()) slots.add(s)
  if (slots.size === 0) return []
  const plan: Plan = {
    child: a.child,
    settings,
    today: a.today,
    results: a.results,
  }
  const sorted = [...slots].sort((x, y) => x - y)
  const planned = planDay(plan, sorted[sorted.length - 1] + 1)
  return sorted.map((slot) => {
    const r = solvedBySlot.get(slot)
    if (r) {
      return {
        slot,
        puzzle: rebuild(r, plan, () => planned[slot]),
        solved: true,
      }
    }
    return { slot, puzzle: planned[slot], solved: false }
  })
}

// ---------------------------------------------------------------- stats

export interface PuzzleStats {
  solved: number
  firstTry: number
}

/** The 7 days ending today (inclusive), per kind. For the parent only. */
export function puzzleStats(
  results: PuzzleResult[],
  childId: string,
  today: ISODate,
): Record<PuzzleKind, PuzzleStats> {
  const stats: Record<PuzzleKind, PuzzleStats> = {
    math: { solved: 0, firstTry: 0 },
    quiz: { solved: 0, firstTry: 0 },
  }
  for (const r of results) {
    if (r.childId !== childId) continue
    const age = daysBetween(r.date, today)
    if (age < 0 || age > 6) continue
    const s = stats[r.kind]
    if (!s) continue
    s.solved++
    if (r.tries === 1) s.firstTry++
  }
  return stats
}
