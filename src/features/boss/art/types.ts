import type { BossId } from '../../../lib/types'

export type BossState = 'cheeky' | 'worried' | 'bubbly' | 'gone'

export interface BossArtProps {
  state: BossState
  size?: number
  /** Plays a ~0.5s funny wobble with popping soap bubbles. */
  hit?: boolean
  className?: string
}

export type { BossId }

export const BOSS_IDS = [
  'dammrattekungen',
  'smulfursten',
  'strumptrollet',
  'lerklumpen',
] as const satisfies readonly BossId[]

// Local copy of the Swedish names so the art does not import runtime code from lib.
export const BOSS_NAMES: Record<BossId, string> = {
  dammrattekungen: 'Dammråttekungen',
  smulfursten: 'Smulfursten',
  strumptrollet: 'Strumptrollet',
  lerklumpen: 'Lerklumpen',
}

export const STATE_LABELS: Record<BossState, string> = {
  cheeky: 'retsam',
  worried: 'förvånad',
  bubbly: 'full av bubblor',
  gone: 'ren och glad',
}

export const BOSS_STATES = ['cheeky', 'worried', 'bubbly', 'gone'] as const

export function bossLabel(id: BossId, state: BossState): string {
  return `${BOSS_NAMES[id]}, ${STATE_LABELS[state]}`
}
