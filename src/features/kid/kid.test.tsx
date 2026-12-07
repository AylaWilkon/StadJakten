import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { StrictMode, type ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetClock, setClock } from '../../lib/clock'
import { DEFAULT_PUZZLES, getDailyPuzzles } from '../../lib/puzzles/daily'
import { playPetSound, playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import type { Child, Chore, PuzzleSettings, WeeklyBoss } from '../../lib/types'
import { lineText, say, sayOneOf, sayText, stopVoice } from '../../lib/voice'
import { LINES, type LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { ChoresScreen } from './ChoresScreen'
import { PetScreen } from './PetScreen'
import { WhoAreYou } from './WhoAreYou'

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
const WEEK = '2025-06-02' // the Monday of the test clock's week

// Most tests don't want envelopes on the line.
const PUZZLES_OFF: PuzzleSettings = {
  ...DEFAULT_PUZZLES,
  math: false,
  quiz: false,
}

function makeChild(
  over: Partial<Child['pet']> = {},
  id = 'k1',
  name = 'Alma',
  puzzles: PuzzleSettings = PUZZLES_OFF,
): Child {
  return {
    puzzles,
    id,
    name,
    color: '#ff6b6b',
    pet: {
      species: 'dammis',
      name: 'Blubb',
      color: '#ff6b6b',
      treatsEaten: 0,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
      ...over,
    },
    badges: [],
    lastBonusOn: null,
    createdAt: '2025-01-01T00:00:00.000Z',
  }
}

function makeChore(
  id: string,
  title: string,
  size: 1 | 2 | 3 = 2,
  schedule: Chore['schedule'] = { kind: 'daily' },
): Chore {
  return {
    id,
    icon: '🧹',
    title,
    childIds: ['k1'],
    size,
    schedule,
    requiresApproval: false,
    archived: false,
  }
}

function makeBoss(over: Partial<WeeklyBoss> = {}): WeeklyBoss {
  return {
    weekStart: WEEK,
    bossId: 'smulfursten',
    maxHp: 10,
    damage: 0,
    hpMode: 'manual',
    familyReward: null,
    rewardGiven: false,
    defeatedAt: null,
    chestChildIds: [],
    charges: {},
    ...over,
  }
}

function seed(
  child: Child | Child[],
  chores: Chore[] = [],
  bosses: WeeklyBoss[] = [],
) {
  useGameStore.setState({
    children: Array.isArray(child) ? child : [child],
    chores,
    completions: [],
    puzzleResults: [],
    bosses,
    settings: { pin: '1234', soundOn: true, speechOn: true, voiceUri: null },
  })
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PRAISE_IDS = [1, 2, 3, 4, 5].map((n) => `praise.${n}` as LineId)
const PRAISE_RE = new RegExp(
  PRAISE_IDS.map((id) => escapeRe(LINES[id])).join('|'),
)
/** Which of the five general praise lines is on screen (null: none). */
const shownPraise = (): LineId | null =>
  PRAISE_IDS.find((id) => screen.queryByText(LINES[id]) !== null) ?? null

const pocket = () => useGameStore.getState().children[0].pet.treatsInPocket
const soundCalls = () => vi.mocked(playSound).mock.calls.map((c) => c[0])
const voiceCalls = () =>
  vi.mocked(say).mock.calls.length +
  vi.mocked(sayOneOf).mock.calls.length +
  vi.mocked(sayText).mock.calls.length

function noEmoji() {
  expect(document.body.textContent ?? '').not.toMatch(EMOJI)
  for (const el of Array.from(document.body.querySelectorAll('[aria-label]'))) {
    expect(el.getAttribute('aria-label')).not.toMatch(EMOJI)
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  setClock(() => new Date(2025, 5, 4, 12, 0, 0))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  useGameStore.getState().resetAll()
  resetClock()
  useNav.setState({ screen: { name: 'who' } })
})

describe('WhoAreYou', () => {
  it('shows a door per child and opens the room after the greeting', () => {
    seed(makeChild({ treatsInPocket: 3 }))
    render(<WhoAreYou />)
    expect(screen.getByText('Alma')).toBeInTheDocument()
    expect(screen.getByLabelText('3 godis')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Alma'))
    expect(unlockAudio).toHaveBeenCalled()
    expect(playSound).toHaveBeenCalledWith('tap')
    // the door greets with a sound, never with a voice
    expect(voiceCalls()).toBe(0)
    expect(useNav.getState().screen).toEqual({ name: 'pet', childId: 'k1' })
  })

  it.each([
    ['happy', '2025-06-04', 'happy'],
    ['hungry', '2025-06-03', 'hungry'],
    ['sleeping', '2025-06-01', 'sleepy'],
    ['never fed', null, 'hungry'],
  ] as const)(
    'plays the %s sound of the species for a hatched pet',
    (_n, lastFedOn, feeling) => {
      seed(makeChild({ treatsEaten: 5, lastFedOn }))
      render(<WhoAreYou />)
      fireEvent.click(screen.getByText('Alma'))
      expect(playPetSound).toHaveBeenCalledWith('dammis', feeling)
      expect(playSound).not.toHaveBeenCalledWith('tap')
    },
  )

  it('shows a chest on the door only when one waits', () => {
    seed(makeChild())
    const { unmount } = render(<WhoAreYou />)
    expect(screen.queryByLabelText('Skattkista väntar')).not.toBeInTheDocument()
    unmount()
    seed(makeChild(), [], [makeBoss({ chestChildIds: ['k1'] })])
    render(<WhoAreYou />)
    expect(screen.getByLabelText('Skattkista väntar')).toBeInTheDocument()
  })

  it('reads the prompt aloud and opens parent mode with the key', () => {
    seed(makeChild())
    render(<WhoAreYou />)
    fireEvent.click(screen.getByLabelText(`Läs upp: ${lineText('who.prompt')}`))
    expect(say).toHaveBeenCalledWith('who.prompt')
    fireEvent.click(screen.getByLabelText('Föräldraläge'))
    expect(useNav.getState().screen).toEqual({ name: 'parent' })
  })
})

describe('ChoresScreen', () => {
  it('shows the all-done banner and a stamped, disabled tag', () => {
    seed(makeChild(), [makeChore('c1', 'Diska')])
    useGameStore.getState().completeChore('k1', 'c1')
    render(<ChoresScreen childId="k1" />)
    expect(screen.getByRole('button', { name: /Diska.*klart/ })).toBeDisabled()
    expect(screen.getByText(lineText('chores.allDone.banner'))).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(playSound).not.toHaveBeenCalledWith('allDone')
  })

  it('reads the how-line of a library chore, and only when listen is pressed', () => {
    seed(makeChild(), [
      makeChore('c1', 'Bädda sängen', 1),
      makeChore('c2', 'Diska'),
    ])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByLabelText('Läs upp: Bädda sängen'))
    expect(say).toHaveBeenCalledWith('chore.badda-sangen.how')
    expect(sayText).not.toHaveBeenCalled()
    vi.clearAllMocks()
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    expect(unlockAudio).toHaveBeenCalled()
    expect(playSound).toHaveBeenCalledWith('done')
    expect(voiceCalls()).toBe(0)
  })

  it('reads a custom chore with the device voice', () => {
    seed(makeChild(), [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByLabelText('Läs upp: Diska'))
    expect(sayText).toHaveBeenCalledWith('Diska')
    expect(say).not.toHaveBeenCalled()
  })

  it('says nothing by itself for a completion, however long we wait', () => {
    vi.useFakeTimers()
    seed(makeChild(), [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(voiceCalls()).toBe(0)
  })

  it('shows the all-done party once, with the bonus in the pocket', () => {
    vi.useFakeTimers()
    seed(makeChild(), [makeChore('c1', 'Diska')])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    expect(playSound).toHaveBeenCalledWith('done')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(voiceCalls()).toBe(0)
    act(() => {
      vi.advanceTimersByTime(800)
    })
    const dialog = screen.getByRole('dialog', { name: 'Allt klart idag' })
    expect(
      within(dialog).getByText(lineText('chores.allDone.party')),
    ).toBeInTheDocument()
    expect(playSound).toHaveBeenCalledWith('allDone')
    // the party is quiet until someone listens, and there is no praise note
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(voiceCalls()).toBe(0)
    expect(screen.queryByRole('button', { name: 'Stäng' })).toBeNull()
    fireEvent.click(
      within(dialog).getByLabelText(
        `Läs upp: ${lineText('chores.allDone.party')}`,
      ),
    )
    expect(say).toHaveBeenCalledTimes(1)
    expect(say).toHaveBeenCalledWith('chores.allDone.party')
    expect(pocket()).toBe(3)
    fireEvent.click(screen.getByText('Juhu!'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(soundCalls().filter((s) => s === 'allDone')).toHaveLength(1)
  })

  it('unmounting before the party appears is safe and keeps the bonus', () => {
    vi.useFakeTimers()
    seed(makeChild(), [makeChore('c1', 'Diska')], [makeBoss({ maxHp: 1 })])
    const { unmount } = render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    unmount()
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(soundCalls()).toEqual(['done'])
    expect(voiceCalls()).toBe(0)
    expect(pocket()).toBe(3)
  })

  it('shows what the empty line says when there are no chores', () => {
    seed(makeChild())
    render(<ChoresScreen childId="k1" />)
    expect(screen.getByText(lineText('chores.empty'))).toBeInTheDocument()
    fireEvent.click(
      screen.getByLabelText(`Läs upp: ${lineText('chores.empty')}`),
    )
    expect(say).toHaveBeenCalledWith('chores.empty')
  })

  it('reads the prompt when chores hang on the line', () => {
    seed(makeChild(), [makeChore('c1', 'Diska')])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(
      screen.getByLabelText(`Läs upp: ${lineText('chores.prompt')}`),
    )
    expect(say).toHaveBeenCalledWith('chores.prompt')
  })

  it('shows the new day chores when the day changes while open', () => {
    vi.useFakeTimers()
    const wed = makeChore('c1', 'Diska', 2, { kind: 'weekdays', days: [3] })
    const thu = makeChore('c2', 'Damma', 2, { kind: 'weekdays', days: [4] })
    seed(makeChild(), [wed, thu])
    render(<ChoresScreen childId="k1" />)
    expect(screen.getByRole('button', { name: /^Diska/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Damma/ })).toBeNull()
    setClock(() => new Date(2025, 5, 5, 7, 0, 0))
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(screen.getByRole('button', { name: /^Damma/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Diska/ })).toBeNull()
  })

  it('goes to the pet room and the attic, stopping the voice first', () => {
    seed(makeChild({ treatsInPocket: 2 }), [makeChore('c1', 'Diska')])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /Mata Blubb/ }))
    expect(stopVoice).toHaveBeenCalled()
    expect(useNav.getState().screen).toEqual({ name: 'pet', childId: 'k1' })
    fireEvent.click(screen.getByRole('button', { name: 'Vinden' }))
    expect(useNav.getState().screen).toEqual({ name: 'boss', childId: 'k1' })
  })

  describe('the boss', () => {
    it('puts the new bubbles in the praise note, plays no hit, and is quiet', () => {
      vi.useFakeTimers()
      seed(
        makeChild(),
        [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')],
        [makeBoss()],
      )
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      act(() => {
        vi.advanceTimersByTime(300)
      })
      expect(soundCalls()).toEqual(['done'])
      // one note: the praise, with the boss and the bubbles the monster got
      const note = document.querySelector('.kid-praise') as HTMLElement
      expect(note).not.toBeNull()
      expect(within(note).getByText('+2')).toBeInTheDocument()
      expect(
        within(note).getByRole('img', { name: 'Ditt monster fick 2 bubblor' }),
      ).toBeInTheDocument()
      expect(
        within(note).getByRole('img', { name: /Smulfursten/ }),
      ).toBeInTheDocument()
      expect(within(note).getByText(PRAISE_RE)).toBeInTheDocument()
      expect(document.querySelectorAll('.kid-praise')).toHaveLength(1)
      // non-blocking and quiet
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(voiceCalls()).toBe(0)
      // the boss itself is untouched
      const boss = useGameStore.getState().bosses[0]
      expect(boss.damage).toBe(0)
      expect(boss.charges).toEqual({ k1: 2 })
    })

    it('a chore can no longer chase the boss away: no victory party', () => {
      vi.useFakeTimers()
      seed(
        makeChild(),
        [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')],
        [makeBoss({ maxHp: 1, familyReward: 'Glass på lördag' })],
      )
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(soundCalls()).not.toContain('victory')
      const boss = useGameStore.getState().bosses[0]
      expect(boss.defeatedAt).toBeNull()
      expect(boss.chestChildIds).toEqual([])
    })

    it('the all-done party still comes, and the bonus bubbles are counted', () => {
      vi.useFakeTimers()
      seed(makeChild(), [makeChore('c1', 'Diska')], [makeBoss({ maxHp: 10 })])
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      act(() => {
        vi.advanceTimersByTime(2500)
      })
      expect(
        screen.getByRole('dialog', { name: 'Allt klart idag' }),
      ).toBeTruthy()
      fireEvent.click(screen.getByText('Juhu!'))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(useGameStore.getState().bosses[0].charges).toEqual({ k1: 3 })
    })

    it('lights up the attic button with a count when the monster is ready', () => {
      seed(
        makeChild(),
        [makeChore('c1', 'Diska')],
        [makeBoss({ charges: { k1: 3 } })],
      )
      render(<ChoresScreen childId="k1" />)
      const btn = screen.getByRole('button', {
        name: 'Vinden, ditt monster är redo med 3 bubblor',
      })
      expect(btn).toHaveClass('kid-ready')
      expect(btn).toHaveTextContent('3')
      fireEvent.click(btn)
      expect(useNav.getState().screen).toEqual({ name: 'boss', childId: 'k1' })
    })

    it('says 1 bubbla for one, and is plain without bubbles or after the win', () => {
      seed(
        makeChild(),
        [makeChore('c1', 'Diska')],
        [makeBoss({ charges: { k1: 1 } })],
      )
      const { unmount } = render(<ChoresScreen childId="k1" />)
      expect(
        screen.getByRole('button', {
          name: 'Vinden, ditt monster är redo med 1 bubbla',
        }),
      ).toBeTruthy()
      unmount()
      for (const bosses of [
        [makeBoss({ charges: { k2: 5 } })],
        [makeBoss()],
        [makeBoss({ damage: 30, defeatedAt: 'x', charges: { k1: 2 } })],
        [],
      ]) {
        seed(makeChild(), [makeChore('c1', 'Diska')], bosses)
        const r = render(<ChoresScreen childId="k1" />)
        const btn = screen.getByRole('button', { name: 'Vinden' })
        expect(btn).not.toHaveClass('kid-ready')
        r.unmount()
      }
    })

    it('shows the same hint on the Vinden sign in the pet room', () => {
      seed(makeChild(), [], [makeBoss({ charges: { k1: 2 } })])
      render(<PetScreen childId="k1" />)
      const btn = screen.getByRole('button', {
        name: 'Vinden, ditt monster är redo med 2 bubblor',
      })
      expect(btn).toHaveClass('kid-ready')
      fireEvent.click(btn)
      expect(useNav.getState().screen).toEqual({ name: 'boss', childId: 'k1' })
    })
  })
})

describe('PetScreen', () => {
  const MOODS = [
    ['happy', { treatsEaten: 5, lastFedOn: '2025-06-04' }, 'heart', 'happy'],
    ['hungry', { treatsEaten: 5, lastFedOn: '2025-06-03' }, 'treat', 'hungry'],
    ['sleeping', { treatsEaten: 5, lastFedOn: '2025-06-01' }, 'moon', 'sleepy'],
  ] as const
  const LABEL = {
    happy: 'Monstret är glatt',
    hungry: 'Monstret vill ha godis',
    sleeping: 'Monstret sover',
  } as const

  it.each(MOODS)(
    'shows only a %s picture in the thought bubble, with a label',
    (mood, pet) => {
      seed(makeChild(pet))
      const { container } = render(<PetScreen childId="k1" />)
      const bubble = screen.getByRole('img', { name: LABEL[mood] })
      expect(bubble).toHaveClass('house-thought')
      // pictures only: no text inside the bubble
      expect(bubble.textContent).toBe('')
      expect(
        bubble.querySelectorAll('.house-thought-content svg'),
      ).toHaveLength(1)
      expect(container.querySelectorAll('.house-thought')).toHaveLength(1)
    },
  )

  it('has no thought bubble for the egg', () => {
    seed(makeChild({ treatsInPocket: 2 }))
    const { container } = render(<PetScreen childId="k1" />)
    expect(container.querySelector('.house-thought')).toBeNull()
    expect(screen.queryByRole('img', { name: /Monstret/ })).toBeNull()
  })

  it('draws different pictures for the three moods', () => {
    const html = MOODS.map(([, pet]) => {
      seed(makeChild(pet))
      const { container, unmount } = render(<PetScreen childId="k1" />)
      const art = container.querySelector('.house-thought-content')!.innerHTML
      unmount()
      return art
    })
    expect(new Set(html).size).toBe(3)
  })

  it.each([
    ['happy', { treatsEaten: 5, lastFedOn: '2025-06-04' }, 'pet.happy'],
    ['hungry', { treatsEaten: 5, lastFedOn: '2025-06-03' }, 'pet.hungry.empty'],
    [
      'hungry with treats',
      { treatsEaten: 5, lastFedOn: '2025-06-03', treatsInPocket: 1 },
      'pet.hungry.treats',
    ],
    [
      'sleeping',
      { treatsEaten: 5, lastFedOn: '2025-06-01' },
      'pet.sleeping.empty',
    ],
    ['egg', {}, 'pet.egg.empty'],
    ['egg with treats', { treatsInPocket: 2 }, 'pet.egg.treats'],
  ] as const)(
    'shows a narrator note when %s, and its listen button says the same line',
    (_n, pet, id) => {
      seed(makeChild(pet))
      const { container } = render(<PetScreen childId="k1" />)
      const note = container.querySelector('.kid-help') as HTMLElement
      expect(note).toHaveTextContent(lineText(id))
      // no speech tail: the note is not something the monster says
      expect(note.className).not.toMatch(/bubble/)
      expect(voiceCalls()).toBe(0)
      fireEvent.click(within(note).getByLabelText(`Läs upp: ${lineText(id)}`))
      expect(say).toHaveBeenCalledTimes(1)
      expect(say).toHaveBeenCalledWith(id)
      // exactly one listen button repeats this line (none in the top bar)
      expect(screen.getAllByLabelText(`Läs upp: ${lineText(id)}`)).toHaveLength(
        1,
      )
    },
  )

  it('never writes that the monster speaks', () => {
    for (const [, pet] of MOODS) {
      seed(makeChild({ ...pet, treatsInPocket: 1 }))
      const { unmount } = render(<PetScreen childId="k1" />)
      expect(document.body.textContent).not.toMatch(/\b(jag|mig|min|mitt)\b/i)
      unmount()
    }
    seed(makeChild())
    render(<PetScreen childId="k1" />)
    expect(document.body.textContent).not.toMatch(/\b(jag|mig|min|mitt)\b/i)
  })

  it.each(MOODS)('plays the %s sound when tapped', (_n, pet, _i, feeling) => {
    seed(makeChild(pet))
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Klappa Blubb' }))
    expect(playPetSound).toHaveBeenCalledWith('dammis', feeling)
    expect(playPetSound).toHaveBeenCalledTimes(1)
    expect(voiceCalls()).toBe(0)
  })

  it('plays the tap sound for the egg', () => {
    seed(makeChild())
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Klappa Blubb' }))
    expect(playSound).toHaveBeenCalledWith('tap')
    expect(playPetSound).not.toHaveBeenCalled()
    expect(voiceCalls()).toBe(0)
  })

  it('does not wake or move a sleeping pet, but it makes its sleepy sound', () => {
    seed(makeChild({ treatsEaten: 5, lastFedOn: '2025-06-01' }))
    render(<PetScreen childId="k1" />)
    const btn = screen.getByRole('button', { name: 'Klappa Blubb' })
    fireEvent.click(btn)
    expect(playPetSound).toHaveBeenCalledWith('dammis', 'sleepy')
    expect(btn).not.toHaveClass('kid-pet-jump')
    expect(btn).not.toHaveClass('kid-pet-wobble')
    expect(voiceCalls()).toBe(0)
    expect(useGameStore.getState().children[0].pet.lastFedOn).toBe('2025-06-01')
  })

  it('leaves for the chores and the attic, stopping the voice', () => {
    seed(makeChild())
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Mina uppdrag' }))
    expect(stopVoice).toHaveBeenCalled()
    expect(useNav.getState().screen).toEqual({ name: 'chores', childId: 'k1' })
    fireEvent.click(screen.getByRole('button', { name: 'Vinden' }))
    expect(useNav.getState().screen).toEqual({ name: 'boss', childId: 'k1' })
  })

  it('feeds by tap and shows the evolution overlay at the 3rd treat', () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    seed(makeChild({ treatsEaten: 2, treatsInPocket: 3 }))
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
    const pet = () => useGameStore.getState().children[0].pet
    expect(pet().treatsEaten).toBe(3)
    expect(pet().treatsInPocket).toBe(2)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(lineText('evolve.1'))).toBeInTheDocument()
    fireEvent.click(screen.getByText('Juhu!'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('animates the treat flying before feeding', () => {
    vi.useFakeTimers()
    seed(makeChild({ treatsEaten: 5, treatsInPocket: 2 }))
    render(<PetScreen childId="k1" />)
    const treat = screen.getAllByRole('button', { name: /Ge godis/ })[0]
    fireEvent.click(treat)
    // double tap while flying is ignored
    fireEvent.click(treat)
    expect(useGameStore.getState().children[0].pet.treatsEaten).toBe(5)
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(useGameStore.getState().children[0].pet.treatsEaten).toBe(6)
    expect(pocket()).toBe(1)
  })

  it('plays treat and chew sounds when feeding', () => {
    vi.useFakeTimers()
    seed(makeChild({ treatsEaten: 5, treatsInPocket: 2 }))
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
    expect(playSound).toHaveBeenCalledWith('treat')
    expect(playSound).not.toHaveBeenCalledWith('chew')
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(playSound).toHaveBeenCalledWith('chew')
  })

  it('feeds by dragging a treat onto the pet', () => {
    vi.useFakeTimers()
    seed(makeChild({ treatsEaten: 5, treatsInPocket: 2 }))
    render(<PetScreen childId="k1" />)
    const treat = screen.getAllByRole('button', { name: /Ge godis/ })[0]
    fireEvent.pointerDown(treat, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(treat, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerUp(treat, { clientX: 0, clientY: 0, pointerId: 1 })
    // jsdom has no layout: the pet's box is 0x0 at the origin
    expect(useGameStore.getState().children[0].pet.treatsEaten).toBe(6)
  })

  it.each([false, true])(
    'builds up, then reveals the new stage once (StrictMode: %s)',
    (strict) => {
      vi.useFakeTimers()
      seed(makeChild({ treatsEaten: 2, treatsInPocket: 3 }))
      const ui = <PetScreen childId="k1" />
      render(strict ? <StrictMode>{ui}</StrictMode> : ui)
      fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
      act(() => {
        vi.advanceTimersByTime(500 + 900 + 100)
      })
      // build-up: old stage shaking, not yet revealed
      expect(screen.getByRole('dialog')).toBeInTheDocument()
      expect(screen.queryByText('Juhu!')).not.toBeInTheDocument()
      expect(playSound).not.toHaveBeenCalledWith('evolve')
      act(() => {
        vi.advanceTimersByTime(1200)
      })
      expect(screen.getByText(lineText('evolve.1'))).toBeInTheDocument()
      expect(
        vi.mocked(playSound).mock.calls.filter((c) => c[0] === 'evolve'),
      ).toHaveLength(1)
      act(() => {
        vi.advanceTimersByTime(10_000)
      })
      expect(voiceCalls()).toBe(0)
      // what is said is what is shown, and only when listen is pressed
      fireEvent.click(screen.getByLabelText(`Läs upp: ${lineText('evolve.1')}`))
      expect(say).toHaveBeenCalledTimes(1)
      expect(say).toHaveBeenCalledWith('evolve.1')
      fireEvent.click(screen.getByText('Juhu!'))
      expect(stopVoice).toHaveBeenCalled()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      // busy is usable afterwards: another feed works
      fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
      act(() => {
        vi.advanceTimersByTime(600)
      })
      expect(useGameStore.getState().children[0].pet.treatsEaten).toBe(4)
    },
  )

  it.each([
    [11, 'evolve.2'],
    [34, 'evolve.3'],
    [79, 'evolve.4'],
  ] as const)(
    'says the evolve line for the new stage (%s treats eaten)',
    (eaten, id) => {
      vi.useFakeTimers()
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      seed(makeChild({ treatsEaten: eaten, treatsInPocket: 1 }))
      render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /Ge godis/ }))
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(screen.getByText(lineText(id))).toBeInTheDocument()
      expect(voiceCalls()).toBe(0)
      fireEvent.click(screen.getByLabelText(`Läs upp: ${lineText(id)}`))
      expect(say).toHaveBeenCalledWith(id)
    },
  )

  it('keeps showing the old stage, also on the ruler, until the reveal', () => {
    vi.useFakeTimers()
    seed(makeChild({ treatsEaten: 2, treatsInPocket: 1 }))
    render(<PetScreen childId="k1" />)
    const mark = (name: string) =>
      screen.getByText(name).closest('[data-state]') as HTMLElement
    fireEvent.click(screen.getByRole('button', { name: /Ge godis/ }))
    act(() => {
      vi.advanceTimersByTime(500 + 100)
    })
    // Saved as hatched, but still an egg on the ruler while chewing.
    expect(useGameStore.getState().children[0].pet.treatsEaten).toBe(3)
    expect(mark('Ägg')).toHaveAttribute('data-state', 'now')
    expect(mark('Bebis')).toHaveAttribute('data-state', 'next')
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
    act(() => {
      vi.advanceTimersByTime(900 + 1200)
    })
    expect(mark('Bebis')).toHaveAttribute('data-state', 'now')
    expect(screen.getByText(lineText('evolve.1'))).toBeInTheDocument()
  })

  it('stays silent when the evolution is closed early, and stops the voice', () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    seed(makeChild({ treatsEaten: 2, treatsInPocket: 3 }))
    render(<PetScreen childId="k1" />)
    fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    vi.mocked(stopVoice).mockClear()
    fireEvent.click(screen.getByText('Juhu!'))
    expect(stopVoice).toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(3000)
    })
    expect(voiceCalls()).toBe(0)
  })

  describe('the sound after eating', () => {
    const happyCalls = () =>
      vi.mocked(playPetSound).mock.calls.filter((c) => c[1] === 'happy').length

    it('plays the happy sound about 900ms after the chew starts', () => {
      vi.useFakeTimers()
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      seed(makeChild({ treatsEaten: 5, treatsInPocket: 2 }))
      render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
      expect(playSound).toHaveBeenCalledWith('chew')
      act(() => {
        vi.advanceTimersByTime(800)
      })
      expect(happyCalls()).toBe(0)
      act(() => {
        vi.advanceTimersByTime(150)
      })
      expect(playPetSound).toHaveBeenCalledWith('dammis', 'happy')
      expect(happyCalls()).toBe(1)
      expect(voiceCalls()).toBe(0)
    })

    it('plays the fanfare instead when the pet evolves', () => {
      vi.useFakeTimers()
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      seed(makeChild({ treatsEaten: 2, treatsInPocket: 3 }))
      render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(playSound).toHaveBeenCalledWith('evolve')
      expect(playPetSound).not.toHaveBeenCalled()
    })

    it('is cancelled when leaving the room', () => {
      vi.useFakeTimers()
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      seed(makeChild({ treatsEaten: 5, treatsInPocket: 2 }))
      const { unmount } = render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
      unmount()
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(playPetSound).not.toHaveBeenCalled()
    })
  })

  describe('chests', () => {
    const chestBoss = (weekStart = WEEK) =>
      makeBoss({
        weekStart,
        defeatedAt: '2025-06-03T10:00:00.000Z',
        chestChildIds: ['k1'],
      })

    it('shows no chest when none waits', () => {
      seed(makeChild({ treatsEaten: 5 }))
      render(<PetScreen childId="k1" />)
      expect(
        screen.queryByRole('button', { name: 'Öppna skattkistan' }),
      ).toBeNull()
    })

    it('opens once, gives three treats and disappears', () => {
      vi.useFakeTimers()
      seed(makeChild({ treatsEaten: 5 }), [], [chestBoss()])
      render(<PetScreen childId="k1" />)
      const chest = screen.getByRole('button', { name: 'Öppna skattkistan' })
      fireEvent.click(chest)
      fireEvent.click(chest) // double tap
      expect(pocket()).toBe(3)
      expect(soundCalls().filter((s) => s === 'chest')).toHaveLength(1)
      expect(screen.getByRole('dialog', { name: 'Skattkistan' })).toBeTruthy()
      expect(screen.getByText(lineText('chest.opened'))).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Öppna skattkistan' }),
      ).toBeNull()
      act(() => {
        vi.advanceTimersByTime(5000)
      })
      expect(voiceCalls()).toBe(0)
      fireEvent.click(
        screen.getByLabelText(`Läs upp: ${lineText('chest.opened')}`),
      )
      expect(say).toHaveBeenCalledTimes(1)
      expect(say).toHaveBeenCalledWith('chest.opened')
      fireEvent.click(screen.getByText('Juhu!'))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(useGameStore.getState().bosses[0].chestChildIds).toEqual([])
    })

    it('stays silent when the overlay is closed, and stops the voice', () => {
      vi.useFakeTimers()
      seed(makeChild({ treatsEaten: 5 }), [], [chestBoss()])
      render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: 'Öppna skattkistan' }))
      vi.mocked(stopVoice).mockClear()
      fireEvent.click(screen.getByText('Juhu!'))
      expect(stopVoice).toHaveBeenCalled()
      act(() => {
        vi.advanceTimersByTime(3000)
      })
      expect(voiceCalls()).toBe(0)
    })

    it('opens several chests one at a time, the oldest first', () => {
      vi.useFakeTimers()
      seed(
        makeChild({ treatsEaten: 5 }),
        [],
        [chestBoss(WEEK), chestBoss('2025-05-26')],
      )
      render(<PetScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: 'Öppna skattkistan' }))
      expect(pocket()).toBe(3)
      const bosses = useGameStore.getState().bosses
      expect(
        bosses.find((b) => b.weekStart === '2025-05-26')!.chestChildIds,
      ).toEqual([])
      expect(bosses.find((b) => b.weekStart === WEEK)!.chestChildIds).toEqual([
        'k1',
      ])
      fireEvent.click(screen.getByText('Juhu!'))
      fireEvent.click(screen.getByRole('button', { name: 'Öppna skattkistan' }))
      expect(pocket()).toBe(6)
      fireEvent.click(screen.getByText('Juhu!'))
      expect(
        screen.queryByRole('button', { name: 'Öppna skattkistan' }),
      ).toBeNull()
    })
  })
})

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
const praiseNote = () =>
  document.querySelector('.kid-praise') as HTMLElement | null

