import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetClock, setClock, today } from '../../lib/clock'
import { getDailyPuzzles } from '../../lib/puzzles/daily'
import { MATH_TYPES, createMathPuzzleOfType } from '../../lib/puzzles/math'
import type { Puzzle, PuzzleVisual } from '../../lib/puzzles/types'
import { playSound } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import type { Child, PuzzleLevel, PuzzleSettings } from '../../lib/types'
import { lineText, say, sayText, stopVoice } from '../../lib/voice'
import type { LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { PuzzleScreen, PuzzleView } from './PuzzleScreen'
import { PuzzleVisualView } from './PuzzleVisualView'
import { visualLabel } from './visualLabel'

vi.mock('../../lib/sound', () => ({
  playSound: vi.fn(),
  playPetSound: vi.fn(),
  unlockAudio: vi.fn(),
}))
vi.mock('../../lib/voice', async () => {
  const actual =
    await vi.importActual<typeof import('../../lib/voice')>('../../lib/voice')
  return {
    ...actual,
    say: vi.fn(),
    sayOneOf: vi.fn(),
    sayText: vi.fn(),
    unlockVoice: vi.fn(),
    stopVoice: vi.fn(),
  }
})

const EMOJI = /\p{Extended_Pictographic}/u
const AGAIN: LineId[] = ['puzzle.again.1', 'puzzle.again.2', 'puzzle.again.3']
const SOLVED: LineId[] = [
  'puzzle.solved.1',
  'puzzle.solved.2',
  'puzzle.solved.3',
]
const LATE = lineText('puzzle.late')
const NUMBER_WORDS =
  /\b(noll|en|ett|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv|tjugo|hundra|hälften|dubbelt)\b/i

let clockDate = new Date(2026, 2, 10, 10, 0)

function settings(level: PuzzleLevel, over: Partial<PuzzleSettings> = {}) {
  return { math: true, quiz: true, level, perDay: 3, ...over }
}

function makeChild(id: string, puzzles: PuzzleSettings): Child {
  return {
    id,
    name: 'Alma',
    color: '#4dabf7',
    pet: {
      species: 'dammis',
      name: 'Blubb',
      color: '#ff6b6b',
      treatsEaten: 12,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
    },
    badges: [],
    lastBonusOn: null,
    puzzles,
    createdAt: '2025-01-01T00:00:00.000Z',
  }
}

function seed(child: Child) {
  useGameStore.setState({
    children: [child],
    chores: [],
    completions: [],
    puzzleResults: [],
    bosses: [],
    settings: { pin: '1234', soundOn: true, speechOn: true, voiceUri: null },
  })
}

interface Found {
  child: Child
  slot: number
  puzzle: Puzzle
}

/** Looks for a child whose day has a puzzle of the wanted kind. */
function find(
  level: PuzzleLevel,
  want: (p: Puzzle) => boolean,
  over: Partial<PuzzleSettings> = {},
): Found {
  for (let i = 0; i < 400; i++) {
    const child = makeChild(`kid${i}`, settings(level, { perDay: 5, ...over }))
    const all = getDailyPuzzles({
      child,
      chores: [],
      completions: [],
      results: [],
      today: today(),
    })
    const hit = all.find((d) => want(d.puzzle))
    if (hit) return { child, slot: hit.slot, puzzle: hit.puzzle }
  }
  throw new Error('no such puzzle found')
}

function open(found: Found, strict = false) {
  seed(found.child)
  const ui = <PuzzleScreen childId={found.child.id} slot={found.slot} />
  return render(strict ? <StrictMode>{ui}</StrictMode> : ui)
}

const mains = (c: HTMLElement) =>
  Array.from(c.querySelectorAll<HTMLButtonElement>('.puz-answer-main'))

function cardOf(c: HTMLElement, puzzle: Puzzle, id: string) {
  return mains(c)[puzzle.options.findIndex((o) => o.id === id)]!
}

const wrongOptions = (p: Puzzle) => p.options.filter((o) => o.id !== p.answerId)

const listen = (text: string) =>
  screen.getByRole('button', { name: `Läs upp: ${text}` })

function againShown(c: HTMLElement): { id: LineId; text: string } {
  const text = c.querySelector('.pscreen-again-text')!.textContent!
  const id = AGAIN.find((x) => lineText(x) === text)!
  expect(id).toBeDefined()
  return { id, text }
}

function solvedShown(c: HTMLElement): { id: LineId; text: string } {
  const text = c.querySelector(
    '.pscreen-solved-line .pscreen-line-text',
  )!.textContent!
  const id = SOLVED.find((x) => lineText(x) === text)!
  expect(id).toBeDefined()
  return { id, text }
}

const get = () => useGameStore.getState()

beforeEach(() => {
  vi.mocked(say).mockClear()
  vi.mocked(sayText).mockClear()
  vi.mocked(stopVoice).mockClear()
  vi.mocked(playSound).mockClear()
  clockDate = new Date(2026, 2, 10, 10, 0)
  setClock(() => clockDate)
  useNav.setState({ screen: { name: 'puzzle', childId: 'x', slot: 0 } })
})

afterEach(() => {
  vi.useRealTimers()
  resetClock()
})

describe('the screen', () => {
  it('shows the question, three answers and a listen button for each', () => {
    const f = find(1, (p) => p.visual !== null && p.kind === 'math')
    const { container } = open(f)
    expect(
      screen.getByRole('heading', { name: f.puzzle.prompt }),
    ).toBeInTheDocument()
    expect(mains(container)).toHaveLength(3)
    for (const o of f.puzzle.options) expect(listen(o.text)).toBeInTheDocument()
    expect(listen(f.puzzle.spoken)).toBeInTheDocument()
    expect(listen(lineText('puzzle.prompt'))).toBeInTheDocument()
    expect(container.querySelector('[role="img"]')).not.toBeNull()
    for (const b of container.querySelectorAll('.speak-button'))
      expect(b.tagName).toBe('BUTTON')
  })

  it('makes math expressions extra large', () => {
    const f = find(2, (p) => !/\p{L}/u.test(p.prompt))
    const { container } = open(f)
    expect(container.querySelector('.pscreen-math')).not.toBeNull()
    const g = find(1, (p) => /\p{L}/u.test(p.prompt))
    cleanup()
    const second = open(g)
    expect(second.container.querySelector('.pscreen-math')).toBeNull()
  })

  it('has no emoji in any state', () => {
    const f = find(1, (p) => p.hintVisual !== null)
    const { container } = open(f)
    expect(container.textContent).not.toMatch(EMOJI)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    expect(container.textContent).not.toMatch(EMOJI)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(container.textContent).not.toMatch(EMOJI)
    expect(container.innerHTML).not.toMatch(EMOJI)
  })

  it('goes back to the clothes line from the top bar', () => {
    const f = find(1, () => true)
    open(f)
    fireEvent.click(
      screen.getByRole('button', { name: 'Tillbaka till tvättlinan' }),
    )
    expect(useNav.getState().screen).toEqual({
      name: 'chores',
      childId: f.child.id,
    })
    expect(stopVoice).toHaveBeenCalled()
  })
})

describe('speech', () => {
  it('never speaks by itself, in any flow', () => {
    const f = find(1, (p) => p.hintVisual !== null)
    const { container } = open(f, true)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    fireEvent.click(cardOf(container, f.puzzle, wrongOptions(f.puzzle)[0]!.id))
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(say).not.toHaveBeenCalled()
    expect(sayText).not.toHaveBeenCalled()
  })

  it('reads exactly the right text on every listen button', () => {
    vi.useFakeTimers()
    const f = find(2, (p) => p.kind === 'math' && p.hintVisual !== null)
    const { container } = open(f)
    const p = f.puzzle

    fireEvent.click(listen(lineText('puzzle.prompt')))
    expect(say).toHaveBeenLastCalledWith('puzzle.prompt')
    fireEvent.click(listen(p.spoken))
    expect(sayText).toHaveBeenLastCalledWith(p.spoken)
    for (const o of p.options) {
      fireEvent.click(listen(o.text))
      expect(sayText).toHaveBeenLastCalledWith(o.text)
    }

    fireEvent.click(cardOf(container, p, wrongOptions(p)[0]!.id))
    const again = againShown(container)
    fireEvent.click(listen(again.text))
    expect(say).toHaveBeenLastCalledWith(again.id)
    fireEvent.click(listen(p.hint))
    expect(sayText).toHaveBeenLastCalledWith(p.hint)

    act(() => vi.advanceTimersByTime(700))
    fireEvent.click(cardOf(container, p, p.answerId))
    const solved = solvedShown(container)
    fireEvent.click(listen(solved.text))
    expect(say).toHaveBeenLastCalledWith(solved.id)
    fireEvent.click(listen(p.fact))
    expect(sayText).toHaveBeenLastCalledWith(p.fact)
    fireEvent.click(listen(lineText('puzzle.reward')))
    expect(say).toHaveBeenLastCalledWith('puzzle.reward')
  })

  it('stops the voice when an answer is chosen and when the screen is left', () => {
    const f = find(1, () => true)
    const { container, unmount } = open(f)
    vi.mocked(stopVoice).mockClear()
    fireEvent.click(cardOf(container, f.puzzle, wrongOptions(f.puzzle)[0]!.id))
    expect(stopVoice).toHaveBeenCalledTimes(1)
    vi.mocked(stopVoice).mockClear()
    unmount()
    expect(stopVoice).toHaveBeenCalled()
  })

  it('reads picture answers by their word', () => {
    const f = find(1, (p) => p.options.some((o) => o.picture !== undefined))
    open(f)
    for (const o of f.puzzle.options) {
      fireEvent.click(listen(o.text))
      expect(sayText).toHaveBeenLastCalledWith(o.text)
    }
  })
})

describe('answering', () => {
  it('a right answer at once: one try, one treat, no boss damage', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    get().ensureWeeklyBoss()
    const before = JSON.stringify(get().bosses)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(get().puzzleResults).toHaveLength(1)
    expect(get().puzzleResults[0]).toMatchObject({
      childId: f.child.id,
      slot: f.slot,
      key: f.puzzle.key,
      tries: 1,
    })
    expect(get().children[0]!.pet.treatsInPocket).toBe(1)
    expect(JSON.stringify(get().bosses)).toBe(before)
    expect(playSound).toHaveBeenCalledWith('solved')
    expect(playSound).not.toHaveBeenCalledWith('again')
  })

  it('one wrong answer: shows the try-again text and the hint, then two tries', () => {
    const f = find(1, (p) => p.hintVisual !== null)
    const { container } = open(f)
    const wrong = wrongOptions(f.puzzle)[0]!
    fireEvent.click(cardOf(container, f.puzzle, wrong.id))
    expect(playSound).toHaveBeenCalledWith('again')
    expect(cardOf(container, f.puzzle, wrong.id)).toBeDisabled()
    expect(
      cardOf(container, f.puzzle, wrong.id).closest('.puz-answer'),
    ).toHaveAttribute('data-state', 'wrong')
    againShown(container)
    expect(screen.getByText(f.puzzle.hint)).toBeInTheDocument()
    expect(
      container.querySelectorAll('.pscreen-hint [role="img"]'),
    ).toHaveLength(1)
    expect(get().puzzleResults).toHaveLength(0)
  })

  it('two wrong answers and then the right one: three tries', () => {
    vi.useFakeTimers()
    const f = find(1, () => true)
    const { container } = open(f)
    const [w1, w2] = wrongOptions(f.puzzle)
    fireEvent.click(cardOf(container, f.puzzle, w1!.id))
    act(() => vi.advanceTimersByTime(700))
    fireEvent.click(cardOf(container, f.puzzle, w2!.id))
    act(() => vi.advanceTimersByTime(700))
    const right = cardOf(container, f.puzzle, f.puzzle.answerId)
    expect(right).toBeEnabled()
    fireEvent.click(right)
    expect(get().puzzleResults[0]!.tries).toBe(3)
    expect(get().children[0]!.pet.treatsInPocket).toBe(1)
  })

  it('the hint before answering costs nothing', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    expect(screen.getByText(f.puzzle.hint)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ledtråd' })).toBeNull()
    expect(container.querySelector('.pscreen-again')).toBeNull()
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(get().puzzleResults[0]!.tries).toBe(1)
  })

  it('ignores taps for 700 ms after a wrong answer', () => {
    vi.useFakeTimers()
    const f = find(1, () => true)
    const { container } = open(f)
    const [w1, w2] = wrongOptions(f.puzzle)
    fireEvent.click(cardOf(container, f.puzzle, w1!.id))
    const wrap = container.querySelector('.pscreen-answers')!
    expect(wrap).toHaveAttribute('data-paused', 'true')
    // A double tap on another card does not use up an answer.
    fireEvent.click(cardOf(container, f.puzzle, w2!.id))
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(
      container.querySelectorAll('.puz-answer[data-state="wrong"]'),
    ).toHaveLength(1)
    expect(get().puzzleResults).toHaveLength(0)
    act(() => vi.advanceTimersByTime(699))
    expect(wrap).toHaveAttribute('data-paused', 'true')
    act(() => vi.advanceTimersByTime(1))
    expect(wrap).not.toHaveAttribute('data-paused')
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(get().puzzleResults).toHaveLength(1)
    expect(get().puzzleResults[0]!.tries).toBe(2)
  })

  it.each([false, true])(
    'solves only once on a double click (strict mode: %s)',
    (strict) => {
      const f = find(1, () => true)
      const { container } = open(f, strict)
      const right = cardOf(container, f.puzzle, f.puzzle.answerId)
      fireEvent.click(right)
      fireEvent.click(right)
      fireEvent.click(right)
      expect(get().puzzleResults).toHaveLength(1)
      expect(get().children[0]!.pet.treatsInPocket).toBe(1)
    },
  )

  it('leaves only the right card, and the focus goes to the way back', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    const pressed = cardOf(container, f.puzzle, f.puzzle.answerId)
    pressed.focus()
    fireEvent.click(pressed)
    expect(mains(container)).toHaveLength(1)
    expect(mains(container)[0]).toBeDisabled()
    expect(container.querySelector('.puz-answer')).toHaveAttribute(
      'data-state',
      'right',
    )
    expect(container.querySelector('.pscreen-answers')).not.toHaveAttribute(
      'data-cols',
    )
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    )
  })

  it('still shows only the right card after wrong answers', () => {
    vi.useFakeTimers()
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, wrongOptions(f.puzzle)[0]!.id))
    act(() => vi.advanceTimersByTime(700))
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(mains(container)).toHaveLength(1)
    expect(container.querySelector('.puz-answer')).toHaveAttribute(
      'data-state',
      'right',
    )
  })

  it('gently scrolls the hint into view', () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    const f = find(1, () => true)
    open(f)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    expect(scroll).toHaveBeenCalledWith(
      expect.objectContaining({ block: 'nearest' }),
    )
    // @ts-expect-error: jsdom has none, put it back
    delete Element.prototype.scrollIntoView
  })
})

