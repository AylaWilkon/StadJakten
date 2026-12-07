import { resetClock } from '../clock'
import { STORAGE_KEY, STORAGE_VERSION, migrate } from './persist'
import { useGameStore } from '../store'
import { DEFAULT_PUZZLES } from '../puzzles/daily'

const v1Child = {
  id: 'k1',
  name: 'Eli',
  color: '#ff6b6b',
  pet: {
    species: 'dammis',
    name: 'Pluff',
    color: '#ff6b6b',
    treatsEaten: 5,
    treatsInPocket: 2,
    lastFedOn: '2026-11-24',
    unlockedItems: [],
    equippedItems: [],
  },
  badges: [],
  createdAt: '2026-11-01T10:00:00.000Z',
}
const v1Chore = {
  id: 'ch1',
  icon: '🛏️',
  title: 'Bädda sängen',
  childIds: ['k1'],
  size: 1,
  schedule: { kind: 'daily' },
  requiresApproval: false,
  archived: false,
}
const v1Completion = {
  id: 'co1',
  choreId: 'ch1',
  childId: 'k1',
  date: '2026-11-24',
  status: 'approved',
  treats: 1,
  createdAt: '2026-11-24T10:00:00.000Z',
}
const v1State = {
  children: [v1Child],
  chores: [v1Chore],
  completions: [v1Completion],
  settings: { pin: '1234', soundOn: false, speechOn: true },
}

const v2Child = { ...v1Child, lastBonusOn: '2026-11-24' }
const v2State = { ...v1State, children: [v2Child] }
const boss = {
  weekStart: '2026-11-23',
  bossId: 'dammrattekungen',
  maxHp: 7,
  damage: 3,
  hpMode: 'auto',
  familyReward: 'Glass',
  rewardGiven: false,
  defeatedAt: null,
  chestChildIds: [],
}
const v3State = { ...v2State, bosses: [boss] }
const withVoice = <T extends { settings: object }>(s: T) => ({
  ...s,
  settings: { ...s.settings, voiceUri: null },
})
const v4State = withVoice(v3State)
const withPuzzles = <T extends { children: object[] }>(s: T) => ({
  ...s,
  children: s.children.map((c) => ({ ...c, puzzles: DEFAULT_PUZZLES })),
  puzzleResults: [],
})
const v5State = withPuzzles(v4State)
const bossV6 = { ...boss, charges: {} }
const v6State = { ...v5State, bosses: [bossV6] }
const result = {
  id: 'r1',
  childId: 'k1',
  date: '2026-11-24',
  slot: 0,
  key: 'quiz:fotter',
  kind: 'quiz',
  level: 1,
  tries: 2,
  createdAt: '2026-11-24T10:00:00.000Z',
}
const custom = { math: false, quiz: true, level: 3, perDay: 5 }

