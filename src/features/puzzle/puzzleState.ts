import type { LineId } from '../../lib/voice/lines'

/** How long taps are ignored after a wrong answer (a double tap protection). */
export const PAUSE_MS = 700

export interface PuzzleState {
  /** 'open' while the child is choosing, 'solved' after the right answer. */
  phase: 'open' | 'solved'
  /** Options that were tried and were wrong. Never shown as a number. */
  wrongIds: string[]
  hintShown: boolean
  /** True for a short while after a wrong answer. */
  paused: boolean
  /** The try-again line of the latest wrong answer. */
  againLine: LineId | null
  /** The praise line of the right answer. */
  solvedLine: LineId | null
  rightId: string | null
  /**
   * 'rewarded': the treat was given. 'late': right, but the puzzle no longer
   * counts (new day or new settings). 'review': it was solved before opening.
   */
  outcome: 'none' | 'rewarded' | 'late' | 'review'
}

export type PuzzleAction =
  | { type: 'hint' }
  | { type: 'wrong'; id: string; line: LineId }
  | { type: 'unpause' }
  | { type: 'right'; id: string; line: LineId; rewarded: boolean }

export function initialState(): PuzzleState {
  return {
    phase: 'open',
    wrongIds: [],
    hintShown: false,
    paused: false,
    againLine: null,
    solvedLine: null,
    rightId: null,
    outcome: 'none',
  }
}

/** The state of a puzzle that was already solved when the screen opened. */
export function reviewState(answerId: string): PuzzleState {
  return {
    ...initialState(),
    phase: 'solved',
    rightId: answerId,
    outcome: 'review',
  }
}

/** Wrong answers plus the right one. This is what is saved. */
export function triesOf(state: PuzzleState): number {
  return state.wrongIds.length + 1
}

/** Whether a tap on this option is accepted right now. */
export function canChoose(state: PuzzleState, id: string): boolean {
  return state.phase === 'open' && !state.paused && !state.wrongIds.includes(id)
}

export function puzzleReducer(
  state: PuzzleState,
  action: PuzzleAction,
): PuzzleState {
  switch (action.type) {
    case 'hint':
      return state.hintShown ? state : { ...state, hintShown: true }
    case 'wrong':
      if (!canChoose(state, action.id)) return state
      return {
        ...state,
        wrongIds: [...state.wrongIds, action.id],
        hintShown: true,
        paused: true,
        againLine: action.line,
      }
    case 'unpause':
      return state.paused ? { ...state, paused: false } : state
    case 'right':
      if (!canChoose(state, action.id)) return state
      return {
        ...state,
        phase: 'solved',
        paused: false,
        rightId: action.id,
        solvedLine: action.line,
        outcome: action.rewarded ? 'rewarded' : 'late',
      }
  }
}
