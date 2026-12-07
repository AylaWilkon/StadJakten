import type { BossId, Chore, Completion, ISODate, WeeklyBoss } from '../types'
import { isoWeekday, parseISODate, toISODate, weekStart } from './dates'

export const BOSS_ORDER: readonly BossId[] = [
  'dammrattekungen',
  'smulfursten',
  'strumptrollet',
  'lerklumpen',
]

export const BOSS_NAMES: Record<BossId, string> = {
  dammrattekungen: 'Dammråttekungen',
  smulfursten: 'Smulfursten',
  strumptrollet: 'Strumptrollet',
  lerklumpen: 'Lerklumpen',
}

/** Share of the still-earnable treats that the boss has as hearts. */
export const BOSS_HP_SHARE = 0.7
/** Treats in each child's chest. */
export const CHEST_TREATS = 3

function addDays(date: ISODate, n: number): ISODate {
  const d = parseISODate(date)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

/** Including today: Monday 7, Sunday 1. */
export function daysLeftInWeek(today: ISODate): number {
  return 8 - isoWeekday(today)
}

/** Days from `from` through the same week's Sunday (inclusive). */
function remainingDays(from: ISODate): ISODate[] {
  const days: ISODate[] = []
  for (let i = 0; i < daysLeftInWeek(from); i++) days.push(addDays(from, i))
  return days
}

/**
 * Treats still earnable from `from` through that week's Sunday, bonuses
 * excluded. Mirrors the rules of getTodaysChores.
 */
export function possibleTreats(
  chores: Chore[],
  completions: Completion[],
  childIds: string[],
  from: ISODate,
): number {
  const days = remainingDays(from)
  const ws = weekStart(from)
  let total = 0
  for (const chore of chores) {
    if (chore.archived) continue
    for (const childId of chore.childIds) {
      if (!childIds.includes(childId)) continue
      const mine = completions.filter(
        (c) =>
          c.childId === childId &&
          c.choreId === chore.id &&
          c.status !== 'rejected',
      )
      const s = chore.schedule
      if (s.kind === 'daily' || s.kind === 'weekdays') {
        for (const day of days) {
          if (s.kind === 'weekdays' && !s.days.includes(isoWeekday(day)))
            continue
          if (mine.some((c) => c.date === day)) continue
          total += chore.size
        }
      } else if (s.kind === 'weekly') {
        if (!mine.some((c) => weekStart(c.date) === ws)) total += chore.size
      } else if (mine.length === 0) {
        total += chore.size
      }
    }
  }
  return total
}

export function suggestedHp(possible: number): number {
  if (!(possible > 0)) return 0
  // Integer arithmetic: 10 * 0.7 would give 7.000000000000001 -> 8.
  const share = Math.round(BOSS_HP_SHARE * 10)
  return Math.max(1, Math.floor((Math.floor(possible) * share + 9) / 10))
}

export function getCurrentBoss(
  bosses: WeeklyBoss[],
  today: ISODate,
): WeeklyBoss | null {
  const ws = weekStart(today)
  return bosses.find((b) => b.weekStart === ws) ?? null
}

export function getPreviousBoss(
  bosses: WeeklyBoss[],
  today: ISODate,
): WeeklyBoss | null {
  const prev = addDays(weekStart(today), -7)
  return bosses.find((b) => b.weekStart === prev) ?? null
}

export function getUnopenedChests(
  bosses: WeeklyBoss[],
  childId: string,
): WeeklyBoss[] {
  return bosses
    .filter((b) => b.chestChildIds.includes(childId))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
}

export function getPendingRewards(bosses: WeeklyBoss[]): WeeklyBoss[] {
  return bosses
    .filter((b) => b.defeatedAt !== null && b.familyReward && !b.rewardGiven)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
}

export function ensureBoss(
  bosses: WeeklyBoss[],
  chores: Chore[],
  completions: Completion[],
  childIds: string[],
  today: ISODate,
): WeeklyBoss[] {
  const ws = weekStart(today)
  const hp = suggestedHp(possibleTreats(chores, completions, childIds, today))
  const existing = bosses.find((b) => b.weekStart === ws)
  if (!existing) {
    if (hp <= 0) return bosses
    const earlier = bosses
      .filter((b) => b.weekStart < ws)
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    const last = earlier[earlier.length - 1]
    const bossId = last
      ? BOSS_ORDER[(BOSS_ORDER.indexOf(last.bossId) + 1) % BOSS_ORDER.length]
      : BOSS_ORDER[0]
    return [
      ...bosses,
      {
        weekStart: ws,
        bossId,
        maxHp: hp,
        damage: 0,
        hpMode: 'auto',
        familyReward: null,
        rewardGiven: false,
        defeatedAt: null,
        chestChildIds: [],
        charges: {},
      },
    ]
  }
  if (
    existing.hpMode === 'auto' &&
    existing.damage === 0 &&
    totalCharges(existing) === 0 &&
    existing.defeatedAt === null &&
    hp > 0 &&
    hp !== existing.maxHp
  ) {
    return bosses.map((b) => (b === existing ? { ...b, maxHp: hp } : b))
  }
  return bosses
}

function totalCharges(boss: WeeklyBoss): number {
  return Object.values(boss.charges).reduce((a, n) => a + n, 0)
}

/** Bubbles shown for a child: never more than the hearts left. */
export function chargesFor(boss: WeeklyBoss | null, childId: string): number {
  if (!boss || boss.defeatedAt !== null) return 0
  const n = boss.charges[childId]
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.max(0, Math.min(Math.floor(n), boss.maxHp - boss.damage))
}

/** Treats a child has earned become bubbles waiting in their monster. */
export function chargeBoss(
  bosses: WeeklyBoss[],
  amount: number,
  childId: string,
  today: ISODate,
): { bosses: WeeklyBoss[]; charged: number } {
  const boss = getCurrentBoss(bosses, today)
  if (
    !boss ||
    boss.defeatedAt !== null ||
    !Number.isFinite(amount) ||
    amount <= 0
  )
    return { bosses, charged: 0 }
  const updated: WeeklyBoss = {
    ...boss,
    charges: {
      ...boss.charges,
      [childId]: (boss.charges[childId] ?? 0) + amount,
    },
  }
  return {
    bosses: bosses.map((b) => (b === boss ? updated : b)),
    charged: amount,
  }
}

/** One bubble from a child's monster takes one heart off the boss. */
export function attackBoss(
  bosses: WeeklyBoss[],
  childId: string,
  childIds: string[],
  today: ISODate,
  nowIso: string,
): { bosses: WeeklyBoss[]; hit: boolean; defeated: boolean } {
  const boss = getCurrentBoss(bosses, today)
  if (!boss || boss.defeatedAt !== null || !(boss.charges[childId] > 0))
    return { bosses, hit: false, defeated: false }
  const damage = boss.damage + 1
  const defeated = damage >= boss.maxHp
  const updated: WeeklyBoss = defeated
    ? {
        ...boss,
        damage,
        defeatedAt: nowIso,
        chestChildIds: [...childIds],
        charges: {},
      }
    : {
        ...boss,
        damage,
        charges: { ...boss.charges, [childId]: boss.charges[childId] - 1 },
      }
  return {
    bosses: bosses.map((b) => (b === boss ? updated : b)),
    hit: true,
    defeated,
  }
}
