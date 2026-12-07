import type {
  Chore,
  ChoreSchedule,
  Completion,
  ISODate,
  WeeklyBoss,
} from '../types'
import {
  BOSS_NAMES,
  BOSS_ORDER,
  CHEST_TREATS,
  attackBoss,
  chargeBoss,
  chargesFor,
  daysLeftInWeek,
  ensureBoss,
  getCurrentBoss,
  getPendingRewards,
  getPreviousBoss,
  getUnopenedChests,
  possibleTreats,
  suggestedHp,
} from './boss'
import { parseISODate, toISODate } from './dates'
import { getTodaysChores } from './schedule'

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

const boss = (
  weekStart: ISODate,
  extra: Partial<WeeklyBoss> = {},
): WeeklyBoss => ({
  weekStart,
  bossId: 'dammrattekungen',
  maxHp: 10,
  damage: 0,
  hpMode: 'auto',
  familyReward: null,
  rewardGiven: false,
  defeatedAt: null,
  chestChildIds: [],
  charges: {},
  ...extra,
})

// Week of Monday 2026-11-23 … Sunday 2026-11-29.
const MON = '2026-11-23'
const WED = '2026-11-25'
const SUN = '2026-11-29'
const daily = chore('d', { kind: 'daily' })

describe('constants', () => {
  it('has the four bosses in order with names', () => {
    expect(BOSS_ORDER).toEqual([
      'dammrattekungen',
      'smulfursten',
      'strumptrollet',
      'lerklumpen',
    ])
    expect(BOSS_NAMES.dammrattekungen).toBe('Dammråttekungen')
    expect(BOSS_NAMES.smulfursten).toBe('Smulfursten')
    expect(BOSS_NAMES.strumptrollet).toBe('Strumptrollet')
    expect(BOSS_NAMES.lerklumpen).toBe('Lerklumpen')
    expect(CHEST_TREATS).toBe(3)
  })
})

describe('suggestedHp', () => {
  it('is 0 for nothing to earn', () => {
    expect(suggestedHp(0)).toBe(0)
    expect(suggestedHp(-3)).toBe(0)
  })

  it('is 70 percent rounded up, at least 1', () => {
    expect(suggestedHp(1)).toBe(1)
    expect(suggestedHp(2)).toBe(2)
    expect(suggestedHp(3)).toBe(3)
    expect(suggestedHp(5)).toBe(4)
    expect(suggestedHp(15)).toBe(11)
  })

  it('has no floating-point overshoot', () => {
    expect(suggestedHp(10)).toBe(7)
    expect(suggestedHp(20)).toBe(14)
    expect(suggestedHp(30)).toBe(21)
    expect(suggestedHp(100)).toBe(70)
  })
})

describe('daysLeftInWeek', () => {
  it('counts today: Monday 7 … Sunday 1', () => {
    const days = [
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]
    expect(days.map(daysLeftInWeek)).toEqual([7, 6, 5, 4, 3, 2, 1])
  })
})

