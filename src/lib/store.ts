import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { now, today } from './clock'
import { newId } from './id'
import { daysBetween, toISODate } from './game/dates'
import { ALL_DONE_BONUS, earnsAllDoneBonus } from './game/bonus'
import { CHORE_LIBRARY } from './game/choreLibrary'
import {
  CHEST_TREATS,
  attackBoss,
  chargeBoss,
  ensureBoss,
  getCurrentBoss,
  possibleTreats,
  suggestedHp,
} from './game/boss'
import { getStage } from './game/growth'
import { isValidPin } from './game/pin'
import { getTodaysChores } from './game/schedule'
import {
  DEFAULT_PUZZLES,
  getDailyPuzzles,
  normalizePuzzles,
  PUZZLE_TREATS,
} from './puzzles/daily'
import {
  gameStorage,
  migrate,
  STORAGE_KEY,
  STORAGE_VERSION,
  withPuzzleFields,
} from './storage/persist'
import type {
  Child,
  Chore,
  ChoreSize,
  Completion,
  PuzzleResult,
  PuzzleSettings,
  Settings,
  Species,
  Stage,
  WeeklyBoss,
  ISODate,
} from './types'

const MAX_BOSS_HP = 999
const MAX_REWARD_LENGTH = 60
const KEEP_RESULT_DAYS = 60

export const PET_COLORS: string[] = [
  '#ff6b6b',
  '#ffa94d',
  '#ffd43b',
  '#69db7c',
  '#4dabf7',
  '#da77f2',
]

export interface GameState {
  children: Child[]
  chores: Chore[]
  completions: Completion[]
  bosses: WeeklyBoss[]
  puzzleResults: PuzzleResult[]
  settings: Settings

  isSetUp: () => boolean
  setPin: (pin: string) => void
  checkPin: (pin: string) => boolean
  setSettings: (patch: Partial<Omit<Settings, 'pin'>>) => void
  addChild: (input: {
    name: string
    color: string
    species: Species
    petName: string
    puzzles?: PuzzleSettings
  }) => Child
  updateChild: (
    id: string,
    patch: {
      name?: string
      color?: string
      petName?: string
      species?: Species
      puzzles?: Partial<PuzzleSettings>
    },
  ) => void
  removeChild: (id: string) => void
  addChore: (input: Omit<Chore, 'id' | 'archived'>) => Chore
  updateChore: (id: string, patch: Partial<Omit<Chore, 'id'>>) => void
  archiveChore: (id: string) => void
  addChoresFromLibrary: (
    items: { templateId: string; childIds: string[]; size?: ChoreSize }[],
  ) => Chore[]
  completeChore: (
    childId: string,
    choreId: string,
  ) => {
    ok: boolean
    treats: number
    bonus: number
    bossCharged: number
  }
  attackBoss: (childId: string) => { hit: boolean; defeated: boolean }
  ensureWeeklyBoss: () => void
  openChest: (
    childId: string,
    weekStart: ISODate,
  ) => { ok: boolean; treats: number }
  updateBoss: (
    weekStart: ISODate,
    patch: {
      maxHp?: number
      familyReward?: string | null
      rewardGiven?: boolean
    },
  ) => void
  resetBossHpToAuto: () => void
  solvePuzzle: (
    childId: string,
    slot: number,
    key: string,
    tries: number,
  ) => { ok: boolean; treats: number }
  feedPet: (childId: string) => { ok: boolean; evolved: boolean; stage: Stage }
  resetAll: () => void
}

const initialData = (): Pick<
  GameState,
  | 'children'
  | 'chores'
  | 'completions'
  | 'bosses'
  | 'puzzleResults'
  | 'settings'
