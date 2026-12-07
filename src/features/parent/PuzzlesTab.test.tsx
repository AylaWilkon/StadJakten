import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetClock, setClock } from '../../lib/clock'
import { useGameStore } from '../../lib/store'
import type {
  Child,
  PuzzleKind,
  PuzzleResult,
  PuzzleSettings,
} from '../../lib/types'
import { ADVICE_DOWN, ADVICE_UP, statsLine } from './puzzleAdvice'
import { PuzzlesTab } from './PuzzlesTab'

const EMOJI = /\p{Extended_Pictographic}/u
let n = 0

function addKid(name: string, puzzles?: PuzzleSettings): Child {
  return useGameStore.getState().addChild({
    name,
    color: '#ff6b6b',
    species: 'dammis',
    petName: `${name}s monster`,
    puzzles,
  })
}

function result(
  childId: string,
  kind: PuzzleKind,
  tries: number,
  over: Partial<PuzzleResult> = {},
): PuzzleResult {
  n++
  return {
    id: `r${n}`,
    childId,
    date: '2026-11-25',
    slot: 0,
    key: `${kind}:${n}`,
    kind,
    level: 1,
    tries,
    createdAt: '',
    ...over,
  }
}

function setResults(r: PuzzleResult[]) {
  useGameStore.setState({ puzzleResults: r })
}

function many(
  childId: string,
  kind: PuzzleKind,
  solved: number,
  firstTry: number,
  over: Partial<PuzzleResult> = {},
) {
  return Array.from({ length: solved }, (_, i) =>
    result(childId, kind, i < firstTry ? 1 : 2, over),
  )
}

const sheet = (name: string) =>
  screen.getByRole('region', { name }) as HTMLElement
const kidOf = (name: string) =>
  useGameStore.getState().children.find((c) => c.name === name)!

beforeEach(() => {
  setClock(() => new Date(2026, 10, 25, 12))
  useGameStore.getState().resetAll()
  localStorage.clear()
})
afterEach(() => resetClock())

