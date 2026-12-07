import type { WeeklyBoss } from '../../lib/types'
import {
  bossArtSize,
  bossState,
  chooseLines,
  daysLabel,
  hasChestThisWeek,
  heartFraction,
  heartsLeft,
  heartsText,
  isWideLayout,
  petSizeFor,
  readyLabel,
  weekDays,
} from './bossView'

const mk = (patch: Partial<WeeklyBoss> = {}): WeeklyBoss => ({
  weekStart: '2026-11-23',
  bossId: 'smulfursten',
  maxHp: 30,
  damage: 0,
  hpMode: 'auto',
  familyReward: null,
  rewardGiven: false,
  defeatedAt: null,
  chestChildIds: [],
  charges: {},
  ...patch,
})
const won = (patch: Partial<WeeklyBoss> = {}) =>
  mk({ damage: 30, defeatedAt: '2026-11-25T10:00:00.000Z', ...patch })

describe('hearts', () => {
  it('counts hearts left and clamps', () => {
    expect(heartsLeft(mk({ damage: 12 }))).toBe(18)
    expect(heartsLeft(mk({ damage: 99 }))).toBe(0)
    expect(heartsLeft(mk({ damage: -3 }))).toBe(30)
    expect(heartFraction(mk({ damage: 15 }))).toBe(0.5)
    expect(heartFraction(mk({ maxHp: 0 }))).toBe(0)
  })

  it('writes a spoken value text', () => {
    expect(heartsText(mk({ damage: 18 }))).toBe('12 av 30 hjärtan kvar')
    expect(heartsText(mk({ maxHp: 1 }))).toBe('1 av 1 hjärta kvar')
  })
})

describe('bossState boundaries', () => {
  it('is cheeky above 50 %', () => {
    expect(bossState(mk({ damage: 0 }))).toBe('cheeky')
    expect(bossState(mk({ damage: 14 }))).toBe('cheeky') // 16 of 30
  })
  it('is worried at exactly 50 %', () => {
    expect(bossState(mk({ damage: 15 }))).toBe('worried')
    expect(bossState(mk({ damage: 22 }))).toBe('worried') // 8 of 30
  })
  it('is bubbly at exactly 25 % and less', () => {
    expect(bossState(mk({ maxHp: 20, damage: 15 }))).toBe('bubbly')
    expect(bossState(mk({ damage: 29 }))).toBe('bubbly')
  })
  it('handles odd numbers exactly', () => {
    // 7 hearts: 4 left is more than half, 3 left is 43 %, 1 left is 14 %.
    expect(bossState(mk({ maxHp: 7, damage: 3 }))).toBe('cheeky')
    expect(bossState(mk({ maxHp: 7, damage: 4 }))).toBe('worried')
    // 9 hearts: 3 left is 33 %, 2 left is 22 %.
    expect(bossState(mk({ maxHp: 9, damage: 6 }))).toBe('worried')
    expect(bossState(mk({ maxHp: 9, damage: 7 }))).toBe('bubbly')
  })
  it('is gone when defeated', () => {
    expect(bossState(won())).toBe('gone')
  })
  it('handles maxHp 1 and 999', () => {
    expect(bossState(mk({ maxHp: 1, damage: 0 }))).toBe('cheeky')
    expect(bossState(mk({ maxHp: 999, damage: 499 }))).toBe('cheeky')
    expect(bossState(mk({ maxHp: 999, damage: 500 }))).toBe('worried')
    expect(bossState(mk({ maxHp: 999, damage: 749 }))).toBe('worried')
    expect(bossState(mk({ maxHp: 999, damage: 750 }))).toBe('bubbly')
  })
})

describe('chooseLines priority', () => {
  const base = { previous: null, chestThisWeek: false }
  it('1: defeated with an unopened chest -> won', () => {
    expect(chooseLines({ ...base, boss: won(), chestThisWeek: true })).toEqual({
      main: 'boss.won',
      extra: null,
    })
  })
  it('1: defeated without a chest -> after', () => {
    expect(chooseLines({ ...base, boss: won() }).main).toBe('boss.after')
  })
  it('1 beats the rest even if last week hid', () => {
    expect(
      chooseLines({
        boss: won(),
        previous: mk({ weekStart: '2026-11-16' }),
        chestThisWeek: false,
      }).main,
    ).toBe('boss.after')
  })
  it('2: no boss', () => {
    expect(chooseLines({ ...base, boss: null }).main).toBe('boss.none')
    expect(
      chooseLines({ boss: null, previous: mk(), chestThisWeek: true }).main,
    ).toBe('boss.none')
  })
  it('3: untouched boss after a boss that hid', () => {
    expect(
      chooseLines({
        boss: mk(),
        previous: mk({ damage: 5 }),
        chestThisWeek: false,
      }),
    ).toEqual({ main: 'boss.hid', extra: 'boss.intro.smulfursten' })
  })
  it('4: untouched boss, last week defeated or missing -> intro', () => {
    expect(chooseLines({ ...base, boss: mk() })).toEqual({
      main: 'boss.intro.smulfursten',
      extra: null,
    })
    expect(
      chooseLines({ boss: mk(), previous: won(), chestThisWeek: false }).main,
    ).toBe('boss.intro.smulfursten')
  })
  it('3 only while nothing is hit: after the first hit it is intro', () => {
    expect(
      chooseLines({
        boss: mk({ damage: 2 }),
        previous: mk(),
        chestThisWeek: false,
      }),
    ).toEqual({ main: 'boss.intro.smulfursten', extra: 'boss.recharge' })
  })
  it('charged monster -> charged line, before everything but defeat', () => {
    expect(chooseLines({ ...base, boss: mk(), charges: 3 })).toEqual({
      main: 'boss.charged',
      extra: null,
    })
    expect(
      chooseLines({ ...base, boss: mk({ damage: 20 }), charges: 1 }).main,
    ).toBe('boss.charged')
    expect(chooseLines({ ...base, boss: won(), charges: 2 }).main).toBe(
      'boss.after',
    )
    expect(chooseLines({ ...base, boss: null, charges: 2 }).main).toBe(
      'boss.none',
    )
  })
  it('out of bubbles after hits -> recharge as the extra line', () => {
    for (const damage of [2, 15, 23])
      expect(chooseLines({ ...base, boss: mk({ damage }) }).extra).toBe(
        'boss.recharge',
      )
    expect(chooseLines({ ...base, boss: mk() }).extra).toBeNull()
  })
  it('5: almost at 25 % or less, half at 50 % or less', () => {
    const line = (patch: Partial<WeeklyBoss>) =>
      chooseLines({ ...base, boss: mk(patch) }).main
    expect(line({ damage: 14 })).toBe('boss.intro.smulfursten')
    expect(line({ damage: 15 })).toBe('boss.half')
    expect(line({ damage: 22 })).toBe('boss.half')
    expect(line({ damage: 23 })).toBe('boss.almost')
    expect(line({ maxHp: 20, damage: 15 })).toBe('boss.almost')
    expect(line({ maxHp: 7, damage: 4 })).toBe('boss.half')
    expect(line({ maxHp: 7, damage: 6 })).toBe('boss.almost')
  })
  it('uses the right intro for each boss', () => {
    expect(
      chooseLines({ ...base, boss: mk({ bossId: 'lerklumpen' }) }).main,
    ).toBe('boss.intro.lerklumpen')
  })
})