describe('possibleTreats', () => {
  it('counts daily chores for each remaining day', () => {
    expect(possibleTreats([daily], [], ['a'], MON)).toBe(7)
    expect(possibleTreats([daily], [], ['a'], WED)).toBe(5)
    expect(possibleTreats([daily], [], ['a'], SUN)).toBe(1)
    expect(possibleTreats([{ ...daily, size: 3 }], [], ['a'], WED)).toBe(15)
  })

  it('skips days already done and ignores rejected completions', () => {
    const done = [
      comp('d', WED),
      comp('d', '2026-11-26', { status: 'rejected' }),
    ]
    expect(possibleTreats([daily], done, ['a'], WED)).toBe(4)
    expect(possibleTreats([daily], done, ['a'], '2026-11-26')).toBe(4)
    // Pending counts as done.
    expect(
      possibleTreats(
        [daily],
        [comp('d', WED, { status: 'pending' })],
        ['a'],
        WED,
      ),
    ).toBe(4)
  })

  it('ignores completions before the start day', () => {
    expect(possibleTreats([daily], [comp('d', MON)], ['a'], WED)).toBe(5)
  })

  it('counts weekdays only on the chosen remaining days', () => {
    const c = chore('w', { kind: 'weekdays', days: [1, 3, 6] }, { size: 2 })
    expect(possibleTreats([c], [], ['a'], MON)).toBe(6)
    expect(possibleTreats([c], [], ['a'], WED)).toBe(4)
    expect(possibleTreats([c], [], ['a'], '2026-11-27')).toBe(2)
    expect(possibleTreats([c], [], ['a'], SUN)).toBe(0)
  })

  it('counts a weekly chore once unless done this week', () => {
    const c = chore('wk', { kind: 'weekly' }, { size: 3 })
    expect(possibleTreats([c], [], ['a'], SUN)).toBe(3)
    expect(possibleTreats([c], [comp('wk', MON)], ['a'], SUN)).toBe(0)
    expect(possibleTreats([c], [comp('wk', '2026-11-22')], ['a'], SUN)).toBe(3)
    expect(
      possibleTreats(
        [c],
        [comp('wk', MON, { status: 'rejected' })],
        ['a'],
        WED,
      ),
    ).toBe(3)
  })

  it('counts a once chore once unless ever done', () => {
    const c = chore('o', { kind: 'once' }, { size: 2 })
    expect(possibleTreats([c], [], ['a'], WED)).toBe(2)
    expect(possibleTreats([c], [comp('o', '2026-10-01')], ['a'], WED)).toBe(0)
    expect(possibleTreats([c], [comp('o', WED)], ['a'], WED)).toBe(0)
  })

  it('multiplies by children and skips unknown children and archived chores', () => {
    const shared = chore('s', { kind: 'daily' }, { childIds: ['a', 'b', 'x'] })
    const old = chore('old', { kind: 'daily' }, { archived: true })
    expect(possibleTreats([shared, old], [], ['a', 'b'], SUN)).toBe(2)
    expect(
      possibleTreats(
        [shared],
        [comp('s', SUN, { childId: 'b' })],
        ['a', 'b'],
        SUN,
      ),
    ).toBe(1)
    expect(possibleTreats([shared], [], [], SUN)).toBe(0)
  })

  it('works across the year boundary', () => {
    expect(possibleTreats([daily], [], ['a'], '2026-12-28')).toBe(7)
    expect(possibleTreats([daily], [], ['a'], '2026-12-31')).toBe(4)
    expect(possibleTreats([daily], [], ['a'], '2027-01-03')).toBe(1)
  })
})

describe('possibleTreats agrees with getTodaysChores', () => {
  const chores: Chore[] = [
    chore('d1', { kind: 'daily' }, { childIds: ['a', 'b'] }),
    chore('d3', { kind: 'daily' }, { childIds: ['a'], size: 3 }),
    chore(
      'wd',
      { kind: 'weekdays', days: [1, 3, 5, 7] },
      { childIds: ['a', 'b'], size: 2 },
    ),
    chore(
      'wd2',
      { kind: 'weekdays', days: [2, 6] },
      { childIds: ['b'], size: 3 },
    ),
    chore('wk', { kind: 'weekly' }, { childIds: ['a', 'b'], size: 3 }),
    chore('o', { kind: 'once' }, { childIds: ['b'], size: 2 }),
    chore('arch', { kind: 'daily' }, { archived: true }),
  ]
  const children = ['a', 'b']

  const simulate = (start: ISODate, initial: Completion[]): number => {
    const completions = [...initial]
    let total = 0
    const d = parseISODate(start)
    for (let i = 0; i < daysLeftInWeek(start); i++) {
      const day = toISODate(d)
      for (const childId of children) {
        for (const t of getTodaysChores(chores, completions, childId, day)) {
          if (t.done) continue
          completions.push(comp(t.chore.id, day, { childId }))
          total += t.chore.size
        }
      }
      d.setDate(d.getDate() + 1)
    }
    return total
  }

  const starts = [
    '2026-11-23',
    '2026-11-24',
    '2026-11-25',
    '2026-11-26',
    '2026-11-27',
    '2026-11-28',
    '2026-11-29',
  ]

  it.each(starts)('from an empty slate starting %s', (start) => {
    expect(possibleTreats(chores, [], children, start)).toBe(
      simulate(start, []),
    )
  })

  it.each(starts)('with earlier progress starting %s', (start) => {
    const initial = [
      comp('d1', start),
      comp('wd', start, { childId: 'b' }),
      comp('wk', MON),
      comp('d3', MON),
      comp('o', MON, { childId: 'b' }),
      comp('d1', start, { childId: 'b', status: 'rejected' }),
    ]
    const sim = simulate(start, initial)
    expect(possibleTreats(chores, initial, children, start)).toBe(sim)
  })
})