> => ({
  children: [],
  chores: [],
  completions: [],
  bosses: [],
  puzzleResults: [],
  settings: { pin: null, soundOn: true, speechOn: true, voiceUri: null },
})

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      ...initialData(),

      isSetUp: () => get().settings.pin !== null && get().children.length > 0,

      setPin: (pin) => {
        if (!isValidPin(pin)) throw new Error('PIN måste vara exakt 4 siffror')
        set((s) => ({ settings: { ...s.settings, pin } }))
      },

      checkPin: (pin) => {
        const current = get().settings.pin
        return current !== null && current === pin
      },

      setSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      addChild: ({ name, color, species, petName, puzzles }) => {
        const child: Child = {
          id: newId(),
          name,
          color,
          pet: {
            species,
            name: petName,
            color,
            treatsEaten: 0,
            treatsInPocket: 0,
            lastFedOn: null,
            unlockedItems: [],
            equippedItems: [],
          },
          badges: [],
          lastBonusOn: null,
          puzzles: normalizePuzzles(puzzles ?? DEFAULT_PUZZLES),
          createdAt: now().toISOString(),
        }
        set((s) => ({ children: [...s.children, child] }))
        return child
      },

      updateChild: (id, patch) =>
        set((s) => ({
          children: s.children.map((c) => {
            if (c.id !== id) return c
            return {
              ...c,
              name: patch.name ?? c.name,
              color: patch.color ?? c.color,
              pet: {
                ...c.pet,
                name: patch.petName ?? c.pet.name,
                species: patch.species ?? c.pet.species,
                color: patch.color ?? c.pet.color,
              },
              puzzles: patch.puzzles
                ? normalizePuzzles({
                    ...normalizePuzzles(c.puzzles),
                    ...Object.fromEntries(
                      Object.entries(patch.puzzles).filter(
                        ([, v]) => v !== undefined,
                      ),
                    ),
                  })
                : c.puzzles,
            }
          }),
        })),

      removeChild: (id) =>
        set((s) => ({
          children: s.children.filter((c) => c.id !== id),
          chores: s.chores.map((c) => ({
            ...c,
            childIds: c.childIds.filter((cid) => cid !== id),
          })),
          completions: s.completions.filter((c) => c.childId !== id),
          puzzleResults: s.puzzleResults.filter((r) => r.childId !== id),
          bosses: s.bosses.map((b) => ({
            ...b,
            chestChildIds: b.chestChildIds.filter((cid) => cid !== id),
            charges: Object.fromEntries(
              Object.entries(b.charges).filter(([cid]) => cid !== id),
            ),
          })),
        })),

      addChore: (input) => {
        const chore: Chore = {
          ...input,
          id: newId(),
          archived: false,
        }
        set((s) => ({ chores: [...s.chores, chore] }))
        return chore
      },

      updateChore: (id, patch) =>
        set((s) => ({
          chores: s.chores.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      archiveChore: (id) =>
        set((s) => ({
          chores: s.chores.map((c) =>
            c.id === id ? { ...c, archived: true } : c,
          ),
        })),

      addChoresFromLibrary: (items) => {
        const created: Chore[] = []
        for (const item of items) {
          const tpl = CHORE_LIBRARY.find((t) => t.id === item.templateId)
          if (!tpl) continue
          created.push({
            id: newId(),
            icon: tpl.icon,
            title: tpl.title,
            childIds: item.childIds,
            size: item.size ?? tpl.size,
            schedule: { kind: 'daily' },
            requiresApproval: false,
            archived: false,
          })
        }
        set((s) => ({ chores: [...s.chores, ...created] }))
        return created
      },

      completeChore: (childId, choreId) => {
        const { chores, completions, children, bosses } = get()
        const nowDate = now()
        const day = toISODate(nowDate)
        const entry = getTodaysChores(chores, completions, childId, day).find(
          (t) => t.chore.id === choreId,
        )
        if (!entry || entry.done || !children.some((c) => c.id === childId)) {
          return {
            ok: false,
            treats: 0,
            bonus: 0,
            bossCharged: 0,
          }
        }
        const treats = entry.chore.size
        // TODO(M5): respect chore.requiresApproval (create 'pending' completions).
        const child = children.find((c) => c.id === childId)!
        const after = getTodaysChores(
          chores,
          [
            ...completions,
            {
              id: '',
              choreId,
              childId,
              date: day,
              status: 'approved',
              treats,
              createdAt: '',
            },
          ],
          childId,
          day,
        )
        const bonus = earnsAllDoneBonus(after, child.lastBonusOn, day)
          ? ALL_DONE_BONUS
          : 0
        const completion: Completion = {
          id: newId(),
          choreId,
          childId,
          date: day,
          status: 'approved',
          treats,
          createdAt: nowDate.toISOString(),
        }
        const childIds = children.map((c) => c.id)
        // The boss is sized from the state before this completion.
        const ensured = ensureBoss(bosses, chores, completions, childIds, day)
        const charge = chargeBoss(ensured, treats + bonus, childId, day)
        set((s) => ({
          completions: [...s.completions, completion],
          bosses: charge.bosses,
          children: s.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  lastBonusOn: bonus > 0 ? day : c.lastBonusOn,
                  pet: {
                    ...c.pet,
                    treatsInPocket: c.pet.treatsInPocket + treats + bonus,
                  },
                }
              : c,
          ),
        }))
        return {
          ok: true,
          treats,
          bonus,
          bossCharged: charge.charged,
        }
      },

      attackBoss: (childId) => {
        const { bosses, children } = get()
        if (!children.some((c) => c.id === childId))
          return { hit: false, defeated: false }
        const res = attackBoss(
          bosses,
          childId,
          children.map((c) => c.id),
          today(),
          now().toISOString(),
        )
        if (res.hit) set({ bosses: res.bosses })
        return { hit: res.hit, defeated: res.defeated }
      },

      ensureWeeklyBoss: () => {
        const { bosses, chores, completions, children } = get()
        if (children.length === 0) return
        const next = ensureBoss(
          bosses,
          chores,
          completions,
          children.map((c) => c.id),
          today(),
        )
        if (next !== bosses) set({ bosses: next })
      },

      openChest: (childId, weekStart) => {
        const { bosses, children } = get()
        const boss = bosses.find((b) => b.weekStart === weekStart)
        if (
          !boss ||
          !boss.chestChildIds.includes(childId) ||
          !children.some((c) => c.id === childId)
        )
          return { ok: false, treats: 0 }
        set((s) => ({
          bosses: s.bosses.map((b) =>
            b.weekStart === weekStart
              ? {
                  ...b,
                  chestChildIds: b.chestChildIds.filter((id) => id !== childId),
                }
              : b,
          ),
          children: s.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  pet: {
                    ...c.pet,
                    treatsInPocket: c.pet.treatsInPocket + CHEST_TREATS,
                  },
                }
              : c,
          ),
        }))
        return { ok: true, treats: CHEST_TREATS }
      },

      updateBoss: (weekStart, patch) =>
        set((s) => ({
          bosses: s.bosses.map((b) => {
            if (b.weekStart !== weekStart) return b
            const next = { ...b }
            if (
              patch.maxHp !== undefined &&
              Number.isFinite(patch.maxHp) &&
              b.defeatedAt === null
            ) {
              next.maxHp = Math.max(
                b.damage + 1,
                Math.min(MAX_BOSS_HP, Math.round(patch.maxHp)),
              )
              next.hpMode = 'manual'
            }
            if (patch.familyReward !== undefined) {
              const text = (patch.familyReward ?? '')
                .trim()
                .slice(0, MAX_REWARD_LENGTH)
                .trim()
              next.familyReward = text === '' ? null : text
            }
            if (patch.rewardGiven !== undefined)
              next.rewardGiven = patch.rewardGiven
            return next
          }),
        })),

      resetBossHpToAuto: () => {
        const { bosses, chores, completions, children } = get()
        const day = today()
        const boss = getCurrentBoss(bosses, day)
        if (!boss || boss.defeatedAt !== null) return
        const hp = suggestedHp(
          possibleTreats(
            chores,
            completions,
            children.map((c) => c.id),
            day,
          ),
        )
        let maxHp = boss.maxHp
        if (boss.damage === 0) {
          if (hp > 0) maxHp = hp
        } else {
          maxHp = Math.max(boss.damage + 1, boss.damage + hp)
        }
        set({
          bosses: bosses.map((b) =>
            b === boss ? { ...b, hpMode: 'auto', maxHp } : b,
          ),
        })
      },

      solvePuzzle: (childId, slot, key, tries) => {
        const none = { ok: false, treats: 0 }
        const nowDate = now()
        const day = toISODate(nowDate)
        const { children, chores, completions, puzzleResults } = get()
        const child = children.find((c) => c.id === childId)
        if (!child || !Number.isInteger(slot)) return none
        const entry = getDailyPuzzles({
          child,
          chores,
          completions,
          results: puzzleResults,
          today: day,
        }).find((d) => d.slot === slot)
        if (!entry || entry.solved || entry.puzzle.key !== key) return none
        const result: PuzzleResult = {
          id: newId(),
          childId,
          date: day,
          slot,
          key,
          kind: entry.puzzle.kind,
          level: entry.puzzle.level,
          tries: Number.isFinite(tries)
            ? Math.min(99, Math.max(1, Math.round(tries)))
            : 1,
          createdAt: nowDate.toISOString(),
        }
        set((s) => ({
          puzzleResults: [
            ...s.puzzleResults.filter(
              (r) => daysBetween(r.date, day) <= KEEP_RESULT_DAYS,
            ),
            result,
          ],
          children: s.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  pet: {
                    ...c.pet,
                    treatsInPocket: c.pet.treatsInPocket + PUZZLE_TREATS,
                  },
                }
              : c,
          ),
        }))
        return { ok: true, treats: PUZZLE_TREATS }
      },

      feedPet: (childId) => {
        const child = get().children.find((c) => c.id === childId)
        if (!child) return { ok: false, evolved: false, stage: 0 }
        const before = getStage(child.pet.treatsEaten)
        if (child.pet.treatsInPocket <= 0)
          return { ok: false, evolved: false, stage: before }
        const eaten = child.pet.treatsEaten + 1
        const stage = getStage(eaten)
        const day = today()
        set((s) => ({
          children: s.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  pet: {
                    ...c.pet,
                    treatsEaten: eaten,
                    treatsInPocket: c.pet.treatsInPocket - 1,
                    lastFedOn: day,
                  },
                }
              : c,
          ),
        }))
        return { ok: true, evolved: stage > before, stage }
      },

      resetAll: () => set(initialData()),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: gameStorage,
      migrate: (persisted, version) => migrate(persisted, version) as GameState,
      partialize: (s) => ({
        children: s.children,
        chores: s.chores,
        completions: s.completions,
        bosses: s.bosses,
        puzzleResults: s.puzzleResults,
        settings: s.settings,
      }),
      merge: (persisted, current) =>
        typeof persisted === 'object' && persisted !== null
          ? ({
              ...current,
              ...withPuzzleFields(persisted as Record<string, unknown>),
            } as GameState)
          : current,
    },
  ),
)
