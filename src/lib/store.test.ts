import { resetClock, setClock } from './clock'
import { CHORE_LIBRARY } from './game/choreLibrary'
import { STORAGE_KEY } from './storage/persist'
import { PET_COLORS, useGameStore } from './store'

const at = (y: number, m: number, d: number) =>
  setClock(() => new Date(y, m - 1, d, 12, 0))

const childInput = {
  name: 'Eli',
  color: PET_COLORS[0],
  species: 'dammis' as const,
  petName: 'Pluff',
}

beforeEach(() => {
  localStorage.clear()
  useGameStore.getState().resetAll()
  at(2026, 11, 25)
})

afterEach(() => {
  resetClock()
})

const get = () => useGameStore.getState()

describe('PET_COLORS', () => {
  it('has 6 distinct hex colors', () => {
    expect(PET_COLORS).toHaveLength(6)
    expect(new Set(PET_COLORS).size).toBe(6)
    for (const c of PET_COLORS) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('onboarding', () => {
  it('is not set up initially', () => {
    expect(get().isSetUp()).toBe(false)
    expect(get().settings).toEqual({
      pin: null,
      soundOn: true,
      speechOn: true,
      voiceUri: null,
    })
  })

  it('setPin rejects invalid pins and checkPin works', () => {
    expect(() => get().setPin('12')).toThrow()
    expect(get().checkPin('1234')).toBe(false)
    get().setPin('1234')
    expect(get().checkPin('1234')).toBe(true)
    expect(get().checkPin('0000')).toBe(false)
  })

  it('isSetUp needs pin and a child', () => {
    get().setPin('1234')
    expect(get().isSetUp()).toBe(false)
    get().addChild(childInput)
    expect(get().isSetUp()).toBe(true)
  })

  it('addChild creates a fresh pet', () => {
    const c = get().addChild(childInput)
    expect(c.pet).toEqual({
      species: 'dammis',
      name: 'Pluff',
      color: PET_COLORS[0],
      treatsEaten: 0,
      treatsInPocket: 0,
      lastFedOn: null,
      unlockedItems: [],
      equippedItems: [],
    })
    expect(c.lastBonusOn).toBeNull()
    expect(c.color).toBe(PET_COLORS[0])
    expect(get().children).toHaveLength(1)
  })

  it('setSettings patches without touching pin', () => {
    get().setPin('1234')
    get().setSettings({ soundOn: false })
    expect(get().settings).toEqual({
      pin: '1234',
      soundOn: false,
      speechOn: true,
      voiceUri: null,
    })
    get().setSettings({ voiceUri: 'v1' })
    expect(get().settings.voiceUri).toBe('v1')
  })

  it('updateChild updates child and pet', () => {
    const c = get().addChild(childInput)
    get().updateChild(c.id, {
      name: 'Ida',
      petName: 'Bob',
      species: 'moppis',
      color: PET_COLORS[2],
    })
    const u = get().children[0]
    expect(u.name).toBe('Ida')
    expect(u.pet.name).toBe('Bob')
    expect(u.pet.species).toBe('moppis')
    expect(u.color).toBe(PET_COLORS[2])
    expect(u.pet.color).toBe(PET_COLORS[2])
  })
})

describe('chores', () => {
  it('addChoresFromLibrary creates daily chores from templates', () => {
    const c = get().addChild(childInput)
    const created = get().addChoresFromLibrary([
      { templateId: 'badda-sangen', childIds: [c.id] },
      { templateId: 'dammsuga-mitt-rum', childIds: [c.id], size: 2 },
      { templateId: 'finns-inte', childIds: [c.id] },
    ])
    expect(created).toHaveLength(2)
    expect(created[0]).toMatchObject({
      title: CHORE_LIBRARY[0].title,
      icon: CHORE_LIBRARY[0].icon,
      size: 1,
      schedule: { kind: 'daily' },
      requiresApproval: false,
      archived: false,
      childIds: [c.id],
    })
    expect(created[1].size).toBe(2)
    expect(get().chores).toHaveLength(2)
  })

  it('addChore, updateChore, archiveChore', () => {
    const ch = get().addChore({
      icon: '🧹',
      title: 'Test',
      childIds: [],
      size: 1,
      schedule: { kind: 'once' },
      requiresApproval: false,
    })
    expect(ch.archived).toBe(false)
    get().updateChore(ch.id, { title: 'Nytt' })
    expect(get().chores[0].title).toBe('Nytt')
    get().archiveChore(ch.id)
    expect(get().chores[0].archived).toBe(true)
  })
})

describe('completeChore / feedPet', () => {
  const setup = (templates: string[] = ['badda-sangen']) => {
    const child = get().addChild(childInput)
    const chores = get().addChoresFromLibrary(
      templates.map((templateId) => ({ templateId, childIds: [child.id] })),
    )
    return { child, chores }
  }

  it('completes once, second attempt fails', () => {
    const { child, chores } = setup(['dammsuga-mitt-rum'])
    expect(get().completeChore(child.id, chores[0].id)).toEqual({
      ok: true,
      treats: 3,
      bonus: 1,
      bossCharged: 4,
    })
    expect(get().children[0].pet.treatsInPocket).toBe(4)
    expect(get().completions).toHaveLength(1)
    expect(get().completions[0]).toMatchObject({
      status: 'approved',
      date: '2026-11-25',
      treats: 3,
    })
    expect(get().completeChore(child.id, chores[0].id)).toEqual({
      ok: false,
      treats: 0,
      bonus: 0,
      bossCharged: 0,
    })
    expect(get().children[0].pet.treatsInPocket).toBe(4)
    expect(get().completions).toHaveLength(1)
  })

  it('fails for unknown chore, archived chore, or chore of another child', () => {
    const { child, chores } = setup()
    expect(get().completeChore(child.id, 'nope').ok).toBe(false)
    const other = get().addChild({ ...childInput, name: 'Sam' })
    expect(get().completeChore(other.id, chores[0].id).ok).toBe(false)
    get().archiveChore(chores[0].id)
    expect(get().completeChore(child.id, chores[0].id).ok).toBe(false)
  })

  it('chore is available again the next day', () => {
    const { child, chores } = setup()
    expect(get().completeChore(child.id, chores[0].id).ok).toBe(true)
    at(2026, 11, 26)
    expect(get().completeChore(child.id, chores[0].id).ok).toBe(true)
    expect(get().children[0].pet.treatsInPocket).toBe(4)
  })

  it('feedPet fails with empty pocket', () => {
    const { child } = setup()
    expect(get().feedPet(child.id)).toEqual({
      ok: false,
      evolved: false,
      stage: 0,
    })
    expect(get().feedPet('nope').ok).toBe(false)
  })

  it('feeding evolves to stage 1 at 3 treats', () => {
    const { child, chores } = setup(['dammsuga-mitt-rum'])
    get().completeChore(child.id, chores[0].id) // 3 treats + 1 bonus
    expect(get().feedPet(child.id)).toEqual({
      ok: true,
      evolved: false,
      stage: 0,
    })
    expect(get().feedPet(child.id)).toEqual({
      ok: true,
      evolved: false,
      stage: 0,
    })
    expect(get().feedPet(child.id)).toEqual({
      ok: true,
      evolved: true,
      stage: 1,
    })
    const pet = get().children[0].pet
    expect(pet).toMatchObject({
      treatsEaten: 3,
      treatsInPocket: 1,
      lastFedOn: '2026-11-25',
    })
    expect(get().feedPet(child.id).ok).toBe(true)
    expect(get().feedPet(child.id).ok).toBe(false)
  })
})

describe('removeChild', () => {
  it('cleans up chores and completions', () => {
    const a = get().addChild(childInput)
    const b = get().addChild({ ...childInput, name: 'Sam' })
    const [chore] = get().addChoresFromLibrary([
      { templateId: 'badda-sangen', childIds: [a.id, b.id] },
    ])
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    get().removeChild(a.id)
    expect(get().children.map((c) => c.id)).toEqual([b.id])
    expect(get().chores[0].childIds).toEqual([b.id])
    expect(get().completions).toHaveLength(1)
    expect(get().completions[0].childId).toBe(b.id)
  })
})

describe('persistence', () => {
  it('writes data to localStorage under the storage key', () => {
    get().setPin('4321')
    get().addChild(childInput)
    const raw = localStorage.getItem(STORAGE_KEY)
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw as string)
    expect(parsed.version).toBe(6)
    expect(parsed.state.settings.pin).toBe('4321')
    expect(parsed.state.children).toHaveLength(1)
    expect(Object.keys(parsed.state).sort()).toEqual([
      'bosses',
      'children',
      'chores',
      'completions',
      'puzzleResults',
      'settings',
    ])
  })

  it('resetAll returns to initial state', () => {
    get().setPin('1234')
    get().addChild(childInput)
    get().resetAll()
    expect(get().children).toEqual([])
    expect(get().settings.pin).toBeNull()
  })
})

describe('allt klart idag bonus', () => {
  const setup2 = (n: number, kids = 1) => {
    const ids = Array.from(
      { length: kids },
      (_, i) => get().addChild({ ...childInput, name: 'K' + i }).id,
    )
    const chores = get().addChoresFromLibrary(
      ['badda-sangen', 'dammsuga-mitt-rum', 'badda-sangen']
        .slice(0, n)
        .map((templateId) => ({ templateId, childIds: ids })),
    )
    return { ids, chores }
  }
  const pocket = (i = 0) => get().children[i].pet.treatsInPocket

  it('gives bonus only on the last chore', () => {
    const { ids, chores } = setup2(2)
    expect(get().completeChore(ids[0], chores[0].id)).toEqual({
      ok: true,
      treats: 1,
      bonus: 0,
      bossCharged: 1,
    })
    expect(pocket()).toBe(1)
    expect(get().children[0].lastBonusOn).toBeNull()
    expect(get().completeChore(ids[0], chores[1].id)).toEqual({
      ok: true,
      treats: 3,
      bonus: 1,
      bossCharged: 4,
    })
    expect(pocket()).toBe(5)
    expect(get().children[0].lastBonusOn).toBe('2026-11-25')
    expect(get().completions.map((c) => c.treats)).toEqual([1, 3])
  })

  it('gives no second bonus the same day after adding a chore', () => {
    const { ids, chores } = setup2(1)
    expect(get().completeChore(ids[0], chores[0].id).bonus).toBe(1)
    const extra = get().addChoresFromLibrary([
      { templateId: 'dammsuga-mitt-rum', childIds: ids },
    ])
    expect(get().completeChore(ids[0], extra[0].id)).toEqual({
      ok: true,
      treats: 3,
      bonus: 0,
      bossCharged: 3,
    })
    expect(pocket()).toBe(1 + 1 + 3)
  })

  it('gives a bonus again the next day', () => {
    const { ids, chores } = setup2(1)
    expect(get().completeChore(ids[0], chores[0].id).bonus).toBe(1)
    at(2026, 11, 26)
    expect(get().completeChore(ids[0], chores[0].id).bonus).toBe(1)
    expect(pocket()).toBe(4)
  })

  it('treats children independently', () => {
    const { ids, chores } = setup2(1, 2)
    expect(get().completeChore(ids[0], chores[0].id).bonus).toBe(1)
    expect(get().children[1].lastBonusOn).toBeNull()
    expect(get().completeChore(ids[1], chores[0].id).bonus).toBe(1)
    expect(pocket(0)).toBe(2)
    expect(pocket(1)).toBe(2)
  })

  it('gives bonus 0 when not ok', () => {
    const { ids, chores } = setup2(1)
    get().completeChore(ids[0], chores[0].id)
    expect(get().completeChore(ids[0], chores[0].id)).toEqual({
      ok: false,
      treats: 0,
      bonus: 0,
      bossCharged: 0,
    })
    expect(pocket()).toBe(2)
  })

  it('does not give a bonus for a weekly chore done earlier in the week by itself', () => {
    const child = get().addChild(childInput)
    const weekly = get().addChore({
      icon: '🧹',
      title: 'Veckostäd',
      childIds: [child.id],
      size: 2,
      schedule: { kind: 'weekly' },
      requiresApproval: false,
    })
    expect(get().completeChore(child.id, weekly.id).bonus).toBe(1)
    at(2026, 11, 26)
    expect(get().completeChore(child.id, weekly.id).ok).toBe(false)
    expect(pocket()).toBe(3)
    expect(get().children[0].lastBonusOn).toBe('2026-11-25')
  })
})
