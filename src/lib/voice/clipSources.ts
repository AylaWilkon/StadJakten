import { QUIZ_BANK } from '../puzzles/bank'
import { MATH_POOL_SIZE, MATH_TYPES, poolMathPuzzle } from '../puzzles/math'
import { swedishNumber } from '../puzzles/numbers'
import type { PuzzleLevel } from '../types'
import { CLIP_TEXTS, textKey } from './clips'

/**
 * Every fixed text the game can read aloud, and how it is read. Only the
 * audio script and the tests use this file. It is not part of the app.
 */
export interface ClipSource {
  key: string
  /** The text as the game asks for it. */
  text: string
  /** The same text as it is read: numbers and signs as words. */
  spoken: string
  /** One word or a few, like an answer. */
  short: boolean
}

const SIGNS: Record<string, string> = {
  '+': 'plus',
  '−': 'minus',
  '×': 'gånger',
  '=': 'är',
}

/** Answers that are a single letter are read as the letter's name. */
const LETTERS: Record<string, string> = { M: 'Em', N: 'En', S: 'Ess' }

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function spokenForm(text: string): string {
  if (LETTERS[text]) return `${LETTERS[text]}.`
  const words = text
    // Numbers above 100 are phone numbers (112), read digit by digit.
    .replace(/\d{3,}/g, (n) =>
      n === '100' ? n : [...n].map((d) => swedishNumber(Number(d))).join(' '),
    )
    .replace(/\d+/g, (n) => swedishNumber(Number(n)))
    .replace(/[+−×=]/g, (sign) => SIGNS[sign])
    .replace(/(^|[.!?] )([a-zåäö])/g, (_, before, letter) => {
      return before + capitalize(letter)
    })
  return /[.!?]$/.test(words) ? words : `${words}.`
}

export function clipSources(): ClipSource[] {
  const out = new Map<string, ClipSource>()
  const seen = new Set<string>()
  const add = (key: string, text: string, short: boolean) => {
    if (seen.has(text)) return
    if (out.has(key)) throw new Error(`Two texts share the clip ${key}`)
    seen.add(text)
    out.set(key, { key, text, spoken: spokenForm(text), short })
  }
  for (const [key, text] of CLIP_TEXTS) add(key, text, false)

  const puzzles = ([1, 2, 3] as PuzzleLevel[]).flatMap((level) =>
    MATH_TYPES[level].flatMap((type) =>
      Array.from({ length: MATH_POOL_SIZE }, (_, n) =>
        poolMathPuzzle(level, type, n),
      ),
    ),
  )
  for (const p of puzzles)
    for (const text of [p.spoken, p.hint, p.fact])
      add(textKey(text), text, false)

  const answers = [...puzzles, ...QUIZ_BANK].flatMap((p) =>
    p.options.map((o) => o.text),
  )
  for (const text of answers) add(textKey(text), text, true)
  return [...out.values()]
}
