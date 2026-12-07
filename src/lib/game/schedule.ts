import type { Chore, Completion, ISODate, TodayChore } from '../types'
import { isoWeekday, weekStart } from './dates'

function relevant(completions: Completion[], childId: string, choreId: string) {
  return completions.filter(
    (c) =>
      c.childId === childId && c.choreId === choreId && c.status !== 'rejected',
  )
}

/** Whether the chore counts as done for the child today (same rules as getTodaysChores). */
export function isChoreDoneToday(
  chore: Chore,
  completions: Completion[],
  childId: string,
  today: ISODate,
): boolean {
  const mine = relevant(completions, childId, chore.id)
  if (chore.schedule.kind === 'weekly') {
    const ws = weekStart(today)
    return mine.some((c) => weekStart(c.date) === ws)
  }
  return mine.some((c) => c.date === today)
}

export function getTodaysChores(
  chores: Chore[],
  completions: Completion[],
  childId: string,
  today: ISODate,
): TodayChore[] {
  const result: TodayChore[] = []
  for (const chore of chores) {
    if (chore.archived || !chore.childIds.includes(childId)) continue
    const s = chore.schedule
    if (s.kind === 'weekdays' && !s.days.includes(isoWeekday(today))) continue
    if (s.kind === 'once') {
      const mine = relevant(completions, childId, chore.id)
      if (mine.some((c) => c.date < today)) continue
    }
    result.push({
      chore,
      done: isChoreDoneToday(chore, completions, childId, today),
    })
  }
  return result
}