describe('getCurrentBoss / getPreviousBoss', () => {
  const list = [boss('2026-11-16'), boss(MON)]

  it('finds the boss of this week from any weekday', () => {
    expect(getCurrentBoss(list, MON)).toBe(list[1])
    expect(getCurrentBoss(list, SUN)).toBe(list[1])
    expect(getCurrentBoss(list, '2026-11-30')).toBeNull()
    expect(getCurrentBoss([], MON)).toBeNull()
  })

  it('finds only the boss of exactly the week before', () => {
    expect(getPreviousBoss(list, WED)).toBe(list[0])
    expect(getPreviousBoss(list, '2026-11-18')).toBeNull()
    expect(getPreviousBoss([boss('2026-11-09')], WED)).toBeNull()
  })

  it('finds the previous week across the year boundary', () => {
    const l = [boss('2026-12-28')]
    expect(getPreviousBoss(l, '2027-01-04')).toBe(l[0])
    expect(getCurrentBoss(l, '2027-01-03')).toBe(l[0])
  })
})

describe('getUnopenedChests / getPendingRewards', () => {
  const list = [
    boss('2026-11-23', { chestChildIds: ['a', 'b'] }),
    boss('2026-11-09', { chestChildIds: ['a'] }),
    boss('2026-11-16', { chestChildIds: ['b'] }),
  ]

  it('lists a child chests oldest first', () => {
    expect(getUnopenedChests(list, 'a').map((b) => b.weekStart)).toEqual([
      '2026-11-09',
      '2026-11-23',
    ])
    expect(getUnopenedChests(list, 'b').map((b) => b.weekStart)).toEqual([
      '2026-11-16',
      '2026-11-23',
    ])
    expect(getUnopenedChests(list, 'z')).toEqual([])
  })

  it('does not reorder or mutate the input', () => {
    getUnopenedChests(list, 'a')
    expect(list.map((b) => b.weekStart)).toEqual([
      '2026-11-23',
      '2026-11-09',
      '2026-11-16',
    ])
  })

  it('lists defeated, rewarded, not given bosses oldest first', () => {
    const l = [
      boss('2026-11-23', { defeatedAt: 'x', familyReward: 'Glass' }),
      boss('2026-11-16', { defeatedAt: 'x', familyReward: 'Bio' }),
      boss('2026-11-09', {
        defeatedAt: 'x',
        familyReward: 'Tog',
        rewardGiven: true,
      }),
      boss('2026-11-02', { defeatedAt: 'x', familyReward: null }),
      boss('2026-10-26', { defeatedAt: null, familyReward: 'Ej klar' }),
    ]
    expect(getPendingRewards(l).map((b) => b.weekStart)).toEqual([
      '2026-11-16',
      '2026-11-23',
    ])
  })
})