describe('migrate', () => {
  it('is version 6', () => expect(STORAGE_VERSION).toBe(6))

  it('v1 -> v6: every step applied, rest untouched', () => {
    const input = structuredClone(v1State)
    const out = migrate(input, 1) as typeof v6State
    expect(out.children[0]).toEqual({
      ...v1Child,
      lastBonusOn: null,
      puzzles: DEFAULT_PUZZLES,
    })
    expect(out.bosses).toEqual([])
    expect(out.puzzleResults).toEqual([])
    expect(out.chores).toEqual(v1State.chores)
    expect(out.completions).toEqual(v1State.completions)
    expect(out.settings).toEqual(withVoice(v1State).settings)
    expect(input).toEqual(v1State)
  })

  it('also migrates version 0', () => {
    const out = migrate(structuredClone(v1State), 0) as typeof v6State
    expect(out.children[0]).toHaveProperty('lastBonusOn', null)
    expect(out.children[0].puzzles).toEqual(DEFAULT_PUZZLES)
    expect(out.bosses).toEqual([])
    expect(out.puzzleResults).toEqual([])
  })

  it('v2 -> v6: adds bosses, voiceUri and puzzles, keeps lastBonusOn', () => {
    const input = structuredClone(v2State)
    const out = migrate(input, 2) as typeof v6State
    expect(out).toEqual({ ...withPuzzles(withVoice(v2State)), bosses: [] })
    expect(out.children[0].lastBonusOn).toBe('2026-11-24')
    expect(input).toEqual(v2State)
  })

  it('v3 -> v6: adds voiceUri and puzzles, keeps bosses', () => {
    const input = structuredClone(v3State)
    const out = migrate(input, 3) as typeof v6State
    expect(out).toEqual(v6State)
    expect(out.bosses).toEqual([bossV6])
    expect(input).toEqual(v3State)
  })

  it('v4 -> v6: adds puzzles, puzzleResults and charges, rest untouched', () => {
    const input = structuredClone(v4State)
    const out = migrate(input, 4) as typeof v6State
    expect(out).toEqual(v6State)
    expect(out.children[0].pet).toEqual(v1Child.pet)
    expect(out.children[0].lastBonusOn).toBe('2026-11-24')
    expect(out.bosses).toEqual([bossV6])
    expect(out.settings).toEqual(v4State.settings)
    expect(input).toEqual(v4State)
  })

  it('keeps an existing voiceUri when migrating', () => {
    const s = { settings: { pin: null, voiceUri: 'x' } }
    expect(migrate(s, 3)).toEqual({ ...s, puzzleResults: [] })
  })

  it('v5 -> v6: bosses get charges, the rest is untouched', () => {
    const input = structuredClone(v5State)
    const out = migrate(input, 5) as typeof v6State
    expect(out).toEqual(v6State)
    expect(input).toEqual(v5State)
  })

  it('keeps v6 data as is', () => {
    expect(migrate(v6State, 6)).toBe(v6State)
  })

  it('keeps valid charges and drops broken ones', () => {
    const out = migrate(
      {
        bosses: [
          { ...boss, charges: { a: 3, b: -1, c: 1.5, d: 'x', e: null, f: 0 } },
          { ...boss, charges: 'nope' },
          'junk',
        ],
      },
      5,
    ) as { bosses: unknown[] }
    expect(out.bosses).toEqual([
      { ...boss, charges: { a: 3, f: 0 } },
      { ...boss, charges: {} },
      'junk',
    ])
  })

  it('keeps valid puzzle settings and fixes broken ones', () => {
    const out = migrate(
      {
        children: [
          { ...v2Child, puzzles: custom },
          { ...v2Child, id: 'k2', puzzles: { math: 'yes', level: 7 } },
        ],
        puzzleResults: 'x',
      },
      4,
    ) as { children: { puzzles: unknown }[]; puzzleResults: unknown }
    expect(out.children[0].puzzles).toEqual(custom)
    expect(out.children[1].puzzles).toEqual(DEFAULT_PUZZLES)
    expect(out.puzzleResults).toEqual([])
  })

  it('keeps existing puzzle results', () => {
    const out = migrate({ children: [], puzzleResults: [result] }, 4) as {
      puzzleResults: unknown[]
    }
    expect(out.puzzleResults).toEqual([result])
  })

  it('uses [] when bosses is not an array in old data', () => {
    expect(
      (migrate({ ...v2State, bosses: 'x' }, 2) as typeof v6State).bosses,
    ).toEqual([])
    expect(
      (migrate({ ...v2State, bosses: null }, 2) as typeof v6State).bosses,
    ).toEqual([])
  })

  it('does not throw on missing or malformed data', () => {
    expect(migrate(undefined, 1)).toBeUndefined()
    expect(migrate(null, 1)).toBeNull()
    expect(migrate('x', 1)).toBe('x')
    expect(migrate({ settings: { pin: '1' } }, 1)).toEqual({
      settings: { pin: '1', voiceUri: null },
      bosses: [],
      puzzleResults: [],
    })
    expect(migrate({ settings: 'x', children: 'nope' }, 3)).toEqual({
      settings: 'x',
      children: 'nope',
      puzzleResults: [],
    })
    expect(migrate({ children: 'nope' }, 1)).toEqual({
      children: 'nope',
      bosses: [],
      puzzleResults: [],
    })
    expect(migrate({ children: [null, 3, [], v1Child] }, 1)).toEqual({
      children: [
        null,
        3,
        [],
        { ...v1Child, lastBonusOn: null, puzzles: DEFAULT_PUZZLES },
      ],
      bosses: [],
      puzzleResults: [],
    })
  })
})

