import { resetClock, setClock } from './clock'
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
  at(2026, 11, 25) // Wednesday, week of 2026-11-23
})

afterEach(() => {
  resetClock()
})

const get = () => useGameStore.getState()

const WS = '2026-11-23'
const addKid = (name = 'Eli') => get().addChild({ ...childInput, name })
const addDaily = (childIds: string[], size: 1 | 2 | 3 = 1) =>
  get().addChore({
    icon: '🧹',
    title: 'Städa',
    childIds,
    size,
    schedule: { kind: 'daily' },
    requiresApproval: false,
  })
const pocket = (i = 0) => get().children[i].pet.treatsInPocket

describe('weekly boss charging', () => {
  it('creates the boss on the first completion, sized before it', () => {
    const kid = addKid()
    const chore = addDaily([kid.id])
    expect(get().bosses).toEqual([])
    const r = get().completeChore(kid.id, chore.id)
    expect(r).toEqual({ ok: true, treats: 1, bonus: 1, bossCharged: 2 })
    expect(get().bosses).toHaveLength(1)
    expect(get().bosses[0]).toMatchObject({
      weekStart: WS,
      bossId: 'dammrattekungen',
      maxHp: 4, // 5 days -> ceil(3.5)
      damage: 0, // chores never hurt the boss directly
      hpMode: 'auto',
      charges: { [kid.id]: 2 },
    })
  })

  it('charges each child separately', () => {
    const a = addKid('A')
    const b = addKid('B')
    const chore = addDaily([a.id, b.id])
    // 2 kids * 5 days = 10 -> 7 hearts
    expect(get().completeChore(a.id, chore.id).bossCharged).toBe(2)
    expect(get().bosses[0].maxHp).toBe(7)
    expect(get().completeChore(b.id, chore.id).bossCharged).toBe(2)
    expect(get().bosses[0].charges).toEqual({ [a.id]: 2, [b.id]: 2 })
    expect(get().bosses[0].damage).toBe(0)
  })

  it('charges the all-done bonus too', () => {
    const kid = addKid()
    const one = addDaily([kid.id])
    const two = addDaily([kid.id], 2)
    expect(get().completeChore(kid.id, one.id).bossCharged).toBe(1)
    const r = get().completeChore(kid.id, two.id)
    expect(r.bonus).toBe(1)
    expect(r.bossCharged).toBe(3)
    expect(get().bosses[0].charges[kid.id]).toBe(4)
    expect(get().bosses[0].damage).toBe(0)
  })

  it('locks the boss HP once something is charged', () => {
    const kid = addKid()
    const chore = addDaily([kid.id], 3)
    get().completeChore(kid.id, chore.id)
    const hp = get().bosses[0].maxHp
    addDaily([kid.id], 3)
    get().ensureWeeklyBoss()
    expect(get().bosses[0].maxHp).toBe(hp)
  })

  it('charges nothing once the boss is defeated, but still gives treats', () => {
    at(2026, 11, 29)
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    expect(get().attackBoss(kid.id)).toEqual({ hit: true, defeated: true })
    const pocketBefore = pocket()
    const other = addDaily([kid.id], 2)
    const r = get().completeChore(kid.id, other.id)
    expect(r).toMatchObject({ ok: true, treats: 2, bossCharged: 0 })
    expect(pocket()).toBe(pocketBefore + 2)
    expect(get().bosses[0].charges).toEqual({})
  })

  it('returns zeros and creates nothing when the completion fails', () => {
    const kid = addKid()
    const r = get().completeChore(kid.id, 'nope')
    expect(r).toEqual({ ok: false, treats: 0, bonus: 0, bossCharged: 0 })
    expect(get().bosses).toEqual([])
  })

  it('applies the whole completion in one state change', () => {
    const kid = addKid()
    const chore = addDaily([kid.id])
    let calls = 0
    const unsub = useGameStore.subscribe((s) => {
      calls++
      expect(s.completions).toHaveLength(1)
      expect(s.bosses[0].charges[kid.id]).toBe(2)
      expect(s.children[0].pet.treatsInPocket).toBe(2)
      expect(s.children[0].lastBonusOn).toBe('2026-11-25')
    })
    get().completeChore(kid.id, chore.id)
    unsub()
    expect(calls).toBe(1)
  })
})

