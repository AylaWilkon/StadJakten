import { useState } from 'react'
import { PET_COLORS, useGameStore } from '../../lib/store'
import { today as todayISO } from '../../lib/clock'
import { toISODate, weekStart } from '../../lib/game/dates'
import { DEFAULT_PUZZLES } from '../../lib/puzzles/daily'
import type { BossId, Child, ISODate, WeeklyBoss } from '../../lib/types'
import { BossScreen } from './BossScreen'

/**
 * Dev-only: `?state=intro|half|almost|won|none|reward`. Not wired into the app.
 * Everything is seeded in memory only; the saved game is never touched.
 */

const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
}

const SPECIES = ['dammis', 'bubblis', 'moppis'] as const

function kid(i: number, name: string, treats: number): Child {
  return {
    id: `gallery-${i}`,
    name,
    color: PET_COLORS[i]!,
    pet: {
      species: SPECIES[i % SPECIES.length]!,
      name: `Monster ${i + 1}`,
      color: PET_COLORS[i + 2]!,
      treatsEaten: treats,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
    },
    badges: [],
    lastBonusOn: null,
    puzzles: DEFAULT_PUZZLES,
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

function addDays(date: ISODate, n: number): ISODate {
  const d = new Date(`${date}T12:00:00`)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

function seed(state: string): string {
  // First: stop the store from writing anything, then seed.
  useGameStore.persist.setOptions({ storage: noopStorage })
  const ws = weekStart(todayISO())
  const boss = (patch: Partial<WeeklyBoss>): WeeklyBoss => ({
    weekStart: ws,
    bossId: 'dammrattekungen' as BossId,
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
  const children = [kid(0, 'Alma', 12), kid(1, 'Bo', 40)]
  let bosses: WeeklyBoss[] = []
  if (state === 'intro') bosses = [boss({})]
  else if (state === 'half') bosses = [boss({ damage: 15 })]
  else if (state === 'almost') bosses = [boss({ damage: 24 })]
  else if (state === 'won')
    bosses = [
      boss({
        damage: 30,
        defeatedAt: new Date().toISOString(),
        chestChildIds: children.map((c) => c.id),
        familyReward: 'Glass på lördag',
      }),
    ]
  else if (state === 'reward')
    bosses = [
      boss({ damage: 6, familyReward: 'Glass på lördag' }),
      boss({
        weekStart: addDays(ws, -7),
        bossId: 'lerklumpen',
        damage: 20,
        maxHp: 20,
        defeatedAt: '2026-01-01T00:00:00.000Z',
        familyReward: 'Bio med popcorn',
      }),
    ]
  useGameStore.setState({ children, bosses, chores: [], completions: [] })
  return children[0]!.id
}

export function BossScreenGallery() {
  const [childId] = useState(() =>
    seed(new URLSearchParams(window.location.search).get('state') ?? 'intro'),
  )
  return <BossScreen childId={childId} />
}
