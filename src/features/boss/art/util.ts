import type { BossState } from './types'

export const INK = '#2d2440'

/** Linear mix of two hex colors, t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => {
    const n = parseInt(h.replace('#', ''), 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const [ar, ag, ab] = p(a)
  const [br, bg, bb] = p(b)
  const c = (x: number, y: number) =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, '0')
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`
}

/** How clean the body looks: 0 = full mess, 1 = squeaky clean. */
export const CLEAN: Record<BossState, number> = {
  cheeky: 0,
  worried: 0.15,
  bubbly: 0.5,
  gone: 1,
}

const MESS_SHARE: Record<BossState, number> = {
  cheeky: 1,
  worried: 0.6,
  bubbly: 0.3,
  gone: 0,
}

/** How many of `total` mess items to show for a state. */
export function messCount(total: number, state: BossState): number {
  return Math.ceil(total * MESS_SHARE[state] - 1e-9)
}

export function r1(n: number): number {
  return Math.round(n * 10) / 10
}

/** Strips characters that are invalid inside url(#...) from a useId() value. */
export function cleanId(raw: string): string {
  return 'b' + raw.replace(/[^a-zA-Z0-9_-]/g, '')
}

export type Spot = readonly [number, number, number]
