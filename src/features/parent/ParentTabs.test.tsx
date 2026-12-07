import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetClock, setClock } from '../../lib/clock'
import { useGameStore } from '../../lib/store'
import type { WeeklyBoss } from '../../lib/types'
import { listSwedishVoices } from '../../lib/voice'
import { useNav } from '../app/navigation'
import { choreIconLabel } from './choreLabels'
import { ParentMode } from './ParentMode'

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
function tab(name: string | RegExp) {
  return screen.getByRole('tab', { name })
}

function boss(over: Partial<WeeklyBoss> = {}): WeeklyBoss {
  return {
    weekStart: '2026-11-23',
    bossId: 'smulfursten',
    maxHp: 10,
    damage: 0,
    hpMode: 'auto',
    familyReward: null,
    rewardGiven: false,
    defeatedAt: null,
    chestChildIds: [],
    charges: {},
    ...over,
  }
}

function seed() {
  const s = useGameStore.getState()
  s.setPin('1234')
  return s.addChild({
    name: 'Kim',
    color: '#ff6b6b',
    species: 'dammis',
    petName: 'Blubb',
  })
}

function unlock() {
  render(<ParentMode />)
  pin('1234')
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
  setClock(() => new Date(2026, 10, 25, 12))
  useGameStore.getState().resetAll()
  localStorage.clear()
  useNav.setState({ screen: { name: 'who' } })
})

afterEach(() => resetClock())

describe('parent tabs', () => {
  it('has five tabs with roles, controls and a roving tabindex', () => {
    seed()
    unlock()
    const names = screen.getAllByRole('tab').map((t) => t.textContent)
    expect(names).toEqual([
      'Barn',
      'Uppdrag',
      'Kluringar',
      'Vinden',
      'Inställningar',
    ])
    expect(tab('Barn')).toHaveAttribute('aria-selected', 'true')
    expect(tab('Barn')).toHaveAttribute('tabindex', '0')
    expect(tab('Vinden')).toHaveAttribute('tabindex', '-1')
    const panel = screen.getByRole('tabpanel')
    for (const t of screen.getAllByRole('tab')) {
      expect(t).toHaveAttribute('aria-controls', panel.id)
    }
    expect(panel).toHaveAttribute('aria-labelledby', tab('Barn').id)
  })

  it('moves with the arrow keys, Home and End, and wraps around', () => {
    seed()
    unlock()
    fireEvent.keyDown(tab('Barn'), { key: 'ArrowRight' })
    expect(tab('Uppdrag')).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tab('Uppdrag'))
    expect(screen.getByRole('tabpanel')).toHaveAttribute(
      'aria-labelledby',
      tab('Uppdrag').id,
    )
    fireEvent.keyDown(tab('Uppdrag'), { key: 'End' })
    expect(tab('Inställningar')).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tab('Inställningar'))
    fireEvent.keyDown(tab('Inställningar'), { key: 'ArrowRight' })
    expect(tab('Barn')).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tab('Barn'), { key: 'ArrowLeft' })
    expect(tab('Inställningar')).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tab('Inställningar'), { key: 'Home' })
    expect(tab('Barn')).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(tab('Barn'), { key: 'ArrowRight' })
    fireEvent.keyDown(tab('Uppdrag'), { key: 'ArrowRight' })
    expect(tab('Kluringar')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText(/Kluringar är frivilliga/)).toBeInTheDocument()
    fireEvent.keyDown(tab('Kluringar'), { key: 'ArrowRight' })
    expect(tab('Vinden')).toHaveAttribute('aria-selected', 'true')
    expect(document.activeElement).toBe(tab('Vinden'))
    expect(screen.getByText('Veckans boss')).toBeInTheDocument()
    fireEvent.keyDown(tab('Vinden'), { key: 'ArrowLeft' })
    expect(tab('Kluringar')).toHaveAttribute('aria-selected', 'true')
  })

  it('keeps each label in one piece with its icon above it', () => {
    seed()
    unlock()
    for (const name of ['Inställningar', 'Kluringar']) {
      const t = tab(name)
      expect(t.querySelector('svg')).not.toBeNull()
      expect(t.querySelector('span')?.textContent).toBe(name)
    }
  })
  it('shows a dot with a text alternative on Vinden when a reward waits', () => {
    seed()
    useGameStore.setState({
      bosses: [
        boss({
          familyReward: 'Glass',
          defeatedAt: '2026-11-24T10:00:00.000Z',
          damage: 10,
        }),
      ],
    })
    unlock()
    expect(
      screen.getByRole('img', { name: '1 belöning att dela ut' }),
    ).toBeInTheDocument()
  })

  it('shows no dot without a waiting reward', () => {
    seed()
    useGameStore.setState({ bosses: [boss({ familyReward: 'Glass' })] })
    unlock()
    expect(screen.queryByRole('img', { name: /att dela ut/ })).toBeNull()
  })
})

