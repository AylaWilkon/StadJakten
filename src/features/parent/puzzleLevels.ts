import { createMathPuzzleOfType, type MathType } from '../../lib/puzzles/math'
import { QUIZ_BANK } from '../../lib/puzzles/bank'
import type { PuzzleLevel } from '../../lib/types'

export const LEVELS: readonly PuzzleLevel[] = [1, 2, 3]

export const LEVEL_TITLES: Record<PuzzleLevel, string> = {
  1: 'Nivå 1 · ungefär 5–6 år',
  2: 'Nivå 2 · ungefär 7 år',
  3: 'Nivå 3 · ungefär 8 år',
}

/** One line per level, from the table in the game design (section 4b). */
export const LEVEL_DESCRIPTIONS: Record<PuzzleLevel, string> = {
  1: 'Räkna, flest eller minst, nästa tal och mönster. Quizsvaren är bilder.',
  2: 'Plus och minus till 20, talkamrater och dubbelt. Quiz med korta ord.',
  3: 'Plus och minus till 100, udda och jämna tal, hälften och gångertabellen. Längre quizfrågor.',
}

const EXAMPLE_TYPES: Record<PuzzleLevel, MathType> = {
  1: 'add5',
  2: 'add20',
  3: 'add100',
}

const EXAMPLE_SEED = 'exempel'

/** A fixed, real math question of the level. */
export function mathExample(level: PuzzleLevel): string {
  return createMathPuzzleOfType(level, EXAMPLE_TYPES[level], EXAMPLE_SEED)
    .prompt
}

/** A real question from the quiz bank, the first of the level. */
export function quizExample(level: PuzzleLevel): string {
  return (QUIZ_BANK.find((q) => q.level === level) ?? QUIZ_BANK[0]).prompt
}
