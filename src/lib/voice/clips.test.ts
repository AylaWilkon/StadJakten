import { describe, expect, it } from 'vitest'
import { createMathPuzzle } from '../puzzles/math'
import { CLIP_TEXTS, clipKeyFor, textKey } from './clips'
import { clipSources, spokenForm } from './clipSources'
import recorded from './clipTexts.json'
import { LINES } from './lines'
import { VOICE_CLIPS } from './manifest'

const files = Object.keys(import.meta.glob('/public/voice/*.mp3')).map((f) =>
  f.replace('/public/voice/', '').replace('.mp3', ''),
)
const sources = clipSources()

describe('audio clips', () => {
  it('the manifest and the files match', () => {
    expect([...files].sort()).toEqual([...VOICE_CLIPS].sort())
  })

  it('every clip still says the text on the screen', () => {
    expect(Object.keys(recorded).sort()).toEqual([...VOICE_CLIPS].sort())
    const texts = new Map(sources.map((s) => [s.key, s.text]))
    for (const [key, text] of Object.entries(recorded))
      expect(texts.get(key), key).toBe(text)
  })
})

describe('clip names', () => {
  it('finds the clip for a text', () => {
    expect(clipKeyFor(LINES['who.prompt'])).toBe('who.prompt')
    for (const text of CLIP_TEXTS.values())
      expect(CLIP_TEXTS.get(clipKeyFor(text))).toBe(text)
    for (const s of sources) expect(clipKeyFor(s.text)).toBe(s.key)
  })

  it('is stable, safe as a file name, and differs between texts', () => {
    expect(textKey('Hög 1')).toBe(textKey('Hög 1'))
    expect(textKey('Hög 1')).not.toBe(textKey('Hög 2'))
    expect(new Set(sources.map((s) => s.key)).size).toBe(sources.length)
    for (const s of sources) expect(s.key).toMatch(/^[a-zA-Z0-9.-]+$/)
  })
})

describe('what is read aloud', () => {
  it('covers everything a math puzzle can say', () => {
    const texts = new Set(sources.map((s) => s.text))
    for (const level of [1, 2, 3] as const)
      for (let i = 0; i < 400; i++) {
        const p = createMathPuzzle(level, `cover${i}`)
        for (const t of [
          p.spoken,
          p.hint,
          p.fact,
          ...p.options.map((o) => o.text),
        ])
          expect(texts.has(t), t).toBe(true)
      }
  })

  it('reads numbers and signs as words', () => {
    expect(spokenForm('2 + 1 = 3. Två nallar.')).toBe(
      'Två plus ett är tre. Två nallar.',
    )
    expect(spokenForm('18 − 6 = 12')).toBe('Arton minus sex är tolv.')
    expect(spokenForm('Tänk dubbelt: 9 + 9.')).toBe(
      'Tänk dubbelt: nio plus nio.',
    )
    expect(spokenForm('2 × 9 = 18.')).toBe('Två gånger nio är arton.')
    expect(spokenForm('100')).toBe('Hundra.')
    expect(spokenForm('M')).toBe('Em.')
    expect(spokenForm('Ring 112.')).toBe('Ring ett ett två.')
    expect(spokenForm('123')).toBe('Ett två tre.')
    for (const s of sources) expect(s.spoken).not.toMatch(/[0-9+−×=]/)
  })
})