describe('PuzzlesTab', () => {
  it('explains what kluringar are and when the voice reads', () => {
    addKid('Kim')
    render(<PuzzlesTab />)
    expect(
      screen.getByText(/Kluringar är frivilliga och kommer efter uppdragen/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/1 godis, oavsett hur många försök/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Fel svar kostar ingenting/)).toBeInTheDocument()
    expect(screen.getByText(/påverkar inte bossen/)).toBeInTheDocument()
    expect(
      screen.getByText('Rösten läser bara när någon trycker på Lyssna.'),
    ).toBeInTheDocument()
  })

  it('has one sheet per child with a monster and the name', () => {
    addKid('Kim')
    addKid('Alex')
    const { container } = render(<PuzzlesTab />)
    expect(screen.getAllByRole('region')).toHaveLength(2)
    for (const name of ['Kim', 'Alex']) {
      expect(
        within(sheet(name)).getByRole('heading', { name }),
      ).toBeInTheDocument()
      expect(sheet(name).querySelector('svg')).not.toBeNull()
    }
    expect(container.textContent).not.toMatch(EMOJI)
  })

  it('saves directly, per child, without touching the others or other fields', () => {
    addKid('Kim', { math: true, quiz: true, level: 1, perDay: 3 })
    addKid('Alex', { math: true, quiz: false, level: 2, perDay: 4 })
    render(<PuzzlesTab />)
    const kim = within(sheet('Kim'))
    const alex = within(sheet('Alex'))
    expect(
      screen.getAllByText(/Ändringarna sparas direkt/).length,
    ).toBeGreaterThan(0)

    fireEvent.click(kim.getByRole('radio', { name: /Nivå 3/ }))
    expect(kidOf('Kim').puzzles).toEqual({
      math: true,
      quiz: true,
      level: 3,
      perDay: 3,
    })
    expect(kidOf('Alex').puzzles).toEqual({
      math: true,
      quiz: false,
      level: 2,
      perDay: 4,
    })

    fireEvent.click(alex.getByRole('switch', { name: 'Quiz' }))
    fireEvent.click(
      alex.getByRole('button', { name: 'Fler kluringar per dag' }),
    )
    expect(kidOf('Alex').puzzles).toEqual({
      math: true,
      quiz: true,
      level: 2,
      perDay: 5,
    })
    expect(kidOf('Kim').puzzles).toEqual({
      math: true,
      quiz: true,
      level: 3,
      perDay: 3,
    })

    fireEvent.click(kim.getByRole('switch', { name: 'Matte' }))
    fireEvent.click(
      kim.getByRole('button', { name: 'Färre kluringar per dag' }),
    )
    expect(kidOf('Kim').puzzles).toEqual({
      math: false,
      quiz: true,
      level: 3,
      perDay: 2,
    })
    expect(kidOf('Alex').puzzles).toEqual({
      math: true,
      quiz: true,
      level: 2,
      perDay: 5,
    })
    // The sheet shows what is saved.
    expect(kim.getByRole('radio', { name: /Nivå 3/ })).toBeChecked()
    expect(alex.getByRole('radio', { name: /Nivå 2/ })).toBeChecked()
  })

  it('never removes solved puzzles when settings change', () => {
    const kim = addKid('Kim')
    const r = many(kim.id, 'math', 3, 3)
    setResults(r)
    render(<PuzzlesTab />)
    fireEvent.click(within(sheet('Kim')).getByRole('switch', { name: 'Matte' }))
    fireEvent.click(within(sheet('Kim')).getByRole('radio', { name: /Nivå 3/ }))
    expect(useGameStore.getState().puzzleResults).toEqual(r)
    expect(
      screen.getByText(/Redan lösta kluringar ligger kvar om du ändrar något/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/dagens olösta kluringar kan bytas ut/),
    ).toBeInTheDocument()
  })

  it('shows 0, 1 and many with the right grammar', () => {
    expect(statsLine('math', 0, 0)).toBe('Matte: Inga lösta än.')
    expect(statsLine('quiz', 0, 0)).toBe('Quiz: Inga lösta än.')
    expect(statsLine('math', 1, 1)).toBe('Matte: 1 löst, 1 på första försöket')
    expect(statsLine('math', 1, 0)).toBe('Matte: 1 löst, 0 på första försöket')
    expect(statsLine('math', 6, 4)).toBe('Matte: 6 lösta, 4 på första försöket')

    const kim = addKid('Kim')
    const alex = addKid('Alex')
    const ida = addKid('Ida')
    setResults([
      ...many(kim.id, 'math', 6, 4),
      ...many(kim.id, 'quiz', 1, 1),
      ...many(alex.id, 'math', 2, 0),
    ])
    render(<PuzzlesTab />)
    const k = within(sheet('Kim'))
    expect(
      k.getByText('Matte: 6 lösta, 4 på första försöket'),
    ).toBeInTheDocument()
    expect(
      k.getByText('Quiz: 1 löst, 1 på första försöket'),
    ).toBeInTheDocument()
    const a = within(sheet('Alex'))
    expect(
      a.getByText('Matte: 2 lösta, 0 på första försöket'),
    ).toBeInTheDocument()
    expect(a.getByText('Quiz: Inga lösta än.')).toBeInTheDocument()
    expect(
      within(sheet('Ida')).getAllByText(/Inga lösta än/).length,
    ).toBeGreaterThan(0)
    expect(ida.name).toBe('Ida')
  })

  it('counts the last 7 days only, from the clock', () => {
    const kim = addKid('Kim')
    setResults([
      ...many(kim.id, 'math', 1, 1, { date: '2026-11-25' }),
      ...many(kim.id, 'math', 1, 1, { date: '2026-11-19' }),
      ...many(kim.id, 'math', 5, 5, { date: '2026-11-18' }),
      ...many(kim.id, 'math', 4, 4, { date: '2026-11-26' }),
    ])
    render(<PuzzlesTab />)
    expect(
      within(sheet('Kim')).getByText('Matte: 2 lösta, 2 på första försöket'),
    ).toBeInTheDocument()
  })

  it('updates when the week moves on while the tab is open', () => {
    const kim = addKid('Kim')
    setResults(many(kim.id, 'math', 3, 3, { date: '2026-11-25' }))
    render(<PuzzlesTab />)
    expect(
      within(sheet('Kim')).getByText('Matte: 3 lösta, 3 på första försöket'),
    ).toBeInTheDocument()
    // Seven days later, the results have fallen out of the window.
    setClock(() => new Date(2026, 11, 2, 9))
    act(() => {
      window.dispatchEvent(new Event('focus'))
    })
    expect(
      within(sheet('Kim')).getByText('Matte: Inga lösta än.'),
    ).toBeInTheDocument()
  })

  it('shows the kinds that are on, and kinds that are off only with results', () => {
    const kim = addKid('Kim', { math: true, quiz: false, level: 1, perDay: 3 })
    const alex = addKid('Alex', {
      math: true,
      quiz: false,
      level: 1,
      perDay: 3,
    })
    setResults(many(alex.id, 'quiz', 2, 1))
    render(<PuzzlesTab />)
    const k = within(sheet('Kim'))
    expect(k.getByText(/^Matte:/)).toBeInTheDocument()
    expect(k.queryByText(/^Quiz:/)).toBeNull()
    const a = within(sheet('Alex'))
    expect(a.getByText(/^Matte:/)).toBeInTheDocument()
    expect(
      a.getByText('Quiz: 2 lösta, 1 på första försöket'),
    ).toBeInTheDocument()
    expect(kim.id).not.toBe(alex.id)
  })

  it('says the numbers are only a help for choosing, never shown to the children', () => {
    addKid('Kim')
    render(<PuzzlesTab />)
    expect(
      screen.getByText(
        'Det är bara ett stöd när du väljer nivå. Barnen ser det aldrig.',
      ),
    ).toBeInTheDocument()
  })

  describe('suggestion', () => {
    const level2 = { math: true, quiz: false, level: 2, perDay: 3 } as const

    it('suggests the next level at 8 solved with 90 percent first tries', () => {
      const kim = addKid('Kim', level2)
      setResults(many(kim.id, 'math', 8, 8, { level: 2 }))
      render(<PuzzlesTab />)
      expect(within(sheet('Kim')).getByText(ADVICE_UP)).toBeInTheDocument()
      expect(within(sheet('Kim')).queryByText(ADVICE_DOWN)).toBeNull()
    })

    it('suggests the level below at 40 percent or less', () => {
      const kim = addKid('Kim', level2)
      setResults(many(kim.id, 'math', 10, 4, { level: 2 }))
      render(<PuzzlesTab />)
      expect(within(sheet('Kim')).getByText(ADVICE_DOWN)).toBeInTheDocument()
    })

    it('says nothing with 7 solved, in the middle, or from another level', () => {
      const kim = addKid('Kim', level2)
      const alex = addKid('Alex', level2)
      const ida = addKid('Ida', level2)
      setResults([
        ...many(kim.id, 'math', 7, 7, { level: 2 }),
        ...many(alex.id, 'math', 10, 6, { level: 2 }),
        ...many(ida.id, 'math', 20, 20, { level: 1 }),
      ])
      render(<PuzzlesTab />)
      for (const name of ['Kim', 'Alex', 'Ida']) {
        expect(within(sheet(name)).queryByText(ADVICE_UP)).toBeNull()
        expect(within(sheet(name)).queryByText(ADVICE_DOWN)).toBeNull()
      }
    })

    it('gives one child a suggestion without ranking or comparing the others', () => {
      const kim = addKid('Kim', level2)
      const alex = addKid('Alex', level2)
      setResults([
        ...many(kim.id, 'math', 9, 9, { level: 2 }),
        ...many(alex.id, 'math', 9, 0, { level: 2 }),
      ])
      const { container } = render(<PuzzlesTab />)
      expect(within(sheet('Kim')).getByText(ADVICE_UP)).toBeInTheDocument()
      expect(within(sheet('Alex')).getByText(ADVICE_DOWN)).toBeInTheDocument()
      const text = container.textContent ?? ''
      expect(text).not.toMatch(
        /%|procent|totalt|tillsammans|bäst|sämst|jämför|ranking/i,
      )
      expect(text).not.toMatch(EMOJI)
    })

    it('gives no suggestion when the two kinds point opposite ways', () => {
      const kim = addKid('Kim', { ...level2, quiz: true })
      setResults([
        ...many(kim.id, 'math', 10, 10, { level: 2 }),
        ...many(kim.id, 'quiz', 10, 0, { level: 2 }),
      ])
      render(<PuzzlesTab />)
      expect(within(sheet('Kim')).queryByText(ADVICE_UP)).toBeNull()
      expect(within(sheet('Kim')).queryByText(ADVICE_DOWN)).toBeNull()
    })

    it('is a gentle note: no red, never changes the settings', () => {
      const kim = addKid('Kim', level2)
      setResults(many(kim.id, 'math', 10, 0, { level: 2 }))
      render(<PuzzlesTab />)
      const note = within(sheet('Kim')).getByText(ADVICE_DOWN)
      expect(note.className).not.toMatch(/warning|danger|error/)
      expect(kidOf('Kim').puzzles.level).toBe(2)
    })
  })
})