describe('ensureBoss', () => {
  const kids = ['a']

  it('creates the first boss ever midweek, in auto mode', () => {
    const out = ensureBoss([], [daily], [], kids, WED)
    expect(out).toEqual([
      {
        weekStart: MON,
        bossId: 'dammrattekungen',
        maxHp: 4, // 5 days -> ceil(3.5)
        damage: 0,
        hpMode: 'auto',
        familyReward: null,
        rewardGiven: false,
        defeatedAt: null,
        chestChildIds: [],
        charges: {},
      },
    ])
  })

  it('creates a boss on a Sunday when something is left', () => {
    const out = ensureBoss([], [daily], [], kids, SUN)
    expect(out).toHaveLength(1)
    expect(out[0].maxHp).toBe(1)
  })

  it('creates no boss when nothing is left to earn', () => {
    const bosses: WeeklyBoss[] = []
    expect(ensureBoss(bosses, [daily], [comp('d', SUN)], kids, SUN)).toBe(
      bosses,
    )
    expect(ensureBoss(bosses, [], [], kids, WED)).toBe(bosses)
    expect(ensureBoss(bosses, [daily], [], [], WED)).toBe(bosses)
  })

  it('never lets HP exceed what is earnable at creation', () => {
    for (const size of [1, 2, 3] as const) {
      for (const start of [MON, WED, SUN]) {
        const cs = [chore('x', { kind: 'daily' }, { size })]
        const possible = possibleTreats(cs, [], kids, start)
        const out = ensureBoss([], cs, [], kids, start)
        expect(out[0].maxHp).toBeLessThanOrEqual(possible)
        expect(out[0].maxHp).toBeGreaterThan(0)
      }
    }
  })

  it('rotates to the next boss and wraps around', () => {
    let bosses: WeeklyBoss[] = []
    const weeks = [
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
    ]
    for (const w of weeks) bosses = ensureBoss(bosses, [daily], [], kids, w)
    expect(bosses.map((b) => b.bossId)).toEqual([
      'dammrattekungen',
      'smulfursten',
      'strumptrollet',
      'lerklumpen',
      'dammrattekungen',
    ])
  })

  it('continues the rotation after a skipped week', () => {
    const before = [boss('2026-11-09', { bossId: 'smulfursten' })]
    const out = ensureBoss(before, [daily], [], kids, MON)
    expect(out).toHaveLength(2)
    expect(out[1].bossId).toBe('strumptrollet')
    expect(out[1].weekStart).toBe(MON)
    expect(out[0]).toBe(before[0])
  })

  it('uses the most recent earlier week regardless of array order', () => {
    const before = [
      boss('2026-11-16', { bossId: 'lerklumpen' }),
      boss('2026-10-26', { bossId: 'smulfursten' }),
    ]
    expect(ensureBoss(before, [daily], [], kids, MON)[2].bossId).toBe(
      'dammrattekungen',
    )
  })

  it('handles the year boundary week and the Sunday -> Monday rollover', () => {
    const dec = ensureBoss([], [daily], [], kids, '2026-12-28')
    expect(dec[0].weekStart).toBe('2026-12-28')
    expect(dec[0].maxHp).toBe(5) // 7 days
    // Same boss for every day of the week, even on Sunday 2027-01-03.
    expect(
      ensureBoss(dec, [daily], [comp('d', '2026-12-28')], kids, '2027-01-01')[0]
        .maxHp,
    ).toBe(suggestedHp(3))
    const sun = ensureBoss(dec, [daily], [], kids, '2027-01-03')
    expect(sun).toHaveLength(1)
    const mon = ensureBoss(sun, [daily], [], kids, '2027-01-04')
    expect(mon).toHaveLength(2)
    expect(mon[1].weekStart).toBe('2027-01-04')
    expect(mon[1].bossId).toBe('smulfursten')
  })

  it('never creates a duplicate weekStart', () => {
    let bosses = ensureBoss([], [daily], [], kids, MON)
    for (const d of [MON, WED, SUN, MON])
      bosses = ensureBoss(bosses, [daily], [], kids, d)
    expect(bosses.filter((b) => b.weekStart === MON)).toHaveLength(1)
  })

  it('updates auto HP with zero damage when the suggestion changes', () => {
    const start = ensureBoss([], [daily], [], kids, MON)
    expect(start[0].maxHp).toBe(5)
    const later = ensureBoss(start, [daily], [], kids, WED)
    expect(later[0].maxHp).toBe(4)
    expect(later[0].hpMode).toBe('auto')
    expect(later).not.toBe(start)
    expect(start[0].maxHp).toBe(5)
    const more = ensureBoss(
      later,
      [daily, chore('e', { kind: 'daily' })],
      [],
      kids,
      WED,
    )
    expect(more[0].maxHp).toBe(7)
  })

  it('returns the same reference when nothing changes', () => {
    const start = ensureBoss([], [daily], [], kids, WED)
    expect(ensureBoss(start, [daily], [], kids, WED)).toBe(start)
  })

  it('leaves HP alone when the suggestion drops to 0', () => {
    const start = [boss(MON, { maxHp: 4 })]
    expect(ensureBoss(start, [daily], [comp('d', SUN)], kids, SUN)).toBe(start)
    expect(ensureBoss(start, [], [], kids, WED)).toBe(start)
  })

  it('does not update HP after a hit, in manual mode or when defeated', () => {
    const hit = [boss(MON, { maxHp: 9, damage: 1 })]
    expect(ensureBoss(hit, [daily], [], kids, WED)).toBe(hit)
    const manual = [boss(MON, { maxHp: 9, hpMode: 'manual' })]
    expect(ensureBoss(manual, [daily], [], kids, WED)).toBe(manual)
    const won = [boss(MON, { maxHp: 9, damage: 9, defeatedAt: 'x' })]
    expect(ensureBoss(won, [daily], [], kids, WED)).toBe(won)
  })

  it('does not touch other weeks bosses', () => {
    const old = boss('2026-11-16', { maxHp: 99 })
    const cur = boss(MON, { maxHp: 99 })
    const out = ensureBoss([old, cur], [daily], [], kids, WED)
    expect(out[0]).toBe(old)
    expect(out[1].maxHp).toBe(4)
  })
})