describe('readyLabel', () => {
  it('says bubbla for one and bubblor for more', () => {
    expect(readyLabel(1)).toBe('Vinden, ditt monster är redo med 1 bubbla')
    expect(readyLabel(4)).toBe('Vinden, ditt monster är redo med 4 bubblor')
  })
})

describe('hasChestThisWeek', () => {
  const b = won({ chestChildIds: ['a'] })
  const old = won({ weekStart: '2026-11-16', chestChildIds: ['b'] })
  it('only counts this boss week and this child', () => {
    expect(hasChestThisWeek([b, old], b, 'a')).toBe(true)
    expect(hasChestThisWeek([b, old], b, 'b')).toBe(false)
    expect(hasChestThisWeek([b, old], null, 'a')).toBe(false)
  })
})

describe('days', () => {
  it('marks passed, today and coming', () => {
    expect(weekDays('2026-11-25').map((d) => d.status)).toEqual([
      'passed',
      'passed',
      'today',
      'coming',
      'coming',
      'coming',
      'coming',
    ])
    expect(weekDays('2026-11-23')[0]!.status).toBe('today')
    expect(
      weekDays('2026-11-29')
        .map((d) => d.status)
        .slice(5),
    ).toEqual(['passed', 'today'])
  })
  it('writes one calm label', () => {
    expect(daysLabel('2026-11-23')).toBe('7 dagar kvar, idag är en av dem')
    expect(daysLabel('2026-11-25')).toBe('5 dagar kvar, idag är en av dem')
    expect(daysLabel('2026-11-29')).toBe('Sista dagen')
  })
})

describe('sizes', () => {
  it('detects the wide layout', () => {
    expect(isWideLayout(1024, 768)).toBe(true)
    expect(isWideLayout(768, 1024)).toBe(false)
    expect(isWideLayout(375, 667)).toBe(false)
    expect(isWideLayout(667, 375)).toBe(false)
  })
  it('sizes the boss from width and height and follows rotation', () => {
    const phone = bossArtSize(375, 667)
    const tabletP = bossArtSize(768, 1024)
    const tabletL = bossArtSize(1024, 768)
    expect(phone).toBeLessThanOrEqual(375 * 0.45 + 1)
    expect(phone).toBeLessThanOrEqual(667 * 0.27 + 1)
    expect(phone).toBeGreaterThanOrEqual(130)
    expect(tabletP).toBeGreaterThan(phone)
    expect(tabletL).toBeLessThanOrEqual(768 * 0.5)
    expect(tabletL).toBeGreaterThan(phone)
  })
  it('gives the boss and pets more room after the win', () => {
    expect(bossArtSize(768, 1024, true)).toBeGreaterThan(bossArtSize(768, 1024))
    expect(bossArtSize(1024, 768, true)).toBeGreaterThan(bossArtSize(1024, 768))
    expect(petSizeFor(2, 768, 1024, true)).toBeGreaterThan(
      petSizeFor(2, 768, 1024),
    )
  })
  it('makes the pets big in the wide layout and small on a phone', () => {
    for (const n of [1, 2]) {
      expect(petSizeFor(n, 1024, 768)).toBeGreaterThanOrEqual(110)
      expect(petSizeFor(n, 1024, 768)).toBeLessThanOrEqual(130)
      expect(petSizeFor(n, 375, 667)).toBeLessThanOrEqual(70)
    }
  })
  it('fits 1 to 5 pets in a row', () => {
    for (const [w, h] of [
      [375, 667],
      [768, 1024],
      [1024, 768],
    ] as const) {
      for (let n = 1; n <= 5; n++) {
        const s = petSizeFor(n, w, h)
        expect(s).toBeGreaterThanOrEqual(52)
        expect(s).toBeLessThanOrEqual(150)
      }
    }
    expect(petSizeFor(5, 375, 667)).toBeLessThan(petSizeFor(2, 375, 667))
    expect(petSizeFor(5, 375, 667) * 5).toBeLessThanOrEqual(375 - 32)
  })
})
