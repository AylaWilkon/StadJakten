import { StrictMode } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { resetClock, setClock } from '../../lib/clock'
import { DEFAULT_PUZZLES } from '../../lib/puzzles/daily'
import { useGameStore } from '../../lib/store'
import type { Child, WeeklyBoss } from '../../lib/types'
import { say, sayOneOf, sayText, stopVoice } from '../../lib/voice'
import { LINES } from '../../lib/voice/lines'
import { playSound } from '../../lib/sound'
import { useNav } from '../app/navigation'
import { BossScreen } from './BossScreen'

vi.mock('../../lib/voice', async (orig) => {
  const m = await orig<typeof import('../../lib/voice')>()
  return {
    ...m,
    say: vi.fn(),
    sayOneOf: vi.fn(),
    sayText: vi.fn(),
    stopVoice: vi.fn(),
    unlockVoice: vi.fn(),
  }
})
vi.mock('../../lib/sound', async (orig) => {
  const m = await orig<typeof import('../../lib/sound')>()
  return { ...m, playSound: vi.fn(), unlockAudio: vi.fn() }
})

const WS = '2026-11-23' // Monday
const NEXT_WS = '2026-11-30'
const at = (y: number, m: number, d: number, h = 12) =>
  setClock(() => new Date(y, m - 1, d, h, 0))

const kid = (id: string, name: string, treats = 0): Child => ({
  puzzles: DEFAULT_PUZZLES,
  id,
  name,
  color: '#ff6b6b',
  pet: {
    species: 'dammis',
    name: `${name}s monster`,
    color: '#4dabf7',
    treatsEaten: treats,
    treatsInPocket: 0,
    lastFedOn: null,
    unlockedItems: [],
    equippedItems: [],
  },
  badges: [],
  lastBonusOn: null,
  createdAt: '2026-01-01T00:00:00.000Z',
})

const boss = (patch: Partial<WeeklyBoss> = {}): WeeklyBoss => ({
  weekStart: WS,
  bossId: 'smulfursten',
  maxHp: 30,
  damage: 0,
  hpMode: 'auto',
  familyReward: null,
  rewardGiven: false,
  defeatedAt: null,
  chestChildIds: [],
  charges: {},
  ...patch,
})
const defeated = (patch: Partial<WeeklyBoss> = {}) =>
  boss({ damage: 30, defeatedAt: '2026-11-25T10:00:00.000Z', ...patch })