describe('ensureBoss lock', () => {
  it('does not resize the boss once something is charged', () => {
    const charged = [boss(MON, { maxHp: 9, charges: { a: 2 } })]
    expect(ensureBoss(charged, [daily], [], ['a'], WED)).toBe(charged)
  })

  it('still resizes when charges are all zero', () => {
    const start = [boss(MON, { maxHp: 9, charges: { a: 0 } })]
    expect(ensureBoss(start, [daily], [], ['a'], WED)[0].maxHp).toBe(4)
  })

  it('creates new bosses with no charges', () => {
    expect(ensureBoss([], [daily], [], ['a'], WED)[0].charges).toEqual({})
  })
})

describe('chargeBoss', () => {
  it('does nothing without a current boss', () => {
    const bosses: WeeklyBoss[] = []
    expect(chargeBoss(bosses, 2, 'a', WED)).toEqual({ bosses, charged: 0 })
    const other = [boss('2026-11-16')]
    expect(chargeBoss(other, 2, 'a', WED).bosses).toBe(other)
  })

  it('does nothing for amount <= 0 or invalid', () => {
    const bosses = [boss(MON)]
    for (const amount of [0, -1, NaN, Infinity])
      expect(chargeBoss(bosses, amount, 'a', WED)).toEqual({
        bosses,
        charged: 0,
      })
  })

  it('adds to that child without mutating, no cap', () => {
    const bosses = [boss(MON, { charges: { a: 1 } })]
    const r = chargeBoss(bosses, 50, 'a', WED)
    expect(r.charged).toBe(50)
    expect(r.bosses[0].charges).toEqual({ a: 51 })
    expect(r.bosses[0].damage).toBe(0)
    expect(bosses[0].charges).toEqual({ a: 1 })
    expect(chargeBoss(r.bosses, 2, 'b', WED).bosses[0].charges).toEqual({
      a: 51,
      b: 2,
    })
  })

  it('does nothing once defeated', () => {
    const won = [boss(MON, { damage: 10, defeatedAt: 'x' })]
    expect(chargeBoss(won, 3, 'a', WED).bosses).toBe(won)
  })

  it('only charges this weeks boss', () => {
    const old = boss('2026-11-16')
    const cur = boss(MON)
    const r = chargeBoss([old, cur], 1, 'a', SUN)
    expect(r.bosses[0]).toBe(old)
    expect(r.bosses[1].charges).toEqual({ a: 1 })
  })
})

