import { useState } from 'react'
import { QUIZ_BANK } from '../../lib/puzzles/bank'
import { createQuizPuzzle } from '../../lib/puzzles/daily'
import {
  MATH_TYPES,
  createMathPuzzleOfType,
  type MathType,
} from '../../lib/puzzles/math'
import type { Puzzle } from '../../lib/puzzles/types'
import { PET_COLORS, useGameStore } from '../../lib/store'
import type { Child, PuzzleLevel } from '../../lib/types'
import { PuzzleView } from './PuzzleScreen'
import { initialState, puzzleReducer, type PuzzleState } from './puzzleState'

/**
 * Dev-only, not wired into the app:
 * `?level=1|2|3&type=<MathType>|quiz&state=open|hint|wrong|solved`.
 * Everything is seeded in memory only; the saved game is never touched.
 */

const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
}

const KID = 'gallery-puzzle'
const SLOT = 0

function kid(level: PuzzleLevel): Child {
  return {
    id: KID,
    name: 'Alma',
    color: PET_COLORS[4]!,
    pet: {
      species: 'dammis',
      name: 'Monster',
      color: PET_COLORS[1]!,
      treatsEaten: 12,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
    },
    badges: [],
    lastBonusOn: null,
    puzzles: { math: true, quiz: true, level, perDay: 3 },
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

function pickLevel(value: string | null): PuzzleLevel {
  return value === '2' ? 2 : value === '3' ? 3 : 1
}

function makePuzzle(level: PuzzleLevel, type: string | null): Puzzle {
  if (type === 'quiz') {
    const q = QUIZ_BANK.find((x) => x.level === level) ?? QUIZ_BANK[0]!
    return createQuizPuzzle(q, 'gallery')
  }
  const types: readonly string[] = MATH_TYPES[level]
  const chosen = (
    type !== null && types.includes(type) ? type : types[0]
  ) as MathType
  return createMathPuzzleOfType(level, chosen, 'gallery')
}

function makeState(puzzle: Puzzle, name: string | null): PuzzleState {
  let s = initialState()
  if (name === 'hint') return puzzleReducer(s, { type: 'hint' })
  const wrong = puzzle.options.find((o) => o.id !== puzzle.answerId)
  if (name === 'wrong' && wrong) {
    s = puzzleReducer(s, {
      type: 'wrong',
      id: wrong.id,
      line: 'puzzle.again.1',
    })
    return { ...s, paused: false }
  }
  if (name === 'solved')
    return puzzleReducer(s, {
      type: 'right',
      id: puzzle.answerId,
      line: 'puzzle.solved.1',
      rewarded: true,
    })
  return s
}

function seed(): { level: PuzzleLevel; puzzle: Puzzle; start: PuzzleState } {
  // First: stop the store from writing anything, then seed.
  useGameStore.persist.setOptions({ storage: noopStorage })
  const params = new URLSearchParams(window.location.search)
  const level = pickLevel(params.get('level'))
  const puzzle = makePuzzle(level, params.get('type'))
  useGameStore.setState({
    children: [kid(level)],
    chores: [],
    completions: [],
    puzzleResults: [],
  })
  return { level, puzzle, start: makeState(puzzle, params.get('state')) }
}

export function PuzzleScreenGallery() {
  const [seeded] = useState(seed)
  return (
    <PuzzleView
      childId={KID}
      slot={SLOT}
      puzzle={seeded.puzzle}
      startState={seeded.start}
    />
  )
}
