import { createJSONStorage } from 'zustand/middleware'
import { normalizePuzzles } from '../puzzles/daily'

/**
 * The only place that knows about localStorage. A later milestone may swap
 * this for a synced storage.
 */
export const STORAGE_KEY = 'stadjakten'
export const STORAGE_VERSION = 6

export const gameStorage = createJSONStorage(() => localStorage)

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

/**
 * Make sure every child has puzzle settings and the state has a list of
 * puzzle results. Valid data is kept as it is.
 */
export function withPuzzleFields(
  state: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...state }
  if (Array.isArray(state.children)) {
    next.children = state.children.map((c: unknown) =>
      isRecord(c) ? { ...c, puzzles: normalizePuzzles(c.puzzles) } : c,
    )
  }
  if (!Array.isArray(state.puzzleResults)) next.puzzleResults = []
  if (Array.isArray(state.bosses)) {
    next.bosses = state.bosses.map((b: unknown) =>
      isRecord(b) ? { ...b, charges: sanitizeCharges(b.charges) } : b,
    )
  }
  return next
}

/** Keep only non-negative whole numbers; anything else is dropped. */
function sanitizeCharges(x: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!isRecord(x)) return out
  for (const [id, n] of Object.entries(x)) {
    if (typeof n === 'number' && Number.isInteger(n) && n >= 0) out[id] = n
  }
  return out
}

/**
 * Migrate persisted state from an older version to the current one.
 * v1 -> v2: children get `lastBonusOn: null`.
 * v2 -> v3: `bosses: []`.
 * v3 -> v4: settings get `voiceUri: null`.
 * v4 -> v5: children get `puzzles`, and `puzzleResults: []`.
 * v5 -> v6: bosses get `charges: {}`.
 */
export function migrate(persisted: unknown, version: number): unknown {
  if (version >= 6) return persisted
  if (typeof persisted !== 'object' || persisted === null) return persisted
  let state = { ...(persisted as Record<string, unknown>) }
  if (version < 2 && Array.isArray(state.children)) {
    state = {
      ...state,
      children: state.children.map((c: unknown) =>
        isRecord(c) ? { ...c, lastBonusOn: null } : c,
      ),
    }
  }
  if (version < 3) {
    state = {
      ...state,
      bosses: Array.isArray(state.bosses) ? state.bosses : [],
    }
  }
  if (isRecord(state.settings) && !('voiceUri' in state.settings)) {
    state = { ...state, settings: { ...state.settings, voiceUri: null } }
  }
  return withPuzzleFields(state)
}