describe('attackBoss', () => {
  const kids = ['a', 'b']
  const NOW = '2026-11-25T12:00:00.000Z'

  it('does nothing without a boss, charges, or once defeated', () => {
    const none: WeeklyBoss[] = []
    expect(attackBoss(none, 'a', kids, WED, NOW)).toEqual({
      bosses: none,
      hit: false,
      defeated: false,
    })
    const empty = [boss(MON, { charges: { b: 3 } })]
    expect(attackBoss(empty, 'a', kids, WED, NOW).bosses).toBe(empty)
    expect(attackBoss(empty, 'a', kids, WED, NOW).hit).toBe(false)
    const won = [boss(MON, { damage: 10, defeatedAt: NOW, charges: { a: 2 } })]
    const r = attackBoss(won, 'a', kids, WED, NOW)
    expect(r.bosses).toBe(won)
    expect(r.hit).toBe(false)
  })

  it('removes one heart and one bubble without mutating', () => {
    const bosses = [boss(MON, { charges: { a: 3, b: 1 } })]
    const r = attackBoss(bosses, 'a', kids, WED, NOW)
    expect(r.hit).toBe(true)
    expect(r.defeated).toBe(false)
    expect(r.bosses[0]).toMatchObject({
      damage: 1,
      defeatedAt: null,
      chestChildIds: [],
      charges: { a: 2, b: 1 },
    })
    expect(bosses[0].damage).toBe(0)
    expect(bosses[0].charges).toEqual({ a: 3, b: 1 })
  })

  it('defeats on the last heart, gives every child a chest, clears charges', () => {
    const bosses = [boss(MON, { damage: 9, charges: { a: 4, b: 2 } })]
    const r = attackBoss(bosses, 'a', kids, WED, NOW)
    expect(r).toMatchObject({ hit: true, defeated: true })
    expect(r.bosses[0]).toMatchObject({
      damage: 10,
      defeatedAt: NOW,
      chestChildIds: ['a', 'b'],
      charges: {},
    })
  })

  it('only hits this weeks boss', () => {
    const old = boss('2026-11-16', { charges: { a: 1 } })
    const cur = boss(MON, { charges: { a: 1 } })
    const r = attackBoss([old, cur], 'a', kids, SUN, NOW)
    expect(r.bosses[0]).toBe(old)
    expect(r.bosses[1].damage).toBe(1)
  })
})

describe('chargesFor', () => {
  it('is 0 without a boss or charges', () => {
    expect(chargesFor(null, 'a')).toBe(0)
    expect(chargesFor(boss(MON), 'a')).toBe(0)
  })

  it('shows the charges, capped by hearts left, never negative', () => {
    expect(chargesFor(boss(MON, { charges: { a: 4 } }), 'a')).toBe(4)
    expect(chargesFor(boss(MON, { charges: { a: 50 } }), 'a')).toBe(10)
    expect(chargesFor(boss(MON, { damage: 8, charges: { a: 50 } }), 'a')).toBe(
      2,
    )
    expect(chargesFor(boss(MON, { charges: { a: -3 } }), 'a')).toBe(0)
  })

  it('is 0 for a defeated boss', () => {
    expect(
      chargesFor(
        boss(MON, { damage: 10, defeatedAt: 'x', charges: { a: 2 } }),
        'a',
      ),
    ).toBe(0)
  })
})