describe('when it is solved', () => {
  it('says it warmly, shows the fact, the strawberry and the reward text', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    solvedShown(container)
    expect(screen.getByText(f.puzzle.fact)).toBeInTheDocument()
    expect(screen.getByText(lineText('puzzle.reward'))).toBeInTheDocument()
    expect(container.querySelector('.pscreen-berry svg')).not.toBeNull()
    expect(screen.queryByText(LATE)).toBeNull()
    expect(screen.queryByText('Prova ett annat svar')).toBeNull()
  })

  it('offers the next envelope when there is one', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    fireEvent.click(screen.getByRole('button', { name: 'Nästa kluring' }))
    const next = useNav.getState().screen
    expect(next).toMatchObject({ name: 'puzzle', childId: f.child.id })
    expect((next as { slot: number }).slot).not.toBe(f.slot)
  })

  it('has no next button when it was the last envelope', () => {
    const f = find(1, () => true, { perDay: 1 })
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(screen.queryByRole('button', { name: 'Nästa kluring' })).toBeNull()
    fireEvent.click(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    )
    expect(useNav.getState().screen).toEqual({
      name: 'chores',
      childId: f.child.id,
    })
  })

  it('moves focus to the way back and announces the solved text', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      solvedShown(container).text,
    )
  })

  it('moves focus to the try-again note after a wrong answer, and announces it', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, wrongOptions(f.puzzle)[0]!.id))
    const note = container.querySelector('.pscreen-again-text')
    expect(document.activeElement).toBe(note)
    expect(note).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('status')).toHaveTextContent(
      againShown(container).text,
    )
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('moves focus to the hint when it is asked for', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    expect(document.activeElement).toBe(
      container.querySelector('.pscreen-hint'),
    )
  })
})

