import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import { useNav } from '../app/navigation'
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

function pin(code: string) {
  for (const d of code) fireEvent.click(screen.getByRole('button', { name: d }))
}
function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function seed() {
  const s = useGameStore.getState()
  s.setPin('1234')
  const kid = s.addChild({
    name: 'Kim',
    color: '#ff6b6b',
    species: 'dammis',
    petName: 'Blubb',
  })
  return kid
}

function unlock() {
  render(<ParentMode />)
  pin('1234')
}

beforeEach(() => {
  vi.clearAllMocks()
  useGameStore.getState().resetAll()
  localStorage.clear()
  useNav.setState({ screen: { name: 'who' } })
})

describe('ParentMode', () => {
  it('rejects a wrong PIN and unlocks with the right one', () => {
    seed()
    render(<ParentMode />)
    pin('0000')
    expect(screen.getByRole('alert')).toHaveTextContent('Fel PIN, försök igen')
    pin('1234')
    expect(screen.getByRole('tab', { name: /Uppdrag/ })).toBeInTheDocument()
  })

  it('blocks removing the only child', () => {
    seed()
    unlock()
    click('Ta bort Kim')
    expect(screen.getByText(/sista barnet/)).toBeInTheDocument()
    expect(useGameStore.getState().children).toHaveLength(1)
  })

  it('removes a child after confirmation when there are two', () => {
    seed()
    useGameStore.getState().addChild({
      name: 'Alex',
      color: '#4dabf7',
      species: 'dammis',
      petName: 'Plupp',
    })
    unlock()
    click('Ta bort Alex')
    expect(screen.getByText(/Är du säker\? Allt för Alex/)).toBeInTheDocument()
    click('Ja, ta bort')
    expect(useGameStore.getState().children.map((c) => c.name)).toEqual(['Kim'])
  })

  it('adds a custom chore', () => {
    const kid = seed()
    unlock()
    fireEvent.click(screen.getByRole('tab', { name: /Uppdrag/ }))
    click(/Lägg till uppdrag/)
    click('Eget uppdrag')
    fireEvent.change(screen.getByLabelText('Namn på uppdraget'), {
      target: { value: 'Mata katten' },
    })
    click('Katt')
    click('3 godis')
    click('Lägg till uppdraget')
    const chores = useGameStore.getState().chores
    expect(chores).toHaveLength(1)
    expect(chores[0]).toMatchObject({
      icon: '🐱',
      title: 'Mata katten',
      size: 3,
      childIds: [kid.id],
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
  })

  it('changes a chore schedule to weekdays', () => {
    const kid = seed()
    const chore = useGameStore.getState().addChore({
      icon: '🛏️',
      title: 'Bädda',
      childIds: [kid.id],
      size: 1,
      schedule: { kind: 'daily' },
      requiresApproval: false,
    })
    unlock()
    fireEvent.click(screen.getByRole('tab', { name: /Uppdrag/ }))
    fireEvent.change(screen.getByLabelText('Schema'), {
      target: { value: 'weekdays' },
    })
    click('Lör')
    const updated = useGameStore
      .getState()
      .chores.find((c) => c.id === chore.id)
    expect(updated?.schedule).toEqual({
      kind: 'weekdays',
      days: [1, 2, 3, 4, 5, 6],
    })
  })

  it('changes species of an existing child and keeps growth', () => {
    const kid = seed()
    useGameStore.setState((st) => ({
      children: st.children.map((c) => ({
        ...c,
        pet: { ...c.pet, treatsEaten: 7, treatsInPocket: 2 },
      })),
    }))
    unlock()
    click('Ändra Kim')
    expect(screen.getByRole('button', { name: 'Dammis' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    click('Moppis')
    click('Spara')
    const child = useGameStore.getState().children.find((c) => c.id === kid.id)
    expect(child?.pet.species).toBe('moppis')
    expect(child?.pet.treatsEaten).toBe(7)
    expect(child?.pet.treatsInPocket).toBe(2)
  })

  it('adds a child with the Moppis species', () => {
    seed()
    unlock()
    click('Lägg till barn')
    fireEvent.change(screen.getByLabelText('Barnets namn'), {
      target: { value: 'Ida' },
    })
    fireEvent.change(screen.getByLabelText('Monstrets namn'), {
      target: { value: 'Mopp' },
    })
    click('Moppis')
    click('Lägg till')
    const ida = useGameStore.getState().children.find((c) => c.name === 'Ida')
    expect(ida?.pet.species).toBe('moppis')
  })

  it('previews the sound when turned on', () => {
    seed()
    useGameStore.getState().setSettings({ soundOn: false })
    unlock()
    fireEvent.click(screen.getByRole('tab', { name: /Inställningar/ }))
    expect(screen.queryByText(/kommer i nästa version/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: /Ljud/ }))
    expect(useGameStore.getState().settings.soundOn).toBe(true)
    expect(unlockAudio).toHaveBeenCalled()
    expect(playSound).toHaveBeenCalledWith('done')
    fireEvent.click(screen.getByRole('switch', { name: /Ljud/ }))
    expect(playSound).toHaveBeenCalledTimes(1)
  })
})