describe('attackBoss', () => {
  it('takes one bubble and one heart per tap', () => {
    const kid = addKid()
    const chore = addDaily([kid.id], 3)
    get().completeChore(kid.id, chore.id) // 4 bubbles
    expect(get().attackBoss(kid.id)).toEqual({ hit: true, defeated: false })
    expect(get().bosses[0]).toMatchObject({
      damage: 1,
      charges: { [kid.id]: 3 },
    })
  })

  it('does nothing without bubbles, a boss or a known child', () => {
    const kid = addKid()
    expect(get().attackBoss(kid.id)).toEqual({ hit: false, defeated: false })
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    expect(get().attackBoss('nope')).toEqual({ hit: false, defeated: false })
    const other = addKid('B')
    expect(get().attackBoss(other.id)).toEqual({ hit: false, defeated: false })
    expect(get().bosses[0].damage).toBe(0)
  })

  it('defeats on the last heart: a chest for every child, charges cleared', () => {
    const a = addKid('A')
    const b = addKid('B')
    const chore = addDaily([a.id, b.id], 3)
    // 2 * 3 * 5 = 30 -> 21 hearts
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    expect(get().bosses[0].maxHp).toBe(21)
    expect(get().bosses[0].charges).toEqual({ [a.id]: 4, [b.id]: 4 })
    let last = { hit: false, defeated: false }
    for (let i = 0; i < 4; i++) last = get().attackBoss(a.id)
    expect(last).toEqual({ hit: true, defeated: false })
    at(2026, 11, 26)
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    at(2026, 11, 27)
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    // 24 bubbles in all, 21 hearts: spend 20, then the last one wins.
    while (get().bosses[0].damage < 20) {
      const boss = get().bosses[0]
      const id = boss.charges[a.id] > 0 ? a.id : b.id
      expect(get().attackBoss(id).hit).toBe(true)
    }
    expect(get().bosses[0].defeatedAt).toBeNull()
    const id = get().bosses[0].charges[a.id] > 0 ? a.id : b.id
    expect(get().attackBoss(id)).toEqual({ hit: true, defeated: true })
    expect(get().bosses[0]).toMatchObject({
      damage: 21,
      chestChildIds: [a.id, b.id],
      charges: {},
    })
    expect(get().bosses[0].defeatedAt).not.toBeNull()
    expect(get().attackBoss(a.id).hit).toBe(false)
  })

  it('cleans up a removed child from the charges', () => {
    const a = addKid('A')
    const b = addKid('B')
    const chore = addDaily([a.id, b.id])
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    get().removeChild(a.id)
    expect(get().bosses[0].charges).toEqual({ [b.id]: 2 })
  })
})

describe('openChest', () => {
  const defeated = () => {
    at(2026, 11, 29)
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    get().attackBoss(kid.id)
    return kid
  }

  it('opens once for 3 treats', () => {
    const kid = defeated()
    const before = pocket()
    expect(get().openChest(kid.id, WS)).toEqual({ ok: true, treats: 3 })
    expect(pocket()).toBe(before + 3)
    expect(get().bosses[0].chestChildIds).toEqual([])
    expect(get().openChest(kid.id, WS)).toEqual({ ok: false, treats: 0 })
    expect(pocket()).toBe(before + 3)
  })

  it('can be opened in a later week without hurting the new boss', () => {
    const kid = defeated()
    at(2026, 12, 2)
    get().ensureWeeklyBoss()
    expect(get().bosses).toHaveLength(2)
    expect(get().bosses[1]).toMatchObject({
      weekStart: '2026-11-30',
      bossId: 'smulfursten',
      damage: 0,
    })
    expect(get().openChest(kid.id, WS).ok).toBe(true)
    expect(get().bosses[1].damage).toBe(0)
    expect(get().bosses[0].damage).toBe(1)
  })

  it('fails for an unknown week, unknown child or a child without a chest', () => {
    const kid = defeated()
    expect(get().openChest(kid.id, '2026-11-16')).toEqual({
      ok: false,
      treats: 0,
    })
    expect(get().openChest('nope', WS).ok).toBe(false)
  })

  it('is one state change', () => {
    const kid = defeated()
    let calls = 0
    const unsub = useGameStore.subscribe(() => calls++)
    get().openChest(kid.id, WS)
    unsub()
    expect(calls).toBe(1)
  })
})