function seed(
  bosses: WeeklyBoss[],
  children = [kid('a', 'Alma'), kid('b', 'Bo')],
) {
  useGameStore.setState({
    children,
    bosses,
    chores: [],
    completions: [],
    settings: { pin: null, soundOn: true, speechOn: true, voiceUri: null },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  at(2026, 11, 25) // Wednesday
  useNav.setState({ screen: { name: 'who' } })
  seed([])
})

afterEach(() => {
  vi.useRealTimers()
  resetClock()
  localStorage.clear()
})

const renderScreen = (childId = 'a') => render(<BossScreen childId={childId} />)
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('BossScreen: the boss and the hearts', () => {
  it('shows the boss name as title and the hearts as one progressbar', () => {
    seed([boss({ damage: 18 })])
    renderScreen()
    expect(
      screen.getByRole('heading', { name: 'Smulfursten' }),
    ).toBeInTheDocument()
    const bar = screen.getByRole('progressbar', { name: 'Hjärtan kvar' })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '30')
    expect(bar).toHaveAttribute('aria-valuenow', '12')
    expect(bar).toHaveAttribute('aria-valuetext', '12 av 30 hjärtan kvar')
  })

  it.each([
    [0, 'retsam'],
    [14, 'retsam'],
    [15, 'förvånad'],
    [22, 'förvånad'],
    [23, 'full av bubblor'],
  ])('with %i damage the art is %s', (damage, label) => {
    seed([boss({ damage })])
    renderScreen()
    expect(
      screen.getByRole('img', { name: `Smulfursten, ${label}` }),
    ).toBeInTheDocument()
  })

  it('shows the cleaned boss when defeated', () => {
    seed([defeated()])
    renderScreen()
    expect(
      screen.getByRole('img', { name: 'Smulfursten, ren och glad' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('handles maxHp 1 and 999', () => {
    seed([boss({ maxHp: 1 })])
    const { unmount } = renderScreen()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '1 av 1 hjärta kvar',
    )
    unmount()
    seed([boss({ maxHp: 999, damage: 500 })])
    renderScreen()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuetext',
      '499 av 999 hjärtan kvar',
    )
  })

  it('tapping the boss wobbles it and changes nothing in the store', () => {
    seed([boss({ damage: 3 })])
    const { container } = renderScreen()
    const before = JSON.stringify(useGameStore.getState())
    fireEvent.click(screen.getByRole('button', { name: 'Smulfursten' }))
    expect(playSound).toHaveBeenCalledWith('hit')
    expect(container.querySelector('.boss-hit')).not.toBeNull()
    expect(JSON.stringify(useGameStore.getState())).toBe(before)
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '27',
    )
  })

  it('repeated taps do not pile up timers, and the wobble ends', () => {
    vi.useFakeTimers()
    seed([boss()])
    const { container } = renderScreen()
    const button = screen.getByRole('button', { name: 'Smulfursten' })
    fireEvent.click(button)
    const one = vi.getTimerCount()
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.click(button)
    expect(vi.getTimerCount()).toBe(one)
    advance(1000)
    expect(container.querySelector('.boss-hit')).toBeNull()
  })
})

describe('BossScreen: the family', () => {
  it.each([1, 2, 5])('shows every pet together (%i children)', (n) => {
    const kids = Array.from({ length: n }, (_, i) =>
      kid(`k${i}`, `Barn${i}`, i * 20),
    )
    seed([boss()], kids)
    const { container } = renderScreen('k0')
    expect(container.querySelectorAll('.bossview-pet')).toHaveLength(n)
  })

  it('shows nothing about who contributed', () => {
    seed([boss({ damage: 10 })], [kid('a', 'Alma'), kid('b', 'Bo')])
    const { container } = renderScreen()
    expect(container.textContent).not.toMatch(/Alma|Bo\b/)
    expect(container.innerHTML).not.toMatch(/Alma|Bo\b/)
    expect(container.textContent).not.toMatch(/bidrag|mest|flest/i)
  })

  it('renders nothing for a child that does not exist', () => {
    seed([boss()])
    const { container } = renderScreen('gone')
    expect(container).toBeEmptyDOMElement()
  })
})

describe('BossScreen: rewards', () => {
  it('shows the reward as something to look forward to', () => {
    seed([boss({ familyReward: 'Glass på lördag' })])
    renderScreen()
    expect(screen.getByText('Att se fram emot')).toBeInTheDocument()
    expect(screen.getByText('Glass på lördag')).toBeInTheDocument()
    expect(screen.queryByText('Ni har vunnit!')).toBeNull()
    fireEvent.click(
      screen.getByRole('button', { name: 'Läs upp: Glass på lördag' }),
    )
    expect(sayText).toHaveBeenCalledWith('Glass på lördag')
  })

  it('says "Ni har vunnit!" after the win', () => {
    seed([defeated({ familyReward: 'Glass på lördag' })])
    renderScreen()
    expect(screen.getByText('Ni har vunnit!')).toBeInTheDocument()
    expect(screen.getByText('Glass på lördag')).toBeInTheDocument()
    expect(screen.queryByText('Att se fram emot')).toBeNull()
  })

  it('handles a 60 character reward', () => {
    const long = 'x'.repeat(60)
    seed([boss({ familyReward: long })])
    renderScreen()
    expect(screen.getByText(long)).toBeInTheDocument()
  })

  it('shows older rewards that have not been handed out', () => {
    seed([
      defeated({ weekStart: '2026-11-16', familyReward: 'Bio' }),
      defeated({
        weekStart: '2026-11-09',
        familyReward: 'Utflykt',
        rewardGiven: true,
      }),
      boss({ familyReward: 'Glass' }),
    ])
    renderScreen()
    expect(screen.getByText('Bio')).toBeInTheDocument()
    expect(screen.queryByText('Utflykt')).toBeNull()
    expect(screen.getByText('Glass')).toBeInTheDocument()
  })

  it('does not show the current win twice', () => {
    seed([defeated({ familyReward: 'Glass' })])
    renderScreen()
    expect(screen.getAllByText('Glass')).toHaveLength(1)
  })

  it('shows older rewards even when there is no boss this week', () => {
    seed([defeated({ weekStart: '2026-11-16', familyReward: 'Bio' })])
    renderScreen()
    expect(screen.getByText('Bio')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Vinden' })).toBeInTheDocument()
  })
})

describe('BossScreen: days left', () => {
  const label = (name: string) => screen.getByRole('img', { name })

  it('Monday', () => {
    at(2026, 11, 23)
    seed([boss()])
    const { container } = renderScreen()
    expect(label('7 dagar kvar, idag är en av dem')).toBeInTheDocument()
    expect(container.querySelectorAll('.bossview-day-passed')).toHaveLength(0)
    expect(container.querySelectorAll('.bossview-day-today')).toHaveLength(1)
  })

  it('Wednesday', () => {
    seed([boss()])
    const { container } = renderScreen()
    expect(label('5 dagar kvar, idag är en av dem')).toBeInTheDocument()
    expect(container.querySelectorAll('.bossview-day-passed')).toHaveLength(2)
    expect(container.querySelectorAll('.bossview-day-coming')).toHaveLength(4)
  })

  it('Sunday', () => {
    at(2026, 11, 29)
    seed([boss()])
    renderScreen()
    expect(label('Sista dagen')).toBeInTheDocument()
  })

  it('is hidden once the boss is defeated and when there is no boss', () => {
    seed([defeated()])
    const { container, unmount } = renderScreen()
    expect(container.querySelector('.bossview-days')).toBeNull()
    unmount()
    seed([])
    const again = renderScreen()
    expect(again.container.querySelector('.bossview-days')).toBeNull()
  })
})

describe('BossScreen: what is said', () => {
  it('shows the intro and reads the very same text', () => {
    seed([boss()])
    renderScreen()
    const text = LINES['boss.intro.smulfursten']
    expect(screen.getByText(text)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `Läs upp: ${text}` }))
    expect(say).toHaveBeenCalledWith('boss.intro.smulfursten')
  })

  it.each([
    ['half', boss({ damage: 15 }), 'boss.half'],
    ['almost', boss({ damage: 24 }), 'boss.almost'],
    ['after', defeated(), 'boss.after'],
    ['won', defeated({ chestChildIds: ['a'] }), 'boss.won'],
    ['none', null, 'boss.none'],
  ] as const)('%s', (_n, b, id) => {
    seed(b ? [b] : [])
    renderScreen()
    expect(screen.getByText(LINES[id])).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: `Läs upp: ${LINES[id]}` }),
    )
    expect(say).toHaveBeenCalledWith(id)
  })

  it('shows two lines when last week hid', () => {
    seed([boss({ weekStart: '2026-11-16', damage: 4 }), boss()])
    renderScreen()
    expect(screen.getByText(LINES['boss.hid'])).toBeInTheDocument()
    expect(
      screen.getByText(LINES['boss.intro.smulfursten']),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', {
        name: `Läs upp: ${LINES['boss.intro.smulfursten']}`,
      }),
    )
    expect(say).toHaveBeenCalledWith('boss.intro.smulfursten')
  })

  const spoken = () =>
    vi.mocked(say).mock.calls.length +
    vi.mocked(sayOneOf).mock.calls.length +
    vi.mocked(sayText).mock.calls.length

  it.each([false, true])(
    'says nothing by itself, not when it opens or changes (StrictMode: %s)',
    (strict) => {
      vi.useFakeTimers()
      seed([boss()])
      const ui = <BossScreen childId="a" />
      const { rerender } = render(strict ? <StrictMode>{ui}</StrictMode> : ui)
      advance(10_000)
      expect(spoken()).toBe(0)
      rerender(strict ? <StrictMode>{ui}</StrictMode> : ui)
      act(() => {
        useGameStore.setState({ bosses: [boss({ damage: 20 })] })
      })
      fireEvent.click(screen.getByRole('button', { name: 'Smulfursten' }))
      advance(10_000)
      expect(spoken()).toBe(0)
    },
  )

  it.each([
    ['intro', [boss()]],
    ['hid', [boss({ weekStart: '2026-11-16', damage: 4 }), boss()]],
    ['won', [defeated({ chestChildIds: ['a'], familyReward: 'Glass' })]],
    ['after', [defeated()]],
    ['none', []],
    [
      'old reward',
      [defeated({ weekStart: '2026-11-16', familyReward: 'Bio' }), boss()],
    ],
  ])('every listen button says the text it sits beside (%s)', (_n, bosses) => {
    seed(bosses)
    const { container } = renderScreen()
    const buttons = Array.from(
      container.querySelectorAll<HTMLElement>('.speak-button'),
    )
    expect(buttons.length).toBeGreaterThan(0)
    // The note about the week has its own button, so the top bar has none.
    expect(
      container.querySelectorAll('.screen-bar .speak-button'),
    ).toHaveLength(0)
    for (const b of buttons) {
      const text = (b.getAttribute('aria-label') ?? '').replace(
        /^Läs upp: /,
        '',
      )
      vi.mocked(say).mockClear()
      vi.mocked(sayText).mockClear()
      fireEvent.click(b)
      const said = vi.mocked(say).mock.calls[0]
        ? LINES[vi.mocked(say).mock.calls[0][0]]
        : vi.mocked(sayText).mock.calls[0]?.[0]
      expect(said).toBe(text)
      expect(container.textContent).toContain(text)
    }
  })

  it('has one listen button per line and no repeats', () => {
    seed([boss({ weekStart: '2026-11-16', damage: 4 }), boss()])
    const { container } = renderScreen()
    expect(container.querySelectorAll('.speak-button')).toHaveLength(2)
  })

  it('stops the voice when leaving', () => {
    seed([boss()])
    const { unmount } = renderScreen()
    vi.mocked(stopVoice).mockClear()
    unmount()
    expect(stopVoice).toHaveBeenCalled()
  })
})