describe('the praise note', () => {
  const chores = () => [
    makeChore('c1', 'Bädda sängen', 1),
    makeChore('c2', 'Plocka upp leksakerna'),
    makeChore('c3', 'Diska'),
  ]

  it('shows nothing before a chore is done', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    expect(praiseNote()).toBeNull()
  })

  it('praises a library chore with its own line, and listen says exactly it', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    const id = 'chore.badda-sangen.done'
    const note = praiseNote()!
    expect(note).toHaveTextContent(lineText(id))
    expect(note.closest('[aria-live="polite"]')).not.toBeNull()
    expect(voiceCalls()).toBe(0)
    fireEvent.click(within(note).getByLabelText(`Läs upp: ${lineText(id)}`))
    expect(say).toHaveBeenCalledTimes(1)
    expect(say).toHaveBeenCalledWith(id)
  })

  it('praises a custom chore with one general line, and listen says that one', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    const id = shownPraise()
    expect(id).not.toBeNull()
    expect(praiseNote()!.textContent).toContain(LINES[id!])
    fireEvent.click(screen.getByLabelText(`Läs upp: ${LINES[id!]}`))
    expect(say).toHaveBeenCalledWith(id)
    expect(sayOneOf).not.toHaveBeenCalled()
  })

  it('keeps the same text when the screen renders again', () => {
    seed(makeChild(), chores())
    const { rerender } = render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    const id = shownPraise()
    for (let i = 0; i < 5; i++) {
      rerender(<ChoresScreen childId="k1" />)
      act(() => {
        useGameStore.setState((s) => ({ settings: { ...s.settings } }))
      })
      expect(shownPraise()).toBe(id)
    }
  })

  it('has a close button of at least 64px that closes it and stops the voice', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    const close = within(praiseNote()!).getByRole('button', { name: 'Stäng' })
    // .icon-button is at least 64px wide and high in the stylesheet
    expect(close).toHaveClass('icon-button')
    vi.mocked(stopVoice).mockClear()
    fireEvent.click(close)
    expect(praiseNote()).toBeNull()
    expect(stopVoice).toHaveBeenCalled()
  })

  it('leaves after 12 seconds', () => {
    vi.useFakeTimers()
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    advance(11_999)
    expect(praiseNote()).not.toBeNull()
    advance(1)
    expect(praiseNote()).toBeNull()
  })

  it('stays while it is listened to: pressing listen restarts the 12 seconds', () => {
    vi.useFakeTimers()
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    const id = shownPraise()!
    advance(8000)
    fireEvent.click(screen.getByLabelText(`Läs upp: ${LINES[id]}`))
    advance(8000) // 16 seconds after the chore
    expect(praiseNote()).not.toBeNull()
    advance(3999)
    expect(praiseNote()).not.toBeNull()
    advance(1)
    expect(praiseNote()).toBeNull()
  })

  it('is replaced by the next one and there is only ever one note', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    expect(praiseNote()).toHaveTextContent(lineText('chore.badda-sangen.done'))
    fireEvent.click(
      screen.getByRole('button', { name: /^Plocka upp leksakerna/ }),
    )
    expect(document.querySelectorAll('.kid-praise')).toHaveLength(1)
    expect(praiseNote()).toHaveTextContent(
      lineText('chore.plocka-upp-leksakerna.done'),
    )
    expect(screen.queryByText(lineText('chore.badda-sangen.done'))).toBeNull()
  })

  it('restarts the 12 seconds for the next note', () => {
    vi.useFakeTimers()
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    advance(10_000)
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    advance(10_000)
    expect(praiseNote()).not.toBeNull()
    advance(2000)
    expect(praiseNote()).toBeNull()
  })

  it('is gone when the screen is left', () => {
    vi.useFakeTimers()
    seed(makeChild(), chores())
    const { unmount } = render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    unmount()
    advance(20_000)
    expect(voiceCalls()).toBe(0)
  })

  it('is not shown when a party is, but the bubbles are still counted', () => {
    vi.useFakeTimers()
    seed(makeChild(), [makeChore('c1', 'Diska')], [makeBoss({ maxHp: 10 })])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    expect(praiseNote()).toBeNull()
    advance(1000)
    expect(screen.getByRole('dialog', { name: 'Allt klart idag' })).toBeTruthy()
    expect(praiseNote()).toBeNull()
    fireEvent.click(screen.getByText('Juhu!'))
    expect(praiseNote()).toBeNull()
    // 2 for the chore and 1 for the bonus, waiting in the monster
    expect(useGameStore.getState().bosses[0].charges).toEqual({ k1: 3 })
    expect(useGameStore.getState().bosses[0].damage).toBe(0)
  })

  it('combines the praise with the boss and the bubbles it gave', () => {
    seed(
      makeChild(),
      [makeChore('c1', 'Bädda sängen', 1), makeChore('c2', 'Diska')],
      [makeBoss()],
    )
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    const note = praiseNote()!
    expect(within(note).getByText('+1')).toBeInTheDocument()
    expect(
      within(note).getByRole('img', { name: /Smulfursten/ }),
    ).toBeInTheDocument()
    expect(note).toHaveTextContent(lineText('chore.badda-sangen.done'))
  })

  it('has no boss picture when the boss is already gone', () => {
    seed(makeChild(), chores(), [
      makeBoss({ damage: 10, defeatedAt: '2025-06-03T10:00:00.000Z' }),
    ])
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    expect(within(praiseNote()!).queryByText(/^\+/)).toBeNull()
    expect(within(praiseNote()!).queryByRole('img')).toBeNull()
  })

  it('sits in the flow before the bottom buttons, never fixed over the tags', () => {
    seed(makeChild(), chores())
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    const region = praiseNote()!.parentElement!
    const line = document.querySelector('.house-line')!
    const bar = document.querySelector('.kid-bottom-bar')!
    expect(
      line.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(
      region.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})

describe('envelopes on the clothesline', () => {
  const FOUR = () => [
    makeChore('c1', 'Diska'),
    makeChore('c2', 'Damma'),
    makeChore('c3', 'Dammsuga golvet'),
    makeChore('c4', 'Torka bordet'),
  ]
  const kid = (puzzles: PuzzleSettings = DEFAULT_PUZZLES) =>
    makeChild({}, 'k1', 'Alma', puzzles)
  const done = (...ids: string[]) =>
    ids.forEach((id) => useGameStore.getState().completeChore('k1', id))
  const envelopes = () =>
    screen.queryAllByRole('button', {
      name: /^(Öppna kluring \d+|Kluring \d+, löst)$/,
    })
  const kinds = () =>
    screen
      .getAllByRole('listitem')
      .map((li) => (li.classList.contains('house-envelope') ? 'E' : 'C'))
      .join('')
  const envelopeSounds = () =>
    soundCalls().filter((s) => s === 'envelope').length

  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 3],
  ])('with %i of 3 chores done, %i envelopes are open', (n, open) => {
    seed(kid(), [
      makeChore('c1', 'Diska'),
      makeChore('c2', 'Damma'),
      makeChore('c3', 'Torka'),
    ])
    done(...['c1', 'c2', 'c3'].slice(0, n))
    render(<ChoresScreen childId="k1" />)
    expect(envelopes()).toHaveLength(open)
    for (const e of envelopes()) {
      expect(e).toHaveTextContent('Kluring')
    }
  })

  it('never opens more than the child gets per day', () => {
    seed(kid({ ...DEFAULT_PUZZLES, perDay: 2 }), [
      makeChore('c1', 'Diska'),
      makeChore('c2', 'Damma'),
      makeChore('c3', 'Torka'),
    ])
    done('c1', 'c2', 'c3')
    render(<ChoresScreen childId="k1" />)
    expect(envelopes()).toHaveLength(2)
  })

  it('shows none when puzzles are off', () => {
    seed(kid(PUZZLES_OFF), FOUR())
    done('c1', 'c2')
    render(<ChoresScreen childId="k1" />)
    expect(envelopes()).toHaveLength(0)
    expect(screen.queryByText('Kluring')).toBeNull()
  })

  it('hangs all of the day\'s envelopes next to the "no chores" note', () => {
    seed(kid(), [])
    render(<ChoresScreen childId="k1" />)
    expect(screen.getByText(lineText('chores.empty'))).toBeInTheDocument()
    expect(envelopes()).toHaveLength(3)
    expect(kinds()).toBe('EEE')
    // "all done" only concerns chores
    expect(screen.queryByText(lineText('chores.allDone.banner'))).toBeNull()
  })

  it('keeps the banner and the unsolved envelopes when all chores are done', () => {
    seed(kid(), [makeChore('c1', 'Diska')])
    done('c1')
    render(<ChoresScreen childId="k1" />)
    expect(screen.getByText(lineText('chores.allDone.banner'))).toBeVisible()
    expect(envelopes()).toHaveLength(3)
    expect(kinds()).toBe('CEEE')
  })

  it('mixes envelopes in after the first chore and then evenly', () => {
    seed(kid(), FOUR())
    done('c1', 'c2')
    render(<ChoresScreen childId="k1" />)
    expect(kinds()).toBe('CECCEC')
  })

  it('never hangs an envelope first when there are chores', () => {
    seed(kid(), FOUR())
    done('c1')
    render(<ChoresScreen childId="k1" />)
    expect(kinds()[0]).toBe('C')
  })

  it('opens the puzzle of the slot when tapped', () => {
    seed(kid(), FOUR())
    done('c1', 'c2')
    render(<ChoresScreen childId="k1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Öppna kluring 2' }))
    expect(unlockAudio).toHaveBeenCalled()
    expect(playSound).toHaveBeenCalledWith('envelope')
    expect(useNav.getState().screen).toEqual({
      name: 'puzzle',
      childId: 'k1',
      slot: 1,
    })
    expect(voiceCalls()).toBe(0)
  })

  it('labels the envelopes for a screen reader', () => {
    seed(kid(), FOUR())
    done('c1', 'c2')
    render(<ChoresScreen childId="k1" />)
    expect(envelopes().map((e) => e.getAttribute('aria-label'))).toEqual([
      'Öppna kluring 1',
      'Öppna kluring 2',
    ])
  })

  it('shows a solved envelope as solved, in its place', () => {
    seed(kid(), FOUR())
    done('c1', 'c2')
    const st = useGameStore.getState()
    const first = getDailyPuzzles({
      child: st.children[0],
      chores: st.chores,
      completions: st.completions,
      results: st.puzzleResults,
      today: '2025-06-04',
    })[0]
    expect(st.solvePuzzle('k1', first.slot, first.puzzle.key, 1).ok).toBe(true)
    render(<ChoresScreen childId="k1" />)
    expect(envelopes().map((e) => e.getAttribute('aria-label'))).toEqual([
      'Kluring 1, löst',
      'Öppna kluring 2',
    ])
    expect(
      screen.getByRole('button', { name: 'Kluring 1, löst' }),
    ).toBeDisabled()
    expect(kinds()).toBe('CECCEC')
    // solving does not count as a chore
    expect(screen.queryByText(lineText('chores.allDone.banner'))).toBeNull()
  })

  describe('when one arrives', () => {
    it('hangs a new envelope, plays its sound once after done, and tells about it', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      render(<ChoresScreen childId="k1" />)
      expect(envelopes()).toHaveLength(0)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      const env = screen.getByRole('button', { name: 'Öppna kluring 1' })
      expect(env).toHaveClass('house-envelope-arrive')
      expect(soundCalls()).toEqual(['done'])
      advance(599)
      expect(envelopeSounds()).toBe(0)
      advance(1)
      expect(soundCalls().filter((s) => s !== 'hit')).toEqual([
        'done',
        'envelope',
      ])
      advance(30_000)
      expect(envelopeSounds()).toBe(1)
      // the arrival lasts a moment: the envelope stays, the animation ends
      expect(
        screen.getByRole('button', { name: 'Öppna kluring 1' }),
      ).not.toHaveClass('house-envelope-arrive')
    })

    it('says so in the praise note, with its own listen button', () => {
      seed(kid(), FOUR())
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      const note = praiseNote()!
      expect(note).toHaveTextContent(lineText('puzzle.arrived'))
      expect(voiceCalls()).toBe(0)
      fireEvent.click(
        within(note).getByLabelText(`Läs upp: ${lineText('puzzle.arrived')}`),
      )
      expect(say).toHaveBeenCalledTimes(1)
      expect(say).toHaveBeenCalledWith('puzzle.arrived')
      // the praise itself has its own button
      expect(within(note).getAllByLabelText(/^Läs upp/)).toHaveLength(2)
    })

    it('gives each new envelope one sound, and none when nothing new arrives', () => {
      vi.useFakeTimers()
      seed(kid({ ...DEFAULT_PUZZLES, perDay: 1 }), FOUR())
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      advance(1000)
      expect(envelopeSounds()).toBe(1)
      fireEvent.click(screen.getByRole('button', { name: /^Damma/ }))
      advance(1000)
      // perDay is 1: the second chore opens nothing
      expect(envelopeSounds()).toBe(1)
      expect(envelopes()).toHaveLength(1)
      expect(screen.queryByText(lineText('puzzle.arrived'))).toBeNull()
      expect(
        screen.getByRole('button', { name: 'Öppna kluring 1' }),
      ).not.toHaveClass('house-envelope-arrive')
    })

    it('does not announce envelopes that were there when the screen opened', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      done('c1')
      render(<ChoresScreen childId="k1" />)
      expect(envelopes()).toHaveLength(1)
      advance(30_000)
      expect(envelopeSounds()).toBe(0)
      expect(
        screen.getByRole('button', { name: 'Öppna kluring 1' }),
      ).not.toHaveClass('house-envelope-arrive')
      expect(screen.queryByText(lineText('puzzle.arrived'))).toBeNull()
    })

    it.each([false, true])(
      'plays the sound exactly once (StrictMode: %s)',
      (strict) => {
        vi.useFakeTimers()
        seed(kid(), FOUR())
        const ui = <ChoresScreen childId="k1" />
        render(strict ? <StrictMode>{ui}</StrictMode> : ui)
        advance(5000)
        expect(envelopeSounds()).toBe(0)
        fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
        advance(5000)
        expect(envelopeSounds()).toBe(1)
      },
    )

    it('only shows it when the party is closed, without extra sound', () => {
      vi.useFakeTimers()
      seed(kid(), [makeChore('c1', 'Diska')])
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      advance(1000)
      expect(
        screen.getByRole('dialog', { name: 'Allt klart idag' }),
      ).toBeTruthy()
      fireEvent.click(screen.getByText('Juhu!'))
      advance(10_000)
      expect(envelopes()).toHaveLength(3)
      expect(envelopeSounds()).toBe(0)
      expect(screen.queryByText(lineText('puzzle.arrived'))).toBeNull()
      for (const e of envelopes())
        expect(e).not.toHaveClass('house-envelope-arrive')
    })

    it('does not play the sound after leaving the screen', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      const { unmount } = render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      unmount()
      advance(5000)
      expect(envelopeSounds()).toBe(0)
    })
  })

  describe('while the screen is open', () => {
    it('drops the envelopes when puzzles are turned off, and brings them back', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      done('c1', 'c2')
      render(<ChoresScreen childId="k1" />)
      expect(envelopes()).toHaveLength(2)
      act(() => {
        useGameStore
          .getState()
          .updateChild('k1', { puzzles: { math: false, quiz: false } })
      })
      expect(envelopes()).toHaveLength(0)
      expect(kinds()).toBe('CCCC')
      act(() => {
        useGameStore
          .getState()
          .updateChild('k1', { puzzles: { math: true, quiz: true } })
      })
      advance(10_000)
      expect(envelopes()).toHaveLength(2)
      expect(envelopeSounds()).toBe(0)
    })

    it('follows a changed number per day and level without any sound', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      done('c1', 'c2', 'c3')
      render(<ChoresScreen childId="k1" />)
      expect(envelopes()).toHaveLength(3)
      act(() => {
        useGameStore.getState().updateChild('k1', { puzzles: { perDay: 2 } })
      })
      expect(envelopes()).toHaveLength(2)
      act(() => {
        useGameStore.getState().updateChild('k1', { puzzles: { level: 2 } })
      })
      advance(10_000)
      expect(envelopes()).toHaveLength(2)
      expect(envelopeSounds()).toBe(0)
      expect(screen.queryByText(lineText('puzzle.arrived'))).toBeNull()
    })

    it('starts over on a new day without announcing anything', () => {
      vi.useFakeTimers()
      seed(kid(), FOUR())
      done('c1', 'c2')
      render(<ChoresScreen childId="k1" />)
      expect(envelopes()).toHaveLength(2)
      setClock(() => new Date(2025, 5, 5, 7, 0, 0))
      advance(30_000)
      expect(envelopes()).toHaveLength(0)
      expect(envelopeSounds()).toBe(0)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      advance(1000)
      // the first chore of the new day does open an envelope
      expect(envelopes()).toHaveLength(1)
      expect(envelopeSounds()).toBe(1)
    })
  })

  describe('the bonus and the boss are not affected', () => {
    it('counts only chores for "all done", the bonus and the boss', () => {
      vi.useFakeTimers()
      seed(
        kid(),
        [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')],
        [makeBoss({ maxHp: 20 })],
      )
      render(<ChoresScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      advance(1000)
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(envelopes()).toHaveLength(1)
      fireEvent.click(screen.getByRole('button', { name: /^Damma/ }))
      advance(1000)
      expect(
        screen.getByRole('dialog', { name: 'Allt klart idag' }),
      ).toBeTruthy()
      fireEvent.click(screen.getByText('Juhu!'))
      // 2 + 2 for the chores and 1 for the bonus
      expect(pocket()).toBe(5)
      expect(useGameStore.getState().bosses[0].charges).toEqual({ k1: 5 })
      // solving a puzzle gives a treat but never touches the boss
      const st = useGameStore.getState()
      const first = getDailyPuzzles({
        child: st.children[0],
        chores: st.chores,
        completions: st.completions,
        results: st.puzzleResults,
        today: '2025-06-04',
      })[0]
      act(() => {
        st.solvePuzzle('k1', first.slot, first.puzzle.key, 2)
      })
      expect(pocket()).toBe(6)
      expect(useGameStore.getState().bosses[0].charges).toEqual({ k1: 5 })
      expect(useGameStore.getState().bosses[0].damage).toBe(0)
    })
  })
})