describe('ensureWeeklyBoss', () => {
  it('does nothing without children', () => {
    addDaily([])
    get().ensureWeeklyBoss()
    expect(get().bosses).toEqual([])
  })

  it('creates a boss and notifies only when something changes', () => {
    const kid = addKid()
    addDaily([kid.id])
    let calls = 0
    const unsub = useGameStore.subscribe(() => calls++)
    get().ensureWeeklyBoss()
    expect(calls).toBe(1)
    expect(get().bosses[0].maxHp).toBe(4)
    const ref = get().bosses
    get().ensureWeeklyBoss()
    get().ensureWeeklyBoss()
    unsub()
    expect(calls).toBe(1)
    expect(get().bosses).toBe(ref)
  })

  it('creates no boss when nothing can be earned', () => {
    addKid()
    get().ensureWeeklyBoss()
    expect(get().bosses).toEqual([])
  })

  it('resizes an untouched boss when chores change', () => {
    const kid = addKid()
    addDaily([kid.id])
    get().ensureWeeklyBoss()
    addDaily([kid.id])
    get().ensureWeeklyBoss()
    expect(get().bosses[0].maxHp).toBe(7)
  })
})

describe('updateBoss', () => {
  const hitBoss = () => {
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id) // maxHp 4
    get().attackBoss(kid.id)
    get().attackBoss(kid.id) // damage 2
    return { kid, chore }
  }

  it('sets HP manually: rounded, at least damage + 1, at most 999', () => {
    hitBoss()
    get().updateBoss(WS, { maxHp: 10.4 })
    expect(get().bosses[0]).toMatchObject({ maxHp: 10, hpMode: 'manual' })
    get().updateBoss(WS, { maxHp: 10.5 })
    expect(get().bosses[0].maxHp).toBe(11)
    get().updateBoss(WS, { maxHp: 1 })
    expect(get().bosses[0].maxHp).toBe(3)
    get().updateBoss(WS, { maxHp: -5 })
    expect(get().bosses[0].maxHp).toBe(3)
    get().updateBoss(WS, { maxHp: 5000 })
    expect(get().bosses[0].maxHp).toBe(999)
  })

  it('ignores NaN and infinite HP', () => {
    hitBoss()
    for (const maxHp of [NaN, Infinity, -Infinity]) {
      get().updateBoss(WS, { maxHp })
      expect(get().bosses[0]).toMatchObject({ maxHp: 4, hpMode: 'auto' })
    }
  })

  it('manual HP is no longer auto-updated', () => {
    const kid = addKid()
    addDaily([kid.id])
    get().ensureWeeklyBoss()
    get().updateBoss(WS, { maxHp: 20 })
    at(2026, 11, 26)
    get().ensureWeeklyBoss()
    expect(get().bosses[0].maxHp).toBe(20)
  })

  it('ignores HP for a defeated boss but still edits the reward', () => {
    at(2026, 11, 29)
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    get().attackBoss(kid.id)
    expect(get().bosses[0].defeatedAt).not.toBeNull()
    get().updateBoss(WS, {
      maxHp: 50,
      familyReward: 'Glass',
      rewardGiven: true,
    })
    expect(get().bosses[0]).toMatchObject({
      maxHp: 1,
      hpMode: 'auto',
      familyReward: 'Glass',
      rewardGiven: true,
    })
  })

  it('trims, limits and clears the family reward', () => {
    hitBoss()
    get().updateBoss(WS, { familyReward: '  Glass på lördag  ' })
    expect(get().bosses[0].familyReward).toBe('Glass på lördag')
    get().updateBoss(WS, { familyReward: 'x'.repeat(100) })
    expect(get().bosses[0].familyReward).toBe('x'.repeat(60))
    get().updateBoss(WS, { familyReward: '   ' })
    expect(get().bosses[0].familyReward).toBeNull()
    get().updateBoss(WS, { familyReward: 'Bio' })
    get().updateBoss(WS, { familyReward: null })
    expect(get().bosses[0].familyReward).toBeNull()
  })

  it('leaves fields that are not in the patch alone', () => {
    hitBoss()
    get().updateBoss(WS, { familyReward: 'Bio' })
    get().updateBoss(WS, { rewardGiven: true })
    expect(get().bosses[0]).toMatchObject({
      familyReward: 'Bio',
      rewardGiven: true,
      maxHp: 4,
      hpMode: 'auto',
    })
  })

  it('ignores an unknown week', () => {
    hitBoss()
    const before = structuredClone(get().bosses)
    get().updateBoss('2020-01-06', { maxHp: 50, familyReward: 'x' })
    expect(get().bosses).toEqual(before)
  })
})

