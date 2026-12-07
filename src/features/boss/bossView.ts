import { daysLeftInWeek, getUnopenedChests } from '../../lib/game/boss'
import { isoWeekday } from '../../lib/game/dates'
import type { ISODate, WeeklyBoss } from '../../lib/types'
import type { LineId } from '../../lib/voice/lines'
import type { BossState } from './art'

/** Pure logic for the attic screen. No React in here. */

export function isDefeated(boss: WeeklyBoss): boolean {
  return boss.defeatedAt !== null
}

/** Hearts still on the boss, never below 0 or above maxHp. */
export function heartsLeft(boss: WeeklyBoss): number {
  const max = Math.max(0, boss.maxHp)
  const left = max - Math.max(0, boss.damage)
  return Math.min(max, Math.max(0, left))
}

/** 0..1 for the bar. */
export function heartFraction(boss: WeeklyBoss): number {
  if (!(boss.maxHp > 0)) return 0
  return heartsLeft(boss) / boss.maxHp
}

/**
 * Which face the boss makes. Exact integer comparisons, so 15 of 30 hearts is
 * exactly 50 % (worried) and 5 of 20 is exactly 25 % (bubbly).
 */
export function bossState(boss: WeeklyBoss): BossState {
  if (isDefeated(boss)) return 'gone'
  const left = heartsLeft(boss)
  if (left * 4 <= boss.maxHp) return 'bubbly'
  if (left * 2 <= boss.maxHp) return 'worried'
  return 'cheeky'
}

export function heartsText(boss: WeeklyBoss): string {
  const noun = boss.maxHp === 1 ? 'hjärta' : 'hjärtan'
  return `${heartsLeft(boss)} av ${boss.maxHp} ${noun} kvar`
}

export function hasChestThisWeek(
  bosses: WeeklyBoss[],
  boss: WeeklyBoss | null,
  childId: string,
): boolean {
  if (!boss) return false
  return getUnopenedChests(bosses, childId).some(
    (b) => b.weekStart === boss.weekStart,
  )
}

export interface BossLines {
  /** Shown on the note and read by the button in the top bar. */
  main: LineId
  /** A second line with its own button (only when last week's boss hid). */
  extra: LineId | null
}

/** Text alternative for the attic buttons when a monster is ready. */
export function readyLabel(n: number): string {
  return `Vinden, ditt monster är redo med ${n} ${n === 1 ? 'bubbla' : 'bubblor'}`
}

export function chooseLines(input: {
  boss: WeeklyBoss | null
  previous: WeeklyBoss | null
  chestThisWeek: boolean
  /** Bubbles waiting in this child's monster (already capped by hearts left). */
  charges?: number
}): BossLines {
  const { boss, previous, chestThisWeek, charges = 0 } = input
  if (!boss) return { main: 'boss.none', extra: null }
  if (isDefeated(boss)) {
    return { main: chestThisWeek ? 'boss.won' : 'boss.after', extra: null }
  }
  if (charges > 0) return { main: 'boss.charged', extra: null }
  const intro = `boss.intro.${boss.bossId}` as LineId
  if (boss.damage <= 0) {
    if (previous && !isDefeated(previous)) {
      return { main: 'boss.hid', extra: intro }
    }
    return { main: intro, extra: null }
  }
  const left = heartsLeft(boss)
  const extra: LineId = 'boss.recharge'
  if (left * 4 <= boss.maxHp) return { main: 'boss.almost', extra }
  if (left * 2 <= boss.maxHp) return { main: 'boss.half', extra }
  return { main: intro, extra }
}

export type DayStatus = 'passed' | 'today' | 'coming'

const DAY_LETTERS = ['M', 'T', 'O', 'T', 'F', 'L', 'S'] as const

export function weekDays(
  today: ISODate,
): { letter: string; status: DayStatus }[] {
  const wd = isoWeekday(today)
  return DAY_LETTERS.map((letter, i) => ({
    letter,
    status: i + 1 < wd ? 'passed' : i + 1 === wd ? 'today' : 'coming',
  }))
}

/** One text alternative for the whole row of moons. Calm, no countdown. */
export function daysLabel(today: ISODate): string {
  const left = daysLeftInWeek(today)
  if (left <= 1) return 'Sista dagen'
  return `${left} dagar kvar, idag är en av dem`
}

/* ------------------------------------------------------------------ */
/* Sizes                                                               */
/* ------------------------------------------------------------------ */

/** Matches the CSS media query: (min-width: 700px) and (min-aspect-ratio: 23/20). */
export function isWideLayout(width: number, height: number): boolean {
  return width >= 700 && width * 20 >= height * 23
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v))

/** Boss size from both viewport width and height. */
export function bossArtSize(
  width: number,
  height: number,
  defeated = false,
): number {
  const raw = isWideLayout(width, height)
    ? Math.min(height * (defeated ? 0.52 : 0.46), width * 0.4, 420)
    : defeated
      ? Math.min(width * 0.55, height * 0.33, 380)
      : Math.min(width * 0.45, height * 0.27, 340)
  return Math.round(clamp(raw, 130, 420))
}

/** Pet size so that 1..5 pets sit side by side in their column. */
export function petSizeFor(
  count: number,
  width: number,
  height: number,
  defeated = false,
): number {
  const n = Math.max(1, count)
  const wide = isWideLayout(width, height)
  const avail = wide
    ? Math.min(width, 960) * 0.4 - 24
    : Math.min(width, 960) - 32
  const byWidth = Math.floor(avail / n) - 6
  const byHeight = height * (wide ? 0.16 : 0.1) * (defeated ? 1.25 : 1)
  return Math.round(clamp(Math.min(byWidth, byHeight, 150), 52, 150))
}