describe('rehydration', () => {
  afterEach(() => {
    resetClock()
    localStorage.clear()
  })

  const load = async (state: unknown, version: number) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version }))
    await useGameStore.persist.rehydrate()
    return useGameStore.getState()
  }

  it('v1 payload: keeps all data, adds everything new', async () => {
    const s = await load(v1State, 1)
    expect(s.settings).toEqual(withVoice(v1State).settings)
    expect(s.children).toEqual([
      { ...v1Child, lastBonusOn: null, puzzles: DEFAULT_PUZZLES },
    ])
    expect(s.children[0].pet.treatsInPocket).toBe(2)
    expect(s.chores).toEqual(v1State.chores)
    expect(s.completions).toEqual(v1State.completions)
    expect(s.bosses).toEqual([])
    expect(s.puzzleResults).toEqual([])
    expect(s.checkPin('1234')).toBe(true)
  })

  it('v2 payload: keeps all data and lastBonusOn, no bosses', async () => {
    const s = await load(v2State, 2)
    expect(s.settings).toEqual(withVoice(v2State).settings)
    expect(s.children).toEqual([{ ...v2Child, puzzles: DEFAULT_PUZZLES }])
    expect(s.chores).toEqual(v2State.chores)
    expect(s.completions).toEqual(v2State.completions)
    expect(s.bosses).toEqual([])
    expect(s.puzzleResults).toEqual([])
    expect(s.checkPin('1234')).toBe(true)
  })

  it('v3 payload: keeps bosses, adds voiceUri and puzzles', async () => {
    const s = await load(v3State, 3)
    expect(s.settings.voiceUri).toBeNull()
    expect(s.bosses).toEqual([bossV6])
    expect(s.children).toEqual([{ ...v2Child, puzzles: DEFAULT_PUZZLES }])
  })

  it('v4 payload (a real family): everything intact, puzzles added', async () => {
    const s = await load(v4State, 4)
    expect(s.settings).toEqual(v4State.settings)
    expect(s.bosses).toEqual([bossV6])
    expect(s.completions).toEqual(v4State.completions)
    expect(s.chores).toEqual(v4State.chores)
    expect(s.children).toEqual(v5State.children)
    expect(s.puzzleResults).toEqual([])
    expect(s.checkPin('1234')).toBe(true)
  })

  it('v6 payload comes back unchanged', async () => {
    const state = {
      ...v6State,
      bosses: [{ ...bossV6, charges: { k1: 4 } }],
      children: [{ ...v2Child, puzzles: custom }],
      puzzleResults: [result],
    }
    const s = await load(state, 6)
    expect(s.children).toEqual(state.children)
    expect(s.puzzleResults).toEqual([result])
    expect(s.bosses).toEqual(state.bosses)
    expect(s.settings).toEqual(state.settings)
  })

  it('v5 payload missing puzzle fields is repaired without losing data', async () => {
    const state = {
      ...v4State,
      children: [
        { ...v2Child, puzzles: custom },
        { ...v2Child, id: 'k2' },
      ],
    }
    const s = await load(state, 5)
    expect(s.children[0].puzzles).toEqual(custom)
    expect(s.children[1].puzzles).toEqual(DEFAULT_PUZZLES)
    expect(s.puzzleResults).toEqual([])
    expect(s.bosses).toEqual([bossV6])
    expect(s.completions).toEqual(v4State.completions)
  })

  it('v5 payload with broken puzzle settings falls back per field', async () => {
    const state = {
      ...v5State,
      children: [
        {
          ...v2Child,
          puzzles: { math: false, quiz: 'x', level: 2, perDay: 99 },
        },
      ],
      puzzleResults: null,
    }
    const s = await load(state, 5)
    expect(s.children[0].puzzles).toEqual({
      math: false,
      quiz: true,
      level: 2,
      perDay: 3,
    })
    expect(s.puzzleResults).toEqual([])
  })
})