describe('silence: nothing is said unless someone presses listen', () => {
  const all = () => ({
    say: vi.mocked(say).mock.calls.length,
    sayOneOf: vi.mocked(sayOneOf).mock.calls.length,
    sayText: vi.mocked(sayText).mock.calls.length,
  })
  const quiet = { say: 0, sayOneOf: 0, sayText: 0 }

  /** Every listen button says exactly the text it sits beside. */
  function checkListenButtons() {
    const buttons = Array.from(
      document.body.querySelectorAll<HTMLElement>('.speak-button'),
    )
    expect(buttons.length).toBeGreaterThan(0)
    for (const b of buttons) {
      const label = (b.getAttribute('aria-label') ?? '').replace(
        /^Läs upp: /,
        '',
      )
      vi.mocked(say).mockClear()
      vi.mocked(sayText).mockClear()
      fireEvent.click(b)
      const said = vi.mocked(say).mock.calls[0]
        ? LINES[vi.mocked(say).mock.calls[0][0]]
        : vi.mocked(sayText).mock.calls[0]?.[0]
      // A chore tag's button reads a hint on how to start, not its title.
      if (b.closest('.house-tag')) {
        expect(said).toBeTruthy()
        continue
      }
      expect(said).toBe(label)
      // The button in the top bar reads an instruction, not a shown text.
      if (!b.closest('.screen-bar')) {
        expect(document.body.textContent).toContain(label)
      }
    }
    vi.mocked(say).mockClear()
    vi.mocked(sayText).mockClear()
  }

  describe.each([false, true])('StrictMode: %s', (strict) => {
    const show = (ui: ReactElement) =>
      render(strict ? <StrictMode>{ui}</StrictMode> : ui)

    it('the hallway', () => {
      vi.useFakeTimers()
      seed(
        [makeChild({ treatsEaten: 5 }), makeChild({}, 'k2', 'Bo')],
        [],
        [makeBoss({ chestChildIds: ['k1'] })],
      )
      show(<WhoAreYou />)
      advance(10_000)
      expect(all()).toEqual(quiet)
      checkListenButtons()
      fireEvent.click(screen.getByText('Alma'))
      advance(10_000)
      expect(all()).toEqual(quiet)
      expect(playPetSound).toHaveBeenCalled()
    })

    it.each([
      ['happy', '2025-06-04'],
      ['hungry', '2025-06-03'],
      ['sleeping', '2025-06-01'],
    ])(
      'the pet room: %s, petting, feeding until it evolves, a chest',
      (_n, fed) => {
        vi.useFakeTimers()
        seed(
          makeChild({ treatsEaten: 2, lastFedOn: fed, treatsInPocket: 3 }),
          [],
          [
            makeBoss({
              defeatedAt: '2025-06-03T10:00:00.000Z',
              chestChildIds: ['k1'],
            }),
          ],
        )
        show(<PetScreen childId="k1" />)
        advance(10_000)
        expect(all()).toEqual(quiet)
        checkListenButtons()
        fireEvent.click(screen.getByRole('button', { name: 'Klappa Blubb' }))
        advance(2000)
        fireEvent.click(screen.getAllByRole('button', { name: /Ge godis/ })[0])
        advance(6000)
        expect(
          screen.getByRole('dialog', { name: 'Monstret växte' }),
        ).toBeTruthy()
        checkListenButtons()
        fireEvent.click(screen.getByText('Juhu!'))
        advance(5000)
        fireEvent.click(
          screen.getByRole('button', { name: 'Öppna skattkistan' }),
        )
        advance(5000)
        expect(screen.getByRole('dialog', { name: 'Skattkistan' })).toBeTruthy()
        checkListenButtons()
        fireEvent.click(screen.getByText('Juhu!'))
        advance(5000)
        fireEvent.click(screen.getByRole('button', { name: 'Mina uppdrag' }))
        advance(5000)
        expect(all()).toEqual(quiet)
        expect(sayOneOf).not.toHaveBeenCalled()
      },
    )

    it('the egg room', () => {
      vi.useFakeTimers()
      seed(makeChild({ treatsInPocket: 2 }))
      show(<PetScreen childId="k1" />)
      fireEvent.click(screen.getByRole('button', { name: 'Klappa Blubb' }))
      advance(10_000)
      expect(all()).toEqual(quiet)
      checkListenButtons()
    })

    it('the clothesline: chores, envelopes and the party', () => {
      vi.useFakeTimers()
      seed(
        makeChild({}, 'k1', 'Alma', DEFAULT_PUZZLES),
        [
          makeChore('c1', 'Bädda sängen', 1),
          makeChore('c2', 'Diska'),
          makeChore('c3', 'Damma'),
        ],
        [makeBoss({ maxHp: 1, familyReward: 'Glass på lördag' })],
      )
      show(<ChoresScreen childId="k1" />)
      advance(10_000)
      expect(all()).toEqual(quiet)
      checkListenButtons()
      fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
      advance(3000)
      expect(all()).toEqual(quiet)
      // a praise note, an envelope and its note
      fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
      advance(1000)
      expect(praiseNote()).not.toBeNull()
      expect(all()).toEqual(quiet)
      checkListenButtons()
      // the last chore: the all-done party
      fireEvent.click(screen.getByRole('button', { name: /^Damma/ }))
      advance(3000)
      expect(
        screen.getByRole('dialog', { name: 'Allt klart idag' }),
      ).toBeTruthy()
      expect(all()).toEqual(quiet)
      checkListenButtons()
      fireEvent.click(screen.getByText('Juhu!'))
      advance(10_000)
      expect(all()).toEqual(quiet)
      // an envelope, then leave
      fireEvent.click(screen.getByRole('button', { name: 'Öppna kluring 1' }))
      advance(5000)
      expect(useNav.getState().screen).toMatchObject({ name: 'puzzle' })
      expect(all()).toEqual(quiet)
    })

    it('the empty clothesline', () => {
      vi.useFakeTimers()
      seed(makeChild())
      show(<ChoresScreen childId="k1" />)
      advance(10_000)
      expect(all()).toEqual(quiet)
      checkListenButtons()
    })
  })
})

