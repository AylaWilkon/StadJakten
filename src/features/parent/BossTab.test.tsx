import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetClock, setClock } from '../../lib/clock'
import { useGameStore } from '../../lib/store'
import type { WeeklyBoss } from '../../lib/types'
import { BossTab } from './BossTab'
import { weekLabel } from './bossText'

// Wednesday 25 November 2026: five days left in the week (Wed-Sun).
const WED = new Date(2026, 10, 25, 12)
const WEEK = '2026-11-23'

function boss(over: Partial<WeeklyBoss> = {}): WeeklyBoss {
  return {
    weekStart: WEEK,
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

function setBosses(...b: WeeklyBoss[]) {
  useGameStore.setState({ bosses: b })
}

function getBoss(weekStart = WEEK) {
  return useGameStore.getState().bosses.find((b) => b.weekStart === weekStart)!
}

/** A daily 1-treat chore for one child: 5 treats earnable Wed-Sun, hp 4. */
function seedChore() {
  const s = useGameStore.getState()
  const kid = s.addChild({
    name: 'Kim',
    color: '#ff6b6b',
    species: 'dammis',
    petName: 'Blubb',
  })
  s.addChore({
    icon: '🛏️',
    title: 'Bädda',
    childIds: [kid.id],
    size: 1,
    schedule: { kind: 'daily' },
    requiresApproval: false,
  })
  return kid
}

const hearts = () => screen.getByLabelText('Antal hjärtan') as HTMLInputElement
/** Types a number and leaves the field, like a parent who is done. */
const typeHearts = (value: string) => {
  fireEvent.change(hearts(), { target: { value } })
  fireEvent.blur(hearts())
}
const rewardInput = () =>
  screen.getByLabelText('Familjens belöning') as HTMLInputElement

beforeEach(() => {
  setClock(() => WED)
  useGameStore.getState().resetAll()
  localStorage.clear()
})

afterEach(() => resetClock())

describe('weekLabel', () => {
  it('formats a week inside one month and across two', () => {
    expect(weekLabel('2026-11-23')).toBe('Veckan 23–29 november')
    expect(weekLabel('2026-11-30')).toBe('Veckan 30 november – 6 december')
  })
})

describe('BossTab states', () => {
  it('explains when there is no boss', () => {
    render(<BossTab />)
    expect(
      screen.getByText(/Det finns ingen boss den här veckan/),
    ).toBeInTheDocument()
    expect(screen.getByText(/En ny kommer på måndag/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Antal hjärtan')).toBeNull()
    expect(screen.queryByLabelText('Familjens belöning')).toBeNull()
    expect(
      screen.getByText('Inga belöningar väntar på att delas ut.'),
    ).toBeInTheDocument()
  })

  it('shows the active boss with hearts left and days left', () => {
    setBosses(boss({ damage: 3 }))
    render(<BossTab />)
    expect(screen.getByText('Smulfursten')).toBeInTheDocument()
    expect(screen.getByText('7 av 10 hjärtan kvar')).toBeInTheDocument()
    expect(screen.getByText('5 dagar kvar')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Smulfursten/ })).toBeInTheDocument()
    expect(screen.getByText(/tar bort ett hjärta/)).toBeInTheDocument()
  })

  it('says it is the last day on Sunday', () => {
    setClock(() => new Date(2026, 10, 29, 12))
    setBosses(boss())
    render(<BossTab />)
    expect(screen.getByText(/1 dag kvar/)).toBeInTheDocument()
  })

  it('hides every hearts control once the boss is defeated', () => {
    setBosses(boss({ damage: 10, defeatedAt: '2026-11-25T10:00:00.000Z' }))
    render(<BossTab />)
    expect(screen.getByText(/Besegrad/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Antal hjärtan')).toBeNull()
    expect(screen.queryByLabelText('Ett hjärta mer')).toBeNull()
    expect(screen.queryByLabelText('Ett hjärta mindre')).toBeNull()
    expect(screen.queryByText('Använd appens förslag')).toBeNull()
    expect(screen.queryByText(/hjärtan kvar/)).toBeNull()
    // The reward can still be edited until it is handed out.
    expect(rewardInput()).toBeInTheDocument()
  })
})

describe('hearts', () => {
  it('changes the hearts with the plus and minus buttons', () => {
    setBosses(boss())
    render(<BossTab />)
    fireEvent.click(screen.getByLabelText('Ett hjärta mer'))
    expect(getBoss()).toMatchObject({ maxHp: 11, hpMode: 'manual' })
    expect(hearts().value).toBe('11')
    fireEvent.click(screen.getByLabelText('Ett hjärta mindre'))
    fireEvent.click(screen.getByLabelText('Ett hjärta mindre'))
    expect(getBoss().maxHp).toBe(9)
  })

  it('never goes below damage + 1 or above 999', () => {
    setBosses(boss({ maxHp: 5, damage: 4 }))
    render(<BossTab />)
    expect(screen.getByLabelText('Ett hjärta mindre')).toBeDisabled()
    typeHearts('4')
    expect(getBoss().maxHp).toBe(5)
    typeHearts('5')
    // Leaving the same number doesn't turn automatic into manual.
    expect(getBoss()).toMatchObject({ maxHp: 5, hpMode: 'auto' })
    typeHearts('999')
    expect(getBoss().maxHp).toBe(999)
    expect(screen.getByLabelText('Ett hjärta mer')).toBeDisabled()
    typeHearts('1000')
    expect(getBoss().maxHp).toBe(999)
  })

  it('saves nothing while typing, so erasing 30 never saves 3', () => {
    setBosses(boss({ maxHp: 30 }))
    render(<BossTab />)
    fireEvent.change(hearts(), { target: { value: '3' } })
    expect(getBoss()).toMatchObject({ maxHp: 30, hpMode: 'auto' })
    fireEvent.change(hearts(), { target: { value: '' } })
    fireEvent.blur(hearts())
    expect(getBoss()).toMatchObject({ maxHp: 30, hpMode: 'auto' })
    expect(hearts().value).toBe('30')
  })

  it('renders without React warnings, such as duplicate keys', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    setBosses(boss({ damage: 1, familyReward: 'Glass' }))
    render(<BossTab />)
    fireEvent.click(screen.getByLabelText('Ett hjärta mer'))
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it('saves with Enter', () => {
    setBosses(boss())
    render(<BossTab />)
    hearts().focus()
    fireEvent.change(hearts(), { target: { value: '25' } })
    fireEvent.keyDown(hearts(), { key: 'Enter' })
    expect(getBoss()).toMatchObject({ maxHp: 25, hpMode: 'manual' })
  })

  it('looks the same as on the kids screen', () => {
    setBosses(boss({ maxHp: 10, damage: 1 }))
    const { unmount } = render(<BossTab />)
    expect(screen.getByRole('img', { name: /retsam/ })).toBeInTheDocument()
    unmount()
    setBosses(boss({ maxHp: 10, damage: 5 }))
    render(<BossTab />)
    expect(screen.getByRole('img', { name: /förvånad/ })).toBeInTheDocument()
  })

  it('saves a valid number and never saves invalid or empty input', () => {
    setBosses(boss())
    render(<BossTab />)
    typeHearts('12')
    expect(getBoss()).toMatchObject({ maxHp: 12, hpMode: 'manual' })

    for (const bad of ['', '0', '-3', '1.5', 'abc', '1e3', '12x']) {
      fireEvent.change(hearts(), { target: { value: bad } })
      expect(getBoss().maxHp, `"${bad}"`).toBe(12)
      expect(hearts().value).toBe(bad)
      expect(
        screen.getByText('Skriv ett helt tal från 1 till 999.'),
      ).toBeInTheDocument()
    }
    fireEvent.blur(hearts())
    expect(hearts().value).toBe('12')
    expect(screen.queryByText(/Skriv ett helt tal/)).toBeNull()
  })

  it('tells automatic from manual and can go back to the suggestion', () => {
    seedChore()
    setBosses(boss({ maxHp: 4 }))
    render(<BossTab />)
    expect(
      screen.getByText(/Antalet bestäms automatiskt av appen/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Appens förslag just nu: 4 hjärtan/),
    ).toBeInTheDocument()
    expect(screen.queryByText('Använd appens förslag')).toBeNull()

    fireEvent.click(screen.getByLabelText('Ett hjärta mer'))
    expect(screen.getByText(/Du har bestämt antalet själv/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Använd appens förslag'))
    expect(getBoss()).toMatchObject({ maxHp: 4, hpMode: 'auto' })
    expect(
      screen.getByText(/Antalet bestäms automatiskt av appen/),
    ).toBeInTheDocument()
  })

  it('has a suggestion that respects hearts already taken', () => {
    seedChore()
    setBosses(boss({ maxHp: 20, damage: 2, hpMode: 'manual' }))
    render(<BossTab />)
    expect(
      screen.getByText(/Appens förslag just nu: 6 hjärtan/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByText('Använd appens förslag'))
    expect(getBoss().maxHp).toBe(6)
  })

  it('offers no suggestion once the kids have started on an automatic boss', () => {
    seedChore()
    setBosses(boss({ maxHp: 6, damage: 5 }))
    render(<BossTab />)
    expect(screen.getByText(/Nu ligger det fast/)).toBeInTheDocument()
    expect(screen.queryByText(/Appens förslag just nu/)).toBeNull()
    expect(screen.queryByText('Använd appens förslag')).toBeNull()
  })

  it('has no suggestion when there is nothing left to earn', () => {
    setBosses(boss({ maxHp: 10 }))
    render(<BossTab />)
    expect(screen.getByText(/Appen har inget förslag nu/)).toBeInTheDocument()
  })

  it('warns, without blocking, when more hearts remain than can be earned', () => {
    seedChore()
    setBosses(boss({ maxHp: 9, damage: 1 }))
    render(<BossTab />)
    expect(
      screen.getByText(/Det är 8 hjärtan kvar, men bara 5 godis går att tjäna/),
    ).toBeInTheDocument()
    typeHearts('30')
    expect(getBoss().maxHp).toBe(30)
    expect(screen.getByText(/Det är 29 hjärtan kvar/)).toBeInTheDocument()
    typeHearts('6')
    expect(screen.queryByText(/Bossen kan gömma sig/)).toBeNull()
  })
})

describe('family reward', () => {
  it('saves, shows that it is saved, and clears', () => {
    setBosses(boss())
    render(<BossTab />)
    expect(rewardInput()).toHaveAttribute(
      'placeholder',
      'Till exempel glass på lördag',
    )
    expect(rewardInput()).toHaveAttribute('maxlength', '60')
    expect(screen.getByText('Ingen belöning vald än.')).toBeInTheDocument()
    expect(screen.getByText('Spara').closest('button')).toBeDisabled()
    expect(screen.getByText(/Barnen ser texten i spelet/)).toBeInTheDocument()

    fireEvent.change(rewardInput(), { target: { value: '  Glass på lördag ' } })
    expect(screen.getByText('Ändringen är inte sparad än.')).toBeInTheDocument()
    expect(getBoss().familyReward).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }))
    expect(getBoss().familyReward).toBe('Glass på lördag')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sparad: Glass på lördag',
    )
    expect(rewardInput().value).toBe('Glass på lördag')

    fireEvent.click(screen.getByRole('button', { name: 'Ta bort belöningen' }))
    expect(getBoss().familyReward).toBeNull()
    expect(rewardInput().value).toBe('')
    expect(screen.getByText('Ingen belöning vald än.')).toBeInTheDocument()
  })

  it('shows a counter and the store keeps at most 60 characters', () => {
    setBosses(boss())
    render(<BossTab />)
    expect(screen.getByText('0/60 tecken')).toBeInTheDocument()
    const long = 'x'.repeat(70)
    fireEvent.change(rewardInput(), { target: { value: long } })
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }))
    expect(getBoss().familyReward).toHaveLength(60)
    fireEvent.change(rewardInput(), { target: { value: 'Bio' } })
    expect(screen.getByText('3/60 tecken')).toBeInTheDocument()
  })

  it('keeps unsaved text when the boss changes in the background', () => {
    setBosses(boss())
    render(<BossTab />)
    fireEvent.change(rewardInput(), { target: { value: 'Pannkakor' } })
    act(() => {
      setBosses(boss({ damage: 3 }))
    })
    expect(screen.getByText('7 av 10 hjärtan kvar')).toBeInTheDocument()
    expect(rewardInput().value).toBe('Pannkakor')
    expect(screen.getByText('Ändringen är inte sparad än.')).toBeInTheDocument()
  })

  it('resets the text when the week changes', () => {
    const next = boss({ weekStart: '2026-11-30', bossId: 'strumptrollet' })
    setBosses(boss({ familyReward: 'Gammal' }), next)
    render(<BossTab />)
    fireEvent.change(rewardInput(), { target: { value: 'Oskickat' } })
    act(() => {
      setClock(() => new Date(2026, 10, 30, 8))
      window.dispatchEvent(new Event('focus'))
    })
    expect(screen.getByText('Strumptrollet')).toBeInTheDocument()
    expect(rewardInput().value).toBe('')
    expect(screen.getByText('Ingen belöning vald än.')).toBeInTheDocument()
  })

  it('is editable after the win until it has been handed out', () => {
    setBosses(
      boss({
        damage: 10,
        defeatedAt: '2026-11-25T10:00:00.000Z',
        familyReward: 'Glass',
      }),
    )
    render(<BossTab />)
    fireEvent.change(rewardInput(), { target: { value: 'Bio' } })
    fireEvent.click(screen.getByRole('button', { name: 'Spara' }))
    expect(getBoss().familyReward).toBe('Bio')
    fireEvent.click(screen.getByRole('button', { name: /Markera som utdelad/ }))
    expect(getBoss().rewardGiven).toBe(true)
    expect(screen.queryByLabelText('Familjens belöning')).toBeNull()
    expect(screen.getByText(/Belöningen är utdelad/)).toBeInTheDocument()
  })
})

describe('rewards to hand out', () => {
  it('lists won rewards from several weeks and hands them out', () => {
    setBosses(
      boss({
        weekStart: '2026-11-09',
        bossId: 'dammrattekungen',
        damage: 10,
        defeatedAt: '2026-11-12T10:00:00.000Z',
        familyReward: 'Glass',
      }),
      boss({
        weekStart: '2026-11-16',
        bossId: 'lerklumpen',
        damage: 10,
        defeatedAt: '2026-11-19T10:00:00.000Z',
        familyReward: 'Bio',
      }),
      boss({
        weekStart: '2026-11-02',
        damage: 10,
        defeatedAt: '2026-11-05T10:00:00.000Z',
        familyReward: null,
      }),
      boss({ familyReward: 'Ej vunnen än' }),
    )
    render(<BossTab />)
    const list = screen.getByRole('list')
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Dammråttekungen')
    expect(rows[0]).toHaveTextContent('Veckan 9–15 november')
    expect(rows[0]).toHaveTextContent('Glass')
    expect(rows[1]).toHaveTextContent('Lerklumpen')
    expect(rows[1]).toHaveTextContent('Veckan 16–22 november')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Markera som utdelad: Lerklumpen, Veckan 16–22 november',
      }),
    )
    expect(getBoss('2026-11-16').rewardGiven).toBe(true)
    expect(getBoss('2026-11-09').rewardGiven).toBe(false)
    expect(
      within(screen.getByRole('list')).getAllByRole('listitem'),
    ).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /Markera som utdelad/ }))
    expect(getBoss('2026-11-09').rewardGiven).toBe(true)
    expect(
      screen.getByText('Inga belöningar väntar på att delas ut.'),
    ).toBeInTheDocument()
  })

  it('does not show per-child contributions', () => {
    seedChore()
    setBosses(boss({ damage: 3 }))
    render(<BossTab />)
    expect(screen.queryByText(/Kim/)).toBeNull()
  })
})