describe('BossScreen: navigation and chest', () => {
  it('goes to the chores and to the room', () => {
    seed([boss()])
    renderScreen()
    fireEvent.click(screen.getByRole('button', { name: 'Mina uppdrag' }))
    expect(useNav.getState().screen).toEqual({ name: 'chores', childId: 'a' })
    fireEvent.click(screen.getByRole('button', { name: 'Till mitt rum' }))
    expect(useNav.getState().screen).toEqual({ name: 'pet', childId: 'a' })
  })

  it('swaps the door for a chest only for the child that has one', () => {
    seed([defeated({ chestChildIds: ['a'] })])
    const mine = renderScreen('a')
    const button = screen.getByRole('button', {
      name: 'Till mitt rum, en skattkista väntar',
    })
    expect(button).toHaveTextContent('Till mitt rum')
    expect(button.querySelectorAll('.bossview-chest-icon')).toHaveLength(1)
    // The chest replaces the door: exactly one icon on the button.
    expect(button.querySelectorAll('svg')).toHaveLength(1)
    // The chest is opened in the room, so this screen says nothing about tapping it.
    expect(screen.queryByText(LINES['chest.ready'])).toBeNull()
    fireEvent.click(button)
    expect(useNav.getState().screen).toEqual({ name: 'pet', childId: 'a' })
    mine.unmount()
    const other = renderScreen('b')
    expect(screen.getByRole('button', { name: 'Till mitt rum' })).toBeVisible()
    expect(other.container.querySelector('.bossview-chest-icon')).toBeNull()
    expect(screen.getByText(LINES['boss.after'])).toBeInTheDocument()
  })

  it('has no heart meter after the win, and every pet is happy', () => {
    seed(
      [defeated()],
      [kid('a', 'Alma', 40), kid('b', 'Bo', 60), kid('c', 'Cleo', 90)],
    )
    renderScreen()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getAllByRole('img', { name: /steg .*, glad$/ })).toHaveLength(
      3,
    )
    expect(
      screen.queryAllByRole('img', { name: /hungrig|sover/ }),
    ).toHaveLength(0)
  })

  it('keeps the heart meter and the real moods before the win', () => {
    seed([boss({ damage: 3 })], [kid('a', 'Alma', 40), kid('b', 'Bo', 60)])
    renderScreen()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /, hungrig$/ })).toHaveLength(2)
  })

  it('draws several soap bubbles per pet', () => {
    seed([boss()])
    const { container } = renderScreen()
    expect(container.querySelectorAll('.bossview-bubble')).toHaveLength(8)
  })
})

