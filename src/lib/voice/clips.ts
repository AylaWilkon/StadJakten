import { QUIZ_BANK } from '../puzzles/bank'
import { LINES } from './lines'

/**
 * Texts whose audio file has a readable name: the narrator's lines by their
 * id, and the quiz questions, hints and facts. The files of all other texts
 * (math and answers, see clipSources.ts) are named after the text itself.
 */
export const CLIP_TEXTS: ReadonlyMap<string, string> = new Map<string, string>([
  ...Object.entries(LINES),
  ...QUIZ_BANK.flatMap((q): [string, string][] => [
    [`quiz.${q.id}.prompt`, q.prompt],
    [`quiz.${q.id}.hint`, q.hint],
    [`quiz.${q.id}.fact`, q.fact],
  ]),
])

const KEY_BY_TEXT: ReadonlyMap<string, string> = new Map(
  [...CLIP_TEXTS].reverse().map(([key, text]) => [text, key]),
)

/**
 * A short name made from the text (two 32-bit FNV-1a style hashes). A changed
 * text gets a new name, so it can never play the audio of the old text.
 */
export function textKey(text: string): string {
  let a = 0x811c9dc5
  let b = 0x2f0b4c47
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 0x01000193)
    b = Math.imul(b ^ c, 0x5bd1e995)
    b ^= b >>> 15
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0')
  return `t.${hex(a)}${hex(b)}`
}

/** The name of the file that says exactly this text, if it has been made. */
export function clipKeyFor(text: string): string {
  return KEY_BY_TEXT.get(text) ?? textKey(text)
}
