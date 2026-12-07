import {
  getStage,
  getStageProgress,
  STAGE_NAMES,
  STAGE_THRESHOLDS,
} from './growth'

describe('growth', () => {
  it('has thresholds and names', () => {
    expect(STAGE_THRESHOLDS).toEqual([0, 3, 12, 35, 80])
    expect(STAGE_NAMES).toHaveLength(5)
  })

  it.each([
    [0, 0],
    [2, 0],
    [3, 1],
    [11, 1],
    [12, 2],
    [34, 2],
    [35, 3],
    [79, 3],
    [80, 4],
    [500, 4],
  ])('getStage(%i) = %i', (eaten, stage) => {
    expect(getStage(eaten)).toBe(stage)
  })

  it('progress at start', () => {
    expect(getStageProgress(0)).toEqual({
      stage: 0,
      intoStage: 0,
      neededForNext: 3,
      fraction: 0,
    })
  })

  it('progress mid-stage', () => {
    const p = getStageProgress(2)
    expect(p.stage).toBe(0)
    expect(p.intoStage).toBe(2)
    expect(p.fraction).toBeCloseTo(2 / 3)
  })

  it('progress resets at a threshold', () => {
    expect(getStageProgress(3)).toEqual({
      stage: 1,
      intoStage: 0,
      neededForNext: 9,
      fraction: 0,
    })
    const p = getStageProgress(11)
    expect(p.stage).toBe(1)
    expect(p.fraction).toBeCloseTo(8 / 9)
  })

  it('progress at last stage', () => {
    expect(getStageProgress(79).stage).toBe(3)
    expect(getStageProgress(80)).toEqual({
      stage: 4,
      intoStage: 0,
      neededForNext: null,
      fraction: 1,
    })
    expect(getStageProgress(500)).toMatchObject({
      stage: 4,
      neededForNext: null,
      fraction: 1,
    })
  })
})