describe('chore icon picker', () => {
  it('has a Swedish label for each of the 24 pictures', () => {
    seed()
    unlock()
    fireEvent.click(tab('Uppdrag'))
    click(/Lägg till uppdrag/)
    click('Eget uppdrag')
    const group = screen.getByRole('group', { name: 'Ikon' })
    const buttons = group.querySelectorAll('button')
    expect(buttons).toHaveLength(24)
    for (const b of buttons) {
      const label = b.getAttribute('aria-label') ?? ''
      expect(label).not.toMatch(EMOJI)
      expect(label).not.toBe('Egen bild')
      expect(label.length).toBeGreaterThan(2)
    }
    expect(screen.getByRole('button', { name: 'Säng' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Nallebjörn' }),
    ).toBeInTheDocument()
    expect(choreIconLabel('🛏')).toBe('Säng')
  })

  it('still saves the emoji as the icon key', () => {
    const kid = seed()
    unlock()
    fireEvent.click(tab('Uppdrag'))
    click(/Lägg till uppdrag/)
    click('Eget uppdrag')
    fireEvent.change(screen.getByLabelText('Namn på uppdraget'), {
      target: { value: 'Krama nallen' },
    })
    click('Nallebjörn')
    expect(screen.getByRole('button', { name: 'Nallebjörn' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    click('Lägg till uppdraget')
    expect(useGameStore.getState().chores[0]).toMatchObject({
      icon: '🧸',
      childIds: [kid.id],
    })
  })

  it('offers size options with text alternatives', () => {
    seed()
    unlock()
    fireEvent.click(tab('Uppdrag'))
    click(/Lägg till uppdrag/)
    click('Eget uppdrag')
    for (const n of ['1 godis', '2 godis', '3 godis'])
      expect(screen.getByRole('button', { name: n })).toBeInTheDocument()
  })
})

describe('no emoji in the parent views', () => {
  it('has none in any tab or form', () => {
    const kid = seed()
    useGameStore.getState().addChore({
      icon: '🛏️',
      title: 'Bädda sängen',
      childIds: [kid.id],
      size: 2,
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
    useGameStore.setState({
      bosses: [
        boss({
          familyReward: 'Glass',
          maxHp: 30,
          damage: 2,
        }),
        boss({
          weekStart: '2026-11-16',
          familyReward: 'Bio',
          damage: 10,
          defeatedAt: '2026-11-20T10:00:00.000Z',
        }),
      ],
    })
    vi.mocked(listSwedishVoices).mockReturnValue([
      { uri: 'a', name: 'Alva', local: true },
      { uri: 'b', name: 'Bo', local: false },
    ])
    const { container } = render(<ParentMode />)
    expectNoEmoji(container)
    pin('1234')
    expectNoEmoji(container)
    click('Ändra Kim')
    expectNoEmoji(container)
    click('Avbryt')
    click('Lägg till barn')
    expectNoEmoji(container)
    fireEvent.click(tab('Uppdrag'))
    expectNoEmoji(container)
    click(/Lägg till uppdrag/)
    expectNoEmoji(container)
    click('Eget uppdrag')
    expectNoEmoji(container)
    fireEvent.click(tab('Kluringar'))
    expectNoEmoji(container)
    fireEvent.click(tab(/Vinden/))
    expectNoEmoji(container)
    fireEvent.click(tab('Inställningar'))
    expectNoEmoji(container)
    click('Byt PIN-kod')
    expectNoEmoji(container)
  })
})
