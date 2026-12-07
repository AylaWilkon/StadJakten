import { describe, expect, it } from 'vitest'
import {
  canChoose,
  initialState,
  puzzleReducer,
  reviewState,
  triesOf,
  type PuzzleState,
} from './puzzleState'

const wrong = (s: PuzzleState, id: string) =>
  puzzleReducer(s, { type: 'wrong', id, line: 'puzzle.again.2' })
const right = (s: PuzzleState, id: string, rewarded = true) =>
  puzzleReducer(s, { type: 'right', id, line: 'puzzle.solved.1', rewarded })

describe('puzzleReducer', () => {
  it('starts open, without hint, wrong answers or pause', () => {
    expect(initialState()).toEqual({
      phase: 'open',
      wrongIds: [],
      hintShown: false,
      paused: false,
      againLine: null,
      solvedLine: null,
      rightId: null,
      outcome: 'none',
    })
  })

  describe('hint', () => {
    it('shows the hint without counting as a try', () => {
      const s = puzzleReducer(initialState(), { type: 'hint' })
      expect(s.hintShown).toBe(true)
      expect(s.wrongIds).toEqual([])
      expect(triesOf(s)).toBe(1)
    })

    it('keeps the same state when it is already shown', () => {
      const s = puzzleReducer(initialState(), { type: 'hint' })
      expect(puzzleReducer(s, { type: 'hint' })).toBe(s)
    })
  })

  describe('wrong', () => {
    it('remembers the answer, shows the hint, pauses and keeps the line', () => {
      const s = wrong(initialState(), 'a')
      expect(s.wrongIds).toEqual(['a'])
      expect(s.hintShown).toBe(true)
      expect(s.paused).toBe(true)
      expect(s.againLine).toBe('puzzle.again.2')
      expect(s.phase).toBe('open')
      expect(triesOf(s)).toBe(2)
    })

    it('ignores every tap during the pause', () => {
      const s = wrong(initialState(), 'a')
      expect(wrong(s, 'b')).toBe(s)
      expect(right(s, 'c')).toBe(s)
    })

    it('ignores the same wrong answer again', () => {
      const s = puzzleReducer(wrong(initialState(), 'a'), { type: 'unpause' })
      expect(wrong(s, 'a')).toBe(s)
    })

    it('counts a second wrong answer once the pause is over', () => {
      let s = wrong(initialState(), 'a')
      s = puzzleReducer(s, { type: 'unpause' })
      s = wrong(s, 'b')
      expect(s.wrongIds).toEqual(['a', 'b'])
      expect(triesOf(s)).toBe(3)
    })

    it('has no limit on tries: only the right one is left after two', () => {
      let s = initialState()
      for (const id of ['a', 'b']) {
        s = wrong(s, id)
        s = puzzleReducer(s, { type: 'unpause' })
      }
      expect(canChoose(s, 'a')).toBe(false)
      expect(canChoose(s, 'b')).toBe(false)
      expect(canChoose(s, 'c')).toBe(true)
    })
  })

  describe('unpause', () => {
    it('ends the pause', () => {
      const s = puzzleReducer(wrong(initialState(), 'a'), { type: 'unpause' })
      expect(s.paused).toBe(false)
    })

    it('does nothing when there is no pause', () => {
      const s = initialState()
      expect(puzzleReducer(s, { type: 'unpause' })).toBe(s)
    })
  })

  describe('right', () => {
    it('solves at once with the first answer', () => {
      const s = right(initialState(), 'c')
      expect(s.phase).toBe('solved')
      expect(s.rightId).toBe('c')
      expect(s.outcome).toBe('rewarded')
      expect(s.solvedLine).toBe('puzzle.solved.1')
      expect(triesOf(s)).toBe(1)
    })

    it('is a late solve when it no longer counts', () => {
      expect(right(initialState(), 'c', false).outcome).toBe('late')
    })

    it('counts the wrong answers before it as tries', () => {
      let s = wrong(initialState(), 'a')
      s = puzzleReducer(s, { type: 'unpause' })
      s = wrong(s, 'b')
      s = puzzleReducer(s, { type: 'unpause' })
      const done = right(s, 'c')
      expect(done.phase).toBe('solved')
      expect(done.wrongIds).toEqual(['a', 'b'])
      expect(triesOf(done)).toBe(3)
    })

    it('can only be solved once', () => {
      const s = right(initialState(), 'c')
      expect(right(s, 'c')).toBe(s)
      expect(wrong(s, 'a')).toBe(s)
      expect(canChoose(s, 'a')).toBe(false)
    })

    it('does not stay paused', () => {
      const s = puzzleReducer(wrong(initialState(), 'a'), { type: 'unpause' })
      expect(right(s, 'c').paused).toBe(false)
    })
  })

  describe('reviewState', () => {
    it('is solved with the right answer marked and nothing to choose', () => {
      const s = reviewState('c')
      expect(s.phase).toBe('solved')
      expect(s.rightId).toBe('c')
      expect(s.outcome).toBe('review')
      expect(canChoose(s, 'a')).toBe(false)
      expect(right(s, 'c')).toBe(s)
    })
  })
})
