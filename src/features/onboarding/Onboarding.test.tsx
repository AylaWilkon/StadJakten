import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHORE_LIBRARY } from '../../lib/game/choreLibrary'
import { unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import { unlockVoice } from '../../lib/voice'
import { useNav } from '../app/navigation'
import { Onboarding } from './Onboarding'

vi.mock('../../lib/sound', () => ({
  playSound: vi.fn(),
  playPetSound: vi.fn(),
  unlockAudio: vi.fn(),
}))
vi.mock('../../lib/voice', () => ({
  listSwedishVoices: vi.fn(() => []),
  onVoicesChanged: vi.fn(() => () => {}),
  previewVoice: vi.fn(),
  stopVoice: vi.fn(),
  unlockVoice: vi.fn(),
  say: vi.fn(),
  sayText: vi.fn(),
  sayOneOf: vi.fn(),
}))

const EMOJI = /\p{Extended_Pictographic}/u

function pin(code: string) {
  for (const d of code) fireEvent.click(screen.getByRole('button', { name: d }))
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function addKim() {
  fireEvent.change(screen.getByLabelText('Barnets namn'), {
    target: { value: 'Kim' },
  })
  fireEvent.change(screen.getByLabelText('Monstrets namn'), {
    target: { value: 'Blubb' },
  })
  click('Spara barnet')
}

function house() {
  return screen.getByRole('img', { name: /^Steg \d av 5: / })
}

function expectNoEmoji(root: HTMLElement) {
  expect(root.textContent ?? '').not.toMatch(EMOJI)
  for (const el of root.querySelectorAll('*')) {
    for (const attr of ['aria-label', 'title', 'placeholder', 'alt']) {
      expect(el.getAttribute(attr) ?? '', attr).not.toMatch(EMOJI)
    }
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  useGameStore.getState().resetAll()
  localStorage.clear()
  useNav.setState({ screen: { name: 'who' } })
})

describe('Onboarding', () => {
  it('runs the full flow and commits to the store at the end', () => {
    render(<Onboarding />)
    click('Kom igång')
    pin('1234')
    pin('1234')

    addKim()
    // Nothing is written until the last step.
    expect(useGameStore.getState().children).toHaveLength(0)
    click('Nästa')
    click('Nästa')
    expect(screen.getByText(/Allt är klart/)).toBeInTheDocument()
    expect(unlockAudio).not.toHaveBeenCalled()
    click('Starta spelet')
    expect(unlockAudio).toHaveBeenCalledTimes(1)
    expect(unlockVoice).toHaveBeenCalledTimes(1)

    const s = useGameStore.getState()
    expect(s.settings.pin).toBe('1234')
    expect(s.children).toHaveLength(1)
    expect(s.children[0].name).toBe('Kim')
    expect(s.children[0].pet.name).toBe('Blubb')
    const expected = CHORE_LIBRARY.filter((t) => t.suggestedFor === 'all')
    expect(s.chores.map((c) => c.title).sort()).toEqual(
      expected.map((t) => t.title).sort(),
    )
    expect(s.chores.every((c) => c.childIds[0] === s.children[0].id)).toBe(true)
  })

  it('shows an error when the PINs differ', () => {
    render(<Onboarding />)
    click('Kom igång')
    pin('1234')
    pin('4321')
    expect(screen.getByRole('alert')).toHaveTextContent(/inte likadana/)
    expect(useGameStore.getState().settings.pin).toBeNull()
  })

  it('lights one window per completed step and labels the house', () => {
    const { container } = render(<Onboarding />)
    const lit = () => container.querySelectorAll('[data-lit="true"]').length

    expect(house()).toHaveAccessibleName('Steg 1 av 5: Välkommen')
    expect(lit()).toBe(0)
    click('Kom igång')
    expect(house()).toHaveAccessibleName('Steg 2 av 5: PIN-kod')
    expect(lit()).toBe(1)
    pin('1234')
    pin('1234')
    expect(house()).toHaveAccessibleName('Steg 3 av 5: Barn')
    expect(lit()).toBe(2)
    addKim()
    click('Nästa')
    expect(house()).toHaveAccessibleName('Steg 4 av 5: Uppdrag')
    expect(lit()).toBe(3)
    click('Nästa')
    expect(house()).toHaveAccessibleName('Steg 5 av 5: Klart')
    expect(lit()).toBe(5)
  })

  it('keeps the PIN pad keys in place between the two entries', () => {
    const { container } = render(<Onboarding />)
    click('Kom igång')
    const grid = container.querySelector('.parent-pin-grid')!
    const before = grid.innerHTML
    pin('1234')
    expect(container.querySelector('.parent-pin-grid')!.innerHTML).toBe(before)
    expect(container.querySelector('.parent-pin-error')).not.toBeNull()
    pin('4321')
    expect(container.querySelector('.parent-pin-error')).not.toBeNull()
    expect(container.querySelector('.parent-pin-grid')!.innerHTML).toBe(before)
  })

  it('goes back without losing the children or the chore choices', () => {
    render(<Onboarding />)
    click('Kom igång')
    pin('1234')
    pin('1234')
    addKim()
    click('Nästa')
    // Turn one chore off for Kim, go back and forth.
    const first = CHORE_LIBRARY.find((t) => t.suggestedFor === 'all')!
    fireEvent.click(screen.getByRole('checkbox', { name: first.title }))
    expect(
      screen.getByRole('checkbox', { name: first.title }),
    ).not.toBeChecked()
    click('Tillbaka')
    expect(house()).toHaveAccessibleName('Steg 3 av 5: Barn')
    expect(screen.getByText('Kim')).toBeInTheDocument()
    click('Nästa')
    expect(
      screen.getByRole('checkbox', { name: first.title }),
    ).not.toBeChecked()
    click('Nästa')
    click('Starta spelet')
    const titles = useGameStore.getState().chores.map((c) => c.title)
    expect(titles).not.toContain(first.title)
    expect(useGameStore.getState().children).toHaveLength(1)
  })

  it('keeps a puzzle level per child until the end and saves it', () => {
    render(<Onboarding />)
    click('Kom igång')
    pin('1234')
    pin('1234')
    // Level 1 is the default.
    expect(screen.getByRole('radio', { name: /Nivå 1/ })).toBeChecked()
    expect(
      screen.getByText('Du kan ändra nivån och välja matte eller quiz senare.'),
    ).toBeInTheDocument()
    addKim() // default level
    click('Lägg till ett barn till')
    fireEvent.change(screen.getByLabelText('Barnets namn'), {
      target: { value: 'Alex' },
    })
    fireEvent.change(screen.getByLabelText('Monstrets namn'), {
      target: { value: 'Plupp' },
    })
    // A fresh form starts at level 1 again.
    expect(screen.getByRole('radio', { name: /Nivå 1/ })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 3/ }))
    click('Spara barnet')
    click('Nästa')
    click('Tillbaka')
    click('Nästa')
    click('Nästa')
    expect(
      screen.getByText(/Kluringar är frivilliga och kommer efter uppdragen/),
    ).toBeInTheDocument()
    click('Starta spelet')
    const kids = useGameStore.getState().children
    expect(kids.map((k) => [k.name, k.puzzles])).toEqual([
      ['Kim', { math: true, quiz: true, level: 1, perDay: 3 }],
      ['Alex', { math: true, quiz: true, level: 3, perDay: 3 }],
    ])
  })

  it('has the puzzle sentence on the last step, not on the welcome step', () => {
    render(<Onboarding />)
    expect(screen.queryByText(/Kluringar är frivilliga/)).toBeNull()
  })

  it('has no back button on the first and last step', () => {
    render(<Onboarding />)
    expect(screen.queryByRole('button', { name: 'Tillbaka' })).toBeNull()
    click('Kom igång')
    expect(screen.getByRole('button', { name: 'Tillbaka' })).toBeInTheDocument()
  })

  it('describes treat counts in text and shows no emoji in any step', () => {
    const { container } = render(<Onboarding />)
    expectNoEmoji(container)
    click('Kom igång')
    expectNoEmoji(container)
    pin('1234')
    pin('1234')
    expectNoEmoji(container)
    addKim()
    expectNoEmoji(container)
    click('Nästa')
    expectNoEmoji(container)
    expect(
      screen.getAllByRole('img', { name: '1 godis' }).length,
    ).toBeGreaterThan(0)
    expect(
      screen.getAllByRole('img', { name: '3 godis' }).length,
    ).toBeGreaterThan(0)
    click('Nästa')
    expectNoEmoji(container)
  })
})
