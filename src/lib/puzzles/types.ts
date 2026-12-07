import type { PuzzleKind, PuzzleLevel } from '../types'
import type { PictureId } from './pictures'

export type PuzzleVisual =
  | {
      type: 'groups'
      groups: number[]
      picture: PictureId
      labels?: string[]
      op?: '+'
    }
  | { type: 'takeaway'; total: number; removed: number; picture: PictureId }
  | { type: 'frame'; filled: number; added?: number }
  | {
      type: 'numberline'
      from: number
      to: number
      marks: number[]
      jumps?: { from: number; to: number }[]
    }
  | { type: 'pattern'; items: PictureId[] }
  | { type: 'rows'; rows: number; perRow: number; picture: PictureId }

export interface PuzzleOption {
  id: string
  text: string
  picture?: PictureId
}

export interface Puzzle {
  key: string
  kind: PuzzleKind
  level: PuzzleLevel
  prompt: string
  spoken: string
  options: PuzzleOption[]
  answerId: string
  visual: PuzzleVisual | null
  hint: string
  hintVisual: PuzzleVisual | null
  fact: string
}
