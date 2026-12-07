export type ISODate = string // 'YYYY-MM-DD' local date
export type Species = 'dammis' | 'bubblis' | 'moppis'
export type Stage = 0 | 1 | 2 | 3 | 4 // ägg, bebis, liten, stor, mästare
export type Mood = 'happy' | 'hungry' | 'sleeping'
export type ChoreSize = 1 | 2 | 3
export type ChoreSchedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 1 = mån … 7 = sön
  | { kind: 'weekly' }
  | { kind: 'once' }

export interface Pet {
  species: Species
  name: string
  color: string
  treatsEaten: number
  treatsInPocket: number
  lastFedOn: ISODate | null
  unlockedItems: string[]
  equippedItems: string[]
}

export interface Child {
  id: string
  name: string
  color: string
  pet: Pet
  badges: string[]
  lastBonusOn: ISODate | null
  puzzles: PuzzleSettings
  createdAt: string
}

/** 1 = about 5-6 years, 2 = about 7, 3 = about 8. Chosen by the parent. */
export type PuzzleLevel = 1 | 2 | 3
export type PuzzleKind = 'math' | 'quiz'

/** Per child. With both kinds off, the child gets no puzzles. */
export interface PuzzleSettings {
  math: boolean
  quiz: boolean
  level: PuzzleLevel
  perDay: number // 1..5
}

/** A solved puzzle. At most one per child, date and slot. */
export interface PuzzleResult {
  id: string
  childId: string
  date: ISODate
  slot: number // 0..perDay-1
  key: string
  kind: PuzzleKind
  level: PuzzleLevel
  tries: number // 1 = solved on the first try
  createdAt: string
}

export interface Chore {
  id: string
  icon: string
  title: string
  childIds: string[]
  size: ChoreSize
  schedule: ChoreSchedule
  requiresApproval: boolean
  archived: boolean
}

export interface Completion {
  id: string
  choreId: string
  childId: string
  date: ISODate
  status: 'pending' | 'approved' | 'rejected'
  treats: number
  createdAt: string
}

export interface Settings {
  pin: string | null
  soundOn: boolean
  speechOn: boolean
  /** Chosen device voice for parent-written text. null = automatic. */
  voiceUri: string | null
}

export interface ChoreTemplate {
  id: string
  icon: string
  title: string
  size: ChoreSize
  suggestedFor: 'all' | 'older'
}

export interface TodayChore {
  chore: Chore
  done: boolean
}

export type BossId =
  'dammrattekungen' | 'smulfursten' | 'strumptrollet' | 'lerklumpen'

/** The family's shared weekly goal. At most one per weekStart. */
export interface WeeklyBoss {
  weekStart: ISODate // Monday
  bossId: BossId
  maxHp: number
  damage: number // 0..maxHp
  hpMode: 'auto' | 'manual'
  familyReward: string | null
  rewardGiven: boolean
  defeatedAt: string | null
  chestChildIds: string[] // children with an unopened chest
  charges: Record<string, number> // bubbles waiting per child
}
