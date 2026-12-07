import type { Chore, TodayChore } from '../types'
import { ALL_DONE_BONUS, earnsAllDoneBonus } from './bonus'

const chore: Chore = {
  id: 'c',
  icon: '🧹',
  title: 'T',
  childIds: [],
  size: 1,
  schedule: { kind: 'daily' },
  requiresApproval: false,
  archived: false,
}
const e = (done: boolean): TodayChore => ({ chore, done })

describe('earnsAllDoneBonus', () => {
  it('is 1 treat', () => expect(ALL_DONE_BONUS).toBe(1))
  it('is false for an empty list', () => {
    expect(earnsAllDoneBonus([], null, '2026-11-25')).toBe(false)
  })
  it('is false when something is not done', () => {
    expect(earnsAllDoneBonus([e(true), e(false)], null, '2026-11-25')).toBe(
      false,
    )
  })
  it('is true when all are done and no bonus today', () => {
    expect(earnsAllDoneBonus([e(true), e(true)], null, '2026-11-25')).toBe(true)
    expect(earnsAllDoneBonus([e(true)], '2026-11-24', '2026-11-25')).toBe(true)
  })
  it('is false when the bonus was already given today', () => {
    expect(earnsAllDoneBonus([e(true)], '2026-11-25', '2026-11-25')).toBe(false)
  })
})