describe('already solved', () => {
  it('shows the right answer and the fact, and gives nothing new', () => {
    const f = find(1, () => true)
    seed(f.child)
    get().solvePuzzle(f.child.id, f.slot, f.puzzle.key, 1)
    expect(get().children[0]!.pet.treatsInPocket).toBe(1)
    const { container } = render(
      <PuzzleScreen childId={f.child.id} slot={f.slot} />,
    )
    expect(
      screen.getByRole('heading', { name: f.puzzle.prompt }),
    ).toBeInTheDocument()
    expect(mains(container)).toHaveLength(1)
    expect(container.querySelector('.puz-answer')).toHaveAttribute(
      'data-state',
      'right',
    )
    expect(mains(container)[0]).toBeDisabled()
    expect(screen.getByText(f.puzzle.fact)).toBeInTheDocument()
    expect(screen.queryByText(lineText('puzzle.reward'))).toBeNull()
    expect(container.querySelector('.pscreen-berry')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    ).toBeInTheDocument()
    expect(get().puzzleResults).toHaveLength(1)
    expect(get().children[0]!.pet.treatsInPocket).toBe(1)
    expect(screen.getByRole('status').textContent).toBe('')
  })
})

describe('no puzzle', () => {
  it('says so kindly for a slot that is not there', () => {
    const f = find(1, () => true, { perDay: 1 })
    seed(f.child)
    const { container } = render(<PuzzleScreen childId={f.child.id} slot={4} />)
    expect(screen.getByText(lineText('puzzle.none'))).toBeInTheDocument()
    expect(mains(container)).toHaveLength(0)
    fireEvent.click(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    )
    expect(useNav.getState().screen).toEqual({
      name: 'chores',
      childId: f.child.id,
    })
  })

  it('also when puzzles are turned off', () => {
    const f = find(1, () => true)
    seed({ ...f.child, puzzles: settings(1, { math: false, quiz: false }) })
    render(<PuzzleScreen childId={f.child.id} slot={0} />)
    expect(screen.getByText(lineText('puzzle.none'))).toBeInTheDocument()
  })

  it('draws nothing for a child that does not exist', () => {
    seed(makeChild('someone', settings(1)))
    const { container } = render(<PuzzleScreen childId="gone" slot={0} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('draws nothing when the child is removed while it is open', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    act(() => get().removeChild(f.child.id))
    expect(container).toBeEmptyDOMElement()
  })

  it('never redirects while rendering', () => {
    seed(makeChild('someone', settings(1)))
    const go = vi.spyOn(useNav.getState(), 'go')
    render(<PuzzleScreen childId="gone" slot={0} />)
    render(<PuzzleScreen childId="someone" slot={8} />)
    expect(go).not.toHaveBeenCalled()
  })
})

describe('while it is open', () => {
  it('keeps the same puzzle when results, chores and settings change', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    act(() => {
      get().addChore({
        icon: '🧹',
        title: 'Damma',
        childIds: [f.child.id],
        size: 1,
        schedule: { kind: 'daily' },
        requiresApproval: false,
      })
      get().updateChild(f.child.id, { puzzles: { level: 3 } })
    })
    expect(
      screen.getByRole('heading', { name: f.puzzle.prompt }),
    ).toBeInTheDocument()
    expect(mains(container)).toHaveLength(3)
    expect(mains(container).map((m) => m.textContent)).toEqual(
      f.puzzle.options.map((o) => expect.stringContaining(o.text)),
    )
  })

  it('still says it was right when the settings changed, without a reward', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    act(() => get().updateChild(f.child.id, { puzzles: { level: 3 } }))
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    solvedShown(container)
    expect(screen.getByText(f.puzzle.fact)).toBeInTheDocument()
    expect(screen.getByText(LATE)).toBeInTheDocument()
    expect(screen.queryByText(lineText('puzzle.reward'))).toBeNull()
    expect(container.querySelector('.pscreen-berry')).toBeNull()
    expect(playSound).not.toHaveBeenCalledWith('solved')
    expect(get().puzzleResults).toHaveLength(0)
    expect(get().children[0]!.pet.treatsInPocket).toBe(0)
    expect(screen.queryByRole('button', { name: 'Nästa kluring' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Tillbaka till uppdragen' }),
    ).toBeInTheDocument()
  })

  it('survives midnight: the puzzle stays, and a right answer is late', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    clockDate = new Date(2026, 2, 11, 0, 5)
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(
      screen.getByRole('heading', { name: f.puzzle.prompt }),
    ).toBeInTheDocument()
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(screen.getByText(f.puzzle.fact)).toBeInTheDocument()
    expect(screen.getByText(LATE)).toBeInTheDocument()
    expect(get().puzzleResults).toHaveLength(0)
    expect(get().children[0]!.pet.treatsInPocket).toBe(0)
  })

  it('cleans up its timer when it is left', () => {
    vi.useFakeTimers()
    const f = find(1, () => true)
    const set = vi.spyOn(globalThis, 'setTimeout')
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    const { container, unmount } = open(f, true)
    fireEvent.click(cardOf(container, f.puzzle, wrongOptions(f.puzzle)[0]!.id))
    const index = set.mock.calls.findIndex((c) => c[1] === 700)
    expect(index).toBeGreaterThanOrEqual(0)
    const id = set.mock.results[index]!.value
    unmount()
    expect(clear).toHaveBeenCalledWith(id)
  })
})

describe('puzzle kinds and visuals', () => {
  const kinds: [string, PuzzleLevel, (p: Puzzle) => boolean][] = [
    [
      'level 1 math with a picture',
      1,
      (p) => p.kind === 'math' && p.visual !== null,
    ],
    [
      'level 1 quiz with picture answers',
      1,
      (p) => p.options.some((o) => o.picture),
    ],
    ['level 2 math', 2, (p) => p.kind === 'math'],
    ['level 2 quiz', 2, (p) => p.kind === 'quiz'],
    ['level 3 math', 3, (p) => p.kind === 'math'],
    ['level 3 quiz', 3, (p) => p.kind === 'quiz'],
  ]
  it.each(kinds)('works for %s', (_name, level, want) => {
    const f = find(level, want)
    const { container } = open(f)
    expect(mains(container)).toHaveLength(3)
    expect(
      screen.getByRole('heading', { name: f.puzzle.prompt }),
    ).toBeInTheDocument()
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    expect(get().puzzleResults).toHaveLength(1)
  })

  it('draws every visual type, in the question and in the hint', () => {
    const seen = new Set<string>()
    for (const level of [1, 2, 3] as PuzzleLevel[]) {
      for (const type of MATH_TYPES[level]) {
        for (let n = 0; n < 6; n++) {
          const p = createMathPuzzleOfType(level, type, `v${n}`)
          for (const v of [p.visual, p.hintVisual]) {
            if (!v) continue
            seen.add(v.type)
            const { container, unmount } = render(
              <PuzzleVisualView visual={v} label={visualLabel(v)} />,
            )
            expect(container.querySelector('[role="img"]')).toHaveAttribute(
              'aria-label',
              visualLabel(v),
            )
            unmount()
          }
        }
      }
    }
    for (const t of ['groups', 'frame', 'pattern']) expect(seen).toContain(t)
  })

  it('draws the visual types the puzzle bank does not use', () => {
    const all: PuzzleVisual[] = [
      { type: 'groups', groups: [3], picture: 'heart' },
      { type: 'takeaway', total: 6, removed: 2, picture: 'key' },
      { type: 'frame', filled: 4, added: 2 },
      {
        type: 'numberline',
        from: 0,
        to: 20,
        marks: [5],
        jumps: [{ from: 5, to: 9 }],
      },
      { type: 'pattern', items: ['moon', 'heart', 'moon'] },
      { type: 'rows', rows: 3, perRow: 4, picture: 'teddy' },
    ]
    for (const v of all) {
      const { container, unmount } = render(
        <PuzzleVisualView visual={v} label={visualLabel(v)} />,
      )
      expect(container.querySelectorAll('[role="img"]')).toHaveLength(1)
      unmount()
    }
  })

  it('shows the hint picture next to the hint text', () => {
    const f = find(1, (p) => p.hintVisual !== null)
    const { container } = open(f)
    fireEvent.click(screen.getByRole('button', { name: 'Ledtråd' }))
    const hint = container.querySelector('.pscreen-hint')!
    expect(hint).toHaveTextContent(f.puzzle.hint)
    expect(hint.querySelector('[role="img"]')).not.toBeNull()
  })
})

describe('labels of visuals', () => {
  it('never contain a digit or a number word, on any level and seed', () => {
    const labels = new Set<string>()
    const check = (v: PuzzleVisual | null) => {
      if (!v) return
      const label = visualLabel(v)
      labels.add(label)
      expect(label).not.toMatch(/\d/)
      expect(label).not.toMatch(NUMBER_WORDS)
      expect(label).not.toMatch(EMOJI)
    }
    for (const level of [1, 2, 3] as PuzzleLevel[]) {
      for (const type of MATH_TYPES[level]) {
        for (let n = 0; n < 40; n++) {
          const p = createMathPuzzleOfType(level, type, `labels${n}`)
          check(p.visual)
          check(p.hintVisual)
        }
      }
    }
    // The label does not change with the numbers.
    expect(labels.size).toBeLessThanOrEqual(9)
    expect(labels.size).toBeGreaterThan(3)
  })

  it('are the same for different amounts of the same picture', () => {
    const a = visualLabel({ type: 'groups', groups: [2], picture: 'heart' })
    const b = visualLabel({ type: 'groups', groups: [9], picture: 'key' })
    expect(a).toBe(b)
  })

  it('never contain the answer in a rendered screen', () => {
    const f = find(1, (p) => p.kind === 'math' && p.visual !== null)
    const { container } = open(f)
    for (const img of container.querySelectorAll('[role="img"]')) {
      const label = img.getAttribute('aria-label')!
      expect(label).not.toMatch(/\d/)
      expect(label).not.toMatch(NUMBER_WORDS)
    }
  })
})

describe('answer layout', () => {
  it('puts short answers (numbers) three in a row', () => {
    const f = find(2, (p) => p.options.every((o) => o.text.length <= 4))
    const { container } = open(f)
    const answers = container.querySelector('.pscreen-answers')!
    expect(answers).toHaveAttribute('data-cols', '3')
    expect(answers).toHaveAttribute('data-len', 'digits')
    // The listen button is a sibling of the answer, inside each card.
    for (const card of answers.querySelectorAll('.puz-answer')) {
      expect(card.querySelector('.puz-answer-main')).not.toBeNull()
      expect(
        card.querySelector('.puz-answer-listen .speak-button'),
      ).not.toBeNull()
    }
  })

  it('keeps long texts and picture answers stacked', () => {
    const long = find(3, (p) => p.options.some((o) => o.text.length > 8))
    const a = open(long)
    expect(a.container.querySelector('.pscreen-answers')).not.toHaveAttribute(
      'data-cols',
    )
    cleanup()
    const pics = find(1, (p) => p.options.some((o) => o.picture))
    const b = open(pics)
    const answers = b.container.querySelector('.pscreen-answers')!
    expect(answers).not.toHaveAttribute('data-cols')
    expect(answers).toHaveAttribute('data-pics')
  })
})

describe('the hint button', () => {
  it('is named Ledtråd and has the word and the torch', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    const button = screen.getByRole('button', { name: 'Ledtråd' })
    // One button for every size: the word is only hidden by CSS on phones.
    expect(button).toHaveAttribute('aria-label', 'Ledtråd')
    expect(button).toHaveTextContent('Ledtråd')
    expect(button.querySelector('svg')).not.toBeNull()
    expect(container.querySelectorAll('.pscreen-hint-button')).toHaveLength(1)
    expect(button.classList.contains('big-button')).toBe(true)
  })
})

describe('the strawberry', () => {
  it('has a box of its own beside the text, not inside the text', () => {
    const f = find(1, () => true)
    const { container } = open(f)
    fireEvent.click(cardOf(container, f.puzzle, f.puzzle.answerId))
    const row = container.querySelector('.pscreen-reward')!
    const berry = row.querySelector('.pscreen-berry')!
    const text = row.querySelector('.pscreen-line-text')!
    expect(berry.contains(text)).toBe(false)
    expect(text.contains(berry)).toBe(false)
    expect(berry.nextElementSibling).toBe(text)
  })
})

describe('PuzzleView', () => {
  it('can start in a given state for the gallery', () => {
    const f = find(1, () => true)
    seed(f.child)
    const { container } = render(
      <PuzzleView
        childId={f.child.id}
        slot={f.slot}
        puzzle={f.puzzle}
        alreadySolved
      />,
    )
    expect(container.querySelector('.pscreen-fact')).not.toBeNull()
  })
})
