import type { ISODate, TodayChore } from '../types'

/** Extra treats for finishing every chore of the day. */
export const ALL_DONE_BONUS = 1

/** True when there is at least one chore, all are done, and no bonus was given today. */
export function earnsAllDoneBonus(
  entries: TodayChore[],
  lastBonusOn: ISODate | null,
  today: ISODate,
): boolean {
  return (
    entries.length > 0 && entries.every((e) => e.done) && lastBonusOn !== today
  )
}
