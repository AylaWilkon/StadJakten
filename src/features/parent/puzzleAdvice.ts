import { puzzleStats } from '../../lib/puzzles/daily'
import type {
  ISODate,
  PuzzleKind,
  PuzzleResult,
  PuzzleSettings,
} from '../../lib/types'

/** A kind needs this many solved puzzles in the 7 days before we say anything. */
export const MIN_SOLVED_FOR_ADVICE = 8

export const ADVICE_UP =
  'Nästan allt går på första försöket. Prova gärna nästa nivå om barnet vill.'
export const ADVICE_DOWN =
  'Det kan kännas svårt just nu. Prova gärna nivån under.'

export type Advice = 'up' | 'down' | null

const KINDS: PuzzleKind[] = ['math', 'quiz']

/**
 * A gentle hint for the parent, never an automatic change. Only results from
 * the child's current level count, and only for kinds that are switched on.
 * With two kinds, at least one must point a way and none the other way.
 */
export function puzzleAdvice(
  results: PuzzleResult[],
  childId: string,
  settings: PuzzleSettings,
  today: ISODate,
): Advice {
  const atLevel = results.filter((r) => r.level === settings.level)
  const stats = puzzleStats(atLevel, childId, today)
  let easy = false
  let hard = false
  for (const kind of KINDS) {
    if (!settings[kind]) continue
    const { solved, firstTry } = stats[kind]
    if (solved < MIN_SOLVED_FOR_ADVICE) continue
    // Whole numbers only: 90 % is firstTry * 10 >= solved * 9.
    if (firstTry * 10 >= solved * 9) easy = true
    if (firstTry * 10 <= solved * 4) hard = true
  }
  // Compare the kinds before looking at the level. Otherwise hard quizzes on
  // level 1 would be ignored, and easy math alone would suggest level 2.
  if (easy === hard) return null
  if (easy) return settings.level < 3 ? 'up' : null
  return settings.level > 1 ? 'down' : null
}

/** The text of a piece of advice, or null. */
export function adviceText(advice: Advice): string | null {
  if (advice === 'up') return ADVICE_UP
  if (advice === 'down') return ADVICE_DOWN
  return null
}

const KIND_NAMES: Record<PuzzleKind, string> = { math: 'Matte', quiz: 'Quiz' }

/** "Matte: 6 lösta, 4 på första försöket", with the grammar of one. */
export function statsLine(
  kind: PuzzleKind,
  solved: number,
  firstTry: number,
): string {
  const name = KIND_NAMES[kind]
  if (solved === 0) return `${name}: Inga lösta än.`
  const solvedText = solved === 1 ? '1 löst' : `${solved} lösta`
  return `${name}: ${solvedText}, ${firstTry} på första försöket`
}
