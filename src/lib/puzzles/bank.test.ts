import type { PuzzleLevel } from '../types'
import { QUIZ_BANK } from './bank'
import { createQuizPuzzle } from './daily'
import { PICTURE_IDS } from './pictures'

/**
 * Questions that break a rule are listed here and skipped by the rule test,
 * so the bank itself is never edited by this test file.
 */
const KNOWN_BROKEN = new Set<string>()

function mentions(text: string, token: string): boolean {
  const esc = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\p{L}\\d])${esc}(?![\\p{L}\\d])`, 'iu').test(text)
}

describe('quiz bank', () => {
  it('has unique ids', () => {
    const ids = QUIZ_BANK.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has at least 20 questions on every level', () => {
    for (const level of [1, 2, 3] as PuzzleLevel[])
      expect(
        QUIZ_BANK.filter((q) => q.level === level).length,
      ).toBeGreaterThanOrEqual(20)
  })

  it('has exactly three different options and no empty texts', () => {
    for (const q of QUIZ_BANK) {
      expect(q.options).toHaveLength(3)
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(3)
      for (const t of [
        q.prompt,
        q.hint,
        q.fact,
        ...q.options.map((o) => o.text),
      ])
        expect(t.trim().length, q.id).toBeGreaterThan(0)
    }
  })

  it('gives every level 1 option a valid picture, never twice in a question', () => {
    for (const q of QUIZ_BANK.filter((x) => x.level === 1)) {
      for (const o of q.options) {
        expect(o.picture, q.id).toBeTruthy()
        expect(PICTURE_IDS as readonly string[]).toContain(o.picture)
      }
      expect(new Set(q.options.map((o) => o.picture)).size, q.id).toBe(3)
    }
  })

  it('never gives the right answer away in the hint or the prompt', () => {
    for (const q of QUIZ_BANK) {
      if (KNOWN_BROKEN.has(q.id)) continue // listed in the report
      const right = q.options[0].text
      expect(mentions(q.hint, right), `${q.id} hint`).toBe(false)
      expect(mentions(q.prompt, right), `${q.id} prompt`).toBe(false)
    }
  })

  it('keeps the right answer when shuffled, and shuffles deterministically', () => {
    for (const q of QUIZ_BANK) {
      const p = createQuizPuzzle(q, 'seed')
      expect(p.options).toHaveLength(3)
      expect(p.options.find((o) => o.id === p.answerId)!.text).toBe(
        q.options[0].text,
      )
      expect(p.options.map((o) => o.text).sort()).toEqual(
        q.options.map((o) => o.text).sort(),
      )
      expect(createQuizPuzzle(q, 'seed')).toEqual(p)
      expect(p.key).toBe(`quiz:${q.id}`)
      expect(p.spoken).toBe(q.prompt)
      expect(p.visual).toBeNull()
    }
  })

  it('moves the right answer around between seeds', () => {
    const pos = [0, 0, 0]
    for (let i = 0; i < 300; i++) {
      const p = createQuizPuzzle(QUIZ_BANK[i % QUIZ_BANK.length], `s${i}`)
      pos[p.options.findIndex((o) => o.id === p.answerId)]++
    }
    for (const c of pos) expect(c).toBeGreaterThan(60)
  })
})