describe('no emoji in the kid UI', () => {
  it('the hallway', () => {
    seed(
      makeChild({ treatsInPocket: 4 }),
      [],
      [makeBoss({ chestChildIds: ['k1'] })],
    )
    render(<WhoAreYou />)
    noEmoji()
  })

  it('the pet room, with a chest and treats', () => {
    seed(
      makeChild({ treatsEaten: 5, treatsInPocket: 9 }),
      [],
      [makeBoss({ chestChildIds: ['k1'] })],
    )
    render(<PetScreen childId="k1" />)
    noEmoji()
    fireEvent.click(screen.getByRole('button', { name: 'Öppna skattkistan' }))
    noEmoji()
  })

  it('the clothesline, with a boss note and parties', () => {
    vi.useFakeTimers()
    seed(
      makeChild({ treatsInPocket: 2 }),
      [makeChore('c1', 'Diska'), makeChore('c2', 'Damma')],
      [makeBoss({ maxHp: 3, familyReward: 'Glass på lördag' })],
    )
    render(<ChoresScreen childId="k1" />)
    noEmoji()
    fireEvent.click(screen.getByRole('button', { name: /^Diska/ }))
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(screen.getByText('+2')).toBeInTheDocument()
    noEmoji()
    fireEvent.click(screen.getByRole('button', { name: /^Damma/ }))
    act(() => {
      vi.advanceTimersByTime(2500)
    })
    noEmoji()
    fireEvent.click(screen.getByText('Juhu!'))
    noEmoji()
  })

  it('the clothesline, with envelopes and the praise note', () => {
    seed(
      makeChild({}, 'k1', 'Alma', DEFAULT_PUZZLES),
      [makeChore('c1', 'Bädda sängen'), makeChore('c2', 'Damma')],
      [makeBoss()],
    )
    render(<ChoresScreen childId="k1" />)
    noEmoji()
    fireEvent.click(screen.getByRole('button', { name: /^Bädda sängen/ }))
    expect(praiseNote()).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Öppna kluring 1' })).toBeTruthy()
    noEmoji()
  })

  it('the pet room in every mood', () => {
    for (const lastFedOn of ['2025-06-04', '2025-06-03', '2025-06-01']) {
      seed(makeChild({ treatsEaten: 5, lastFedOn, treatsInPocket: 1 }))
      const { unmount } = render(<PetScreen childId="k1" />)
      noEmoji()
      unmount()
    }
  })
})