describe('resetBossHpToAuto', () => {
  it('recalculates at once when there is no damage', () => {
    const kid = addKid()
    addDaily([kid.id])
    get().ensureWeeklyBoss()
    get().updateBoss(WS, { maxHp: 50 })
    get().resetBossHpToAuto()
    expect(get().bosses[0]).toMatchObject({ maxHp: 4, hpMode: 'auto' })
  })

  it('keeps the damage taken and adds a fresh share when hit', () => {
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    get().attackBoss(kid.id)
    get().attackBoss(kid.id) // damage 2
    get().updateBoss(WS, { maxHp: 40 })
    at(2026, 11, 26) // Thu..Sun = 4 treats -> 3 hearts
    get().resetBossHpToAuto()
    expect(get().bosses[0]).toMatchObject({
      damage: 2,
      maxHp: 5,
      hpMode: 'auto',
    })
  })

  it('keeps at least one heart more than the damage when nothing is left', () => {
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id) // maxHp 4
    get().attackBoss(kid.id)
    get().attackBoss(kid.id) // damage 2
    get().archiveChore(chore.id)
    get().resetBossHpToAuto()
    expect(get().bosses[0]).toMatchObject({ maxHp: 3, hpMode: 'auto' })
  })

  it('is a no-op for a defeated boss', () => {
    at(2026, 11, 29)
    const kid = addKid()
    const chore = addDaily([kid.id])
    get().completeChore(kid.id, chore.id)
    get().attackBoss(kid.id)
    const ref = get().bosses
    get().resetBossHpToAuto()
    expect(get().bosses).toBe(ref)
  })

  it('is a no-op without a current boss', () => {
    const ref = get().bosses
    get().resetBossHpToAuto()
    expect(get().bosses).toBe(ref)
  })
})

describe('boss housekeeping', () => {
  it('removeChild drops the child from every chest list', () => {
    at(2026, 11, 29)
    const a = addKid('A')
    const b = addKid('B')
    const chore = addDaily([a.id, b.id])
    get().completeChore(a.id, chore.id)
    get().completeChore(b.id, chore.id)
    get().attackBoss(a.id)
    get().attackBoss(a.id)
    expect(get().bosses[0].chestChildIds).toEqual([a.id, b.id])
    const maxHp = get().bosses[0].maxHp
    get().removeChild(a.id)
    expect(get().bosses[0].chestChildIds).toEqual([b.id])
    expect(get().bosses[0].maxHp).toBe(maxHp)
    expect(get().openChest(a.id, WS).ok).toBe(false)
  })

  it('persists and resets bosses', () => {
    const kid = addKid()
    addDaily([kid.id])
    get().ensureWeeklyBoss()
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) as string)
    expect(parsed.state.bosses).toHaveLength(1)
    get().resetAll()
    expect(get().bosses).toEqual([])
  })
})