describe('BossScreen: the week changes while open', () => {
  it('moves on from Sunday to a new boss without crashing', () => {
    vi.useFakeTimers()
    at(2026, 11, 29, 23)
    seed([
      boss(),
      boss({ weekStart: NEXT_WS, bossId: 'strumptrollet', maxHp: 20 }),
    ])
    renderScreen()
    advance(1000)
    expect(
      screen.getByRole('heading', { name: 'Smulfursten' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Sista dagen' })).toBeInTheDocument()

    at(2026, 11, 30, 0)
    advance(30_000)
    expect(
      screen.getByRole('heading', { name: 'Strumptrollet' }),
    ).toBeInTheDocument()
    expect(screen.getByText(LINES['boss.hid'])).toBeInTheDocument()
    expect(
      screen.getByText(LINES['boss.intro.strumptrollet']),
    ).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuemax',
      '20',
    )
    expect(
      screen.getByRole('img', { name: '7 dagar kvar, idag är en av dem' }),
    ).toBeInTheDocument()
    expect(say).not.toHaveBeenCalled()
  })

  it('shows the quiet attic when the new week has no boss yet', () => {
    vi.useFakeTimers()
    at(2026, 11, 29, 23)
    seed([boss()])
    renderScreen()
    at(2026, 11, 30, 0)
    advance(30_000)
    expect(screen.getByRole('heading', { name: 'Vinden' })).toBeInTheDocument()
    expect(screen.getByText(LINES['boss.none'])).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})

describe('BossScreen: no emoji', () => {
  it.each([
    ['intro', [boss({ familyReward: 'Glass på lördag' })]],
    ['won', [defeated({ chestChildIds: ['a'], familyReward: 'Bio' })]],
    ['none', []],
  ])('%s', (_n, bosses) => {
    seed(bosses)
    const { container } = renderScreen()
    expect(container.innerHTML).not.toMatch(/\p{Extended_Pictographic}/u)
  })
})

describe('BossScreen: the monster blows bubbles', () => {
  const petButton = () =>
    screen.queryByRole('button', { name: 'Blås en bubbla på Smulfursten' })
  const bar = () => screen.getByRole('progressbar', { name: 'Hjärtan kvar' })

  it('makes only the own monster a button, with the bubbles on a badge', () => {
    seed([boss({ damage: 10, charges: { a: 3, b: 5 } })])
    renderScreen('a')
    const btn = petButton()!
    expect(btn).toBeInTheDocument()
    expect(btn).toHaveTextContent('3')
    // The other child's monster is not interactive: exactly one such button.
    expect(
      screen.getAllByRole('button', { name: /^Blås en bubbla/ }),
    ).toHaveLength(1)
  })

  it('removes one heart and one bubble per tap', () => {
    seed([boss({ damage: 10, charges: { a: 3 } })])
    renderScreen('a')
    expect(bar()).toHaveAttribute('aria-valuenow', '20')
    fireEvent.click(petButton()!)
    expect(bar()).toHaveAttribute('aria-valuenow', '19')
    expect(petButton()).toHaveTextContent('2')
    expect(playSound).toHaveBeenCalledWith('hit')
    expect(useGameStore.getState().bosses[0]).toMatchObject({
      damage: 11,
      charges: { a: 2 },
    })
    fireEvent.click(petButton()!)
    fireEvent.click(petButton()!)
    expect(bar()).toHaveAttribute('aria-valuenow', '17')
    expect(petButton()).toHaveTextContent('0')
    expect(document.querySelectorAll('.bossview-shot').length).toBeGreaterThan(
      0,
    )
  })

  it('one flying bubble per tap, gone after a moment', () => {
    vi.useFakeTimers()
    seed([boss({ charges: { a: 3 } })])
    renderScreen('a')
    fireEvent.click(petButton()!)
    fireEvent.click(petButton()!)
    expect(document.querySelectorAll('.bossview-shot')).toHaveLength(2)
    advance(600)
    expect(document.querySelectorAll('.bossview-shot')).toHaveLength(0)
  })

  it('does nothing but wiggle with no bubbles', () => {
    seed([boss({ damage: 10 })])
    renderScreen('a')
    const before = useGameStore.getState().bosses
    fireEvent.click(petButton()!)
    expect(useGameStore.getState().bosses).toBe(before)
    expect(bar()).toHaveAttribute('aria-valuenow', '20')
    expect(playSound).not.toHaveBeenCalled()
  })

  it('says the monster is full, then asks for more chores when it is empty', () => {
    seed([boss({ damage: 10, charges: { a: 1 } })])
    renderScreen('a')
    expect(screen.getByText(LINES['boss.charged'])).toBeInTheDocument()
    fireEvent.click(petButton()!)
    expect(screen.queryByText(LINES['boss.charged'])).toBeNull()
    expect(screen.getByText(LINES['boss.recharge'])).toBeInTheDocument()
  })

  it('the last bubble shows the party, then the defeated attic with a chest', () => {
    seed([
      boss({
        maxHp: 2,
        damage: 1,
        charges: { a: 4, b: 1 },
        familyReward: 'Glass',
      }),
    ])
    renderScreen('a')
    fireEvent.click(petButton()!)
    const dialog = screen.getByRole('dialog', { name: 'Vinden är ren' })
    expect(dialog).toHaveTextContent(LINES['boss.won'])
    expect(dialog).toHaveTextContent('Glass')
    expect(playSound).toHaveBeenCalledWith('victory')
    expect(useGameStore.getState().bosses[0]).toMatchObject({
      damage: 2,
      chestChildIds: ['a', 'b'],
      charges: {},
    })
    fireEvent.click(screen.getByText('Juhu!'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(petButton()).toBeNull()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.getByText(LINES['boss.won'])).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Till mitt rum, en skattkista väntar',
      }),
    ).toBeInTheDocument()
  })

  it('Till mitt rum in the party goes to the room', () => {
    seed([boss({ maxHp: 1, charges: { a: 1 } })])
    renderScreen('a')
    fireEvent.click(petButton()!)
    fireEvent.click(
      within(screen.getByRole('dialog')).getByText('Till mitt rum'),
    )
    expect(useNav.getState().screen).toEqual({ name: 'pet', childId: 'a' })
  })

  it('has no monster button without a boss or when it is defeated', () => {
    renderScreen('a')
    expect(screen.queryByRole('button', { name: /^Blås en bubbla/ })).toBeNull()
  })

  it('has no monster button when the boss is defeated', () => {
    seed([defeated({ chestChildIds: ['a'] })])
    renderScreen('a')
    expect(screen.queryByRole('button', { name: /^Blås en bubbla/ })).toBeNull()
  })
})
