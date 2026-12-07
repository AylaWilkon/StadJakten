import type { Stage } from '../types'

export const STAGE_THRESHOLDS = [0, 3, 12, 35, 80] as const
export const STAGE_NAMES = ['Ägg', 'Bebis', 'Liten', 'Stor', 'Mästare'] as const

export function getStage(treatsEaten: number): Stage {
  let stage = 0
  for (let i = 0; i < STAGE_THRESHOLDS.length; i++) {
    if (treatsEaten >= STAGE_THRESHOLDS[i]) stage = i
  }
  return stage as Stage
}

export function getStageProgress(treatsEaten: number): {
  stage: Stage
  intoStage: number
  neededForNext: number | null
  fraction: number
} {
  const stage = getStage(treatsEaten)
  const intoStage = treatsEaten - STAGE_THRESHOLDS[stage]
  if (stage === 4) return { stage, intoStage, neededForNext: null, fraction: 1 }
  const neededForNext = STAGE_THRESHOLDS[stage + 1] - STAGE_THRESHOLDS[stage]
  return {
    stage,
    intoStage,
    neededForNext,
    fraction: intoStage / neededForNext,
  }
}
