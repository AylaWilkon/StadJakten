import type { Chore, ChoreSchedule, Completion } from '../types'
import { getTodaysChores, isChoreDoneToday } from './schedule'

const chore = (
  id: string,
  schedule: ChoreSchedule,
  extra: Partial<Chore> = {},
): Chore => ({
  id,
  icon: '🧹',
  title: id,
  childIds: ['a'],
  size: 1,
  schedule,
  requiresApproval: false,
  archived: false,
  ...extra,
})

const comp = (
  choreId: string,
  date: string,
  extra: Partial<Completion> = {},
): Completion => ({
  id: `${choreId}-${date}-${extra.childId ?? 'a'}`,
  choreId,
  childId: 'a',
  date,
  status: 'approved',
  treats: 1,
  createdAt: '',
  ...extra,
})

// 2026-11-25 is a Wednesday
const WED = '2026-11-25'

describe('getTodaysChores', () => {
  it('daily: always shown, done only with completion today', () => {
    const c = chore('d', { kind: 'daily' })
    expect(getTodaysChores([c], [], 'a', WED)).toEqual([
      { chore: c, done: false },
    ])
    expect(
      getTodaysChores([c], [comp('d', '2026-11-24')], 'a', WED)[0].done,
    ).toBe(false)
    expect(getTodaysChores([c], [comp('d', WED)], 'a', WED)[0].done).toBe(true)
  })

  it('weekdays: only on listed days', () => {
    const c = chore('w', { kind: 'weekdays', days: [1, 3] })
    expect(getTodaysChores([c], [], 'a', WED)).toHaveLength(1)
    expect(getTodaysChores([c], [], 'a', '2026-11-26')).toHaveLength(0) // Thursday
    expect(getTodaysChores([c], [comp('w', WED)], 'a', WED)[0].done).toBe(true)
  })

  it('weekly: done anywhere in the same week, not across the boundary', () => {
    const c = chore('wk', { kind: 'weekly' })
    expect(
      getTodaysChores([c], [comp('wk', '2026-11-23')], 'a', '2026-11-29')[0]
        .done,
    ).toBe(true) // Mon -> Sun
    expect(
      getTodaysChores([c], [comp('wk', '2026-11-29')], 'a', '2026-11-30')[0]
        .done,
    ).toBe(false) // Sun -> next Mon
    expect(
      getTodaysChores([c], [comp('wk', '2026-11-29')], 'a', '2026-11-30'),
    ).toHaveLength(1)
  })

  it('once: shown until completed, visible the day it is done, hidden after', () => {
    const c = chore('o', { kind: 'once' })
    expect(getTodaysChores([c], [], 'a', WED)[0].done).toBe(false)
    expect(getTodaysChores([c], [comp('o', WED)], 'a', WED)[0].done).toBe(true)
    expect(
      getTodaysChores([c], [comp('o', '2026-11-24')], 'a', WED),
    ).toHaveLength(0)
  })

  it('ignores rejected completions', () => {
    const d = chore('d', { kind: 'daily' })
    const o = chore('o', { kind: 'once' })
    const rej = [
      comp('d', WED, { status: 'rejected' }),
      comp('o', '2026-11-24', { status: 'rejected' }),
    ]
    const res = getTodaysChores([d, o], rej, 'a', WED)
    expect(res.map((r) => r.done)).toEqual([false, false])
  })

  it('counts pending completions', () => {
    const d = chore('d', { kind: 'daily' })
    expect(
      getTodaysChores([d], [comp('d', WED, { status: 'pending' })], 'a', WED)[0]
        .done,
    ).toBe(true)
  })

  it('excludes archived and other children chores; other children completions do not count', () => {
    const arch = chore('x', { kind: 'daily' }, { archived: true })
    const other = chore('y', { kind: 'daily' }, { childIds: ['b'] })
    const mine = chore('z', { kind: 'daily' })
    const res = getTodaysChores(
      [arch, other, mine],
      [comp('z', WED, { childId: 'b' })],
      'a',
      WED,
    )
    expect(res.map((r) => r.chore.id)).toEqual(['z'])
    expect(res[0].done).toBe(false)
  })

  it('keeps array order', () => {
    const cs = ['c', 'a', 'b'].map((id) => chore(id, { kind: 'daily' }))
    expect(getTodaysChores(cs, [], 'a', WED).map((r) => r.chore.id)).toEqual([
      'c',
      'a',
      'b',
    ])
  })

  it('isChoreDoneToday matches', () => {
    const c = chore('d', { kind: 'daily' })
    expect(isChoreDoneToday(c, [comp('d', WED)], 'a', WED)).toBe(true)
    expect(isChoreDoneToday(c, [], 'a', WED)).toBe(false)
  })
})
