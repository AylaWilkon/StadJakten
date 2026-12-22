import { z } from 'zod'
import type { GameState } from './store'
const s = z.string(),
  b = z.boolean(),
  n = z.int().nonnegative(),
  day = z.iso.date()
const level = z.literal([1, 2, 3])
const list = s.array()
const schedule = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('daily') }),
  z.object({ kind: z.literal('weekly') }),
  z.object({ kind: z.literal('once') }),
  z.object({
    kind: z.literal('weekdays'),
    days: z.int().min(1).max(7).array(),
  }),
])
export const schema = z.object({
  version: z.literal(6),
  children: z
    .object({
      id: s,
      name: s,
      color: s,
      badges: list,
      lastBonusOn: day.nullable(),
      createdAt: s,
      pet: z.object({
        species: z.enum(['dammis', 'bubblis', 'moppis']),
        name: s,
        color: s,
        treatsEaten: n,
        treatsInPocket: n,
        lastFedOn: day.nullable(),
        unlockedItems: list,
        equippedItems: list,
      }),
      puzzles: z.object({ math: b, quiz: b, level, perDay: n.min(1).max(5) }),
    })
    .array()
    .min(1),
  chores: z
    .object({
      id: s,
      icon: s,
      title: s,
      childIds: list,
      size: level,
      schedule,
      requiresApproval: b,
      archived: b,
    })
    .array(),
  completions: z
    .object({
      id: s,
      choreId: s,
      childId: s,
      date: day,
      status: z.enum(['pending', 'approved', 'rejected']),
      treats: n,
      createdAt: s,
    })
    .array(),
  bosses: z
    .object({
      weekStart: day,
      bossId: z.enum([
        'dammrattekungen',
        'smulfursten',
        'strumptrollet',
        'lerklumpen',
      ]),
      maxHp: n,
      damage: n,
      hpMode: z.enum(['auto', 'manual']),
      familyReward: s.nullable(),
      rewardGiven: b,
      defeatedAt: s.nullable(),
      chestChildIds: list,
      charges: z.record(s, n),
    })
    .array(),
  puzzleResults: z
    .object({
      id: s,
      childId: s,
      date: day,
      slot: n,
      key: s,
      kind: z.enum(['math', 'quiz']),
      level,
      tries: n,
      createdAt: s,
    })
    .array(),
  settings: z.object({ soundOn: b, speechOn: b, voiceUri: s.nullable() }),
})
export type Save = z.infer<typeof schema>
export function snapshot(state: GameState) {
  return state.isSetUp() ? schema.parse({ ...state, version: 6 }) : null
}
export function decide(
  local: Save | null,
  remote: Save | null,
  base: string | null,
) {
  const here = JSON.stringify(local),
    there = JSON.stringify(remote)
  if (!remote) return base ? 'conflict' : local ? 'insert' : 'empty'
  if (!local) return 'restore'
  if (here === there) return 'same'
  if (base === here) return 'pull'
  if (base === there) return 'push'
  return 'conflict'
}
