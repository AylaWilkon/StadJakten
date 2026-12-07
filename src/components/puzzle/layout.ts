/* How the visuals lay themselves out. Pure, so it can be tested. */

/** Smallest picture and the fixed bits of a ring, in px (see puzzle.css). */
export const MIN_PIC = 28
export const RING_FIXED = 44
export const RING_GAP = 6
export const OP_WIDTH = 40
export const ROW_GAP = 10

/** True when the groups do not fit side by side, even with small pictures. */
export function groupsNeedStack(
  counts: readonly number[],
  op: boolean,
  width: number,
): boolean {
  if (width <= 0 || counts.length < 2) return false
  let need = 0
  for (const n of counts) {
    const cols = Math.min(5, Math.max(1, n))
    need += cols * MIN_PIC + (cols - 1) * RING_GAP + RING_FIXED
  }
  need +=
    (counts.length - 1) * ROW_GAP + (op ? (counts.length - 1) * OP_WIDTH : 0)
  return width < need
}

const TILE_MIN = 40
const TILE_GAP = 8
const TILE_EDGE = 9

/**
 * How many tiles go on a row. The whole pattern, with its empty slot, stays on
 * one row as long as the tiles can be TILE_MIN wide. Otherwise it wraps into
 * even rows (never one lonely tile on the last row).
 */
export function patternPerRow(tiles: number, width: number): number {
  if (width <= 0 || tiles <= 1) return Math.max(1, tiles)
  const fits = (per: number) =>
    (width - TILE_EDGE - (per - 1) * TILE_GAP) / per >= TILE_MIN
  if (fits(tiles)) return tiles
  let most = 1
  while (most < tiles && fits(most + 1)) most++
  const rows = Math.ceil(tiles / most)
  let per = Math.ceil(tiles / rows)
  // Never leave a single tile (the empty slot) alone on the last row.
  while (per > 1 && tiles % per === 1) per--
  return per
}
