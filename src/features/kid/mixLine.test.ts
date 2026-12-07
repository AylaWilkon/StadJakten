import { describe, expect, it } from 'vitest'
import { mixLine, type LineItem } from './mixLine'

const show = (items: LineItem[]) =>
  items
    .map((i) => (i.kind === 'chore' ? `C${i.index}` : `E${i.index}`))
    .join(' ')

describe('mixLine', () => {
  it('is empty with nothing on the line', () => {
    expect(mixLine(0, 0)).toEqual([])
  })

  it('keeps the chores alone when there are no envelopes', () => {
    expect(show(mixLine(3, 0))).toBe('C0 C1 C2')
  })

  it('hangs the envelopes alone when there are no chores', () => {
    expect(show(mixLine(0, 3))).toBe('E0 E1 E2')
  })

  it('hangs one envelope after the first chore', () => {
    expect(show(mixLine(4, 1))).toBe('C0 E0 C1 C2 C3')
    expect(show(mixLine(1, 1))).toBe('C0 E0')
  })

  it('spreads envelopes evenly between the chores', () => {
    expect(show(mixLine(4, 2))).toBe('C0 E0 C1 C2 E1 C3')
    expect(show(mixLine(3, 3))).toBe('C0 E0 C1 E1 C2 E2')
    expect(show(mixLine(6, 3))).toBe('C0 E0 C1 C2 E1 C3 C4 E2 C5')
  })

  it('hangs several envelopes after one chore when there are more envelopes', () => {
    expect(show(mixLine(1, 3))).toBe('C0 E0 E1 E2')
    expect(show(mixLine(2, 5))).toBe('C0 E0 E1 E2 C1 E3 E4')
  })

  it.each([
    [0, 0],
    [1, 0],
    [0, 4],
    [1, 3],
    [2, 5],
    [3, 3],
    [7, 2],
    [5, 5],
  ])(
    'keeps both orders and every item once (%i chores, %i envelopes)',
    (c, e) => {
      const items = mixLine(c, e)
      expect(items).toHaveLength(c + e)
      const chores = items.filter((i) => i.kind === 'chore').map((i) => i.index)
      const envelopes = items
        .filter((i) => i.kind === 'envelope')
        .map((i) => i.index)
      expect(chores).toEqual(Array.from({ length: c }, (_, i) => i))
      expect(envelopes).toEqual(Array.from({ length: e }, (_, i) => i))
    },
  )

  it('never starts with an envelope when there are chores', () => {
    for (let c = 1; c <= 8; c++) {
      for (let e = 0; e <= 8; e++) {
        expect(mixLine(c, e)[0].kind).toBe('chore')
      }
    }
  })

  it('is stable: the same input gives the same order', () => {
    expect(mixLine(5, 3)).toEqual(mixLine(5, 3))
  })

  it('does not move an envelope when a chore is added after it', () => {
    // Envelope 0 stays right after the first chore.
    expect(mixLine(2, 1).slice(0, 2)).toEqual(mixLine(6, 1).slice(0, 2))
  })
})
