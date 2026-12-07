import { parseISODate, toISODate } from '../../lib/game/dates'
import type { ISODate } from '../../lib/types'

const MONTHS = [
  'januari',
  'februari',
  'mars',
  'april',
  'maj',
  'juni',
  'juli',
  'augusti',
  'september',
  'oktober',
  'november',
  'december',
]

export function pendingRewardsLabel(count: number): string {
  return count === 1
    ? '1 belöning att dela ut'
    : `${count} belöningar att dela ut`
}

/** "Veckan 23–29 november", or "Veckan 30 november – 6 december". */
export function weekLabel(weekStart: ISODate): string {
  const first = parseISODate(weekStart)
  const last = parseISODate(weekStart)
  last.setDate(last.getDate() + 6)
  if (Number.isNaN(first.getTime())) return `Veckan ${toISODate(new Date())}`
  const a = `${first.getDate()} ${MONTHS[first.getMonth()]}`
  const b = `${last.getDate()} ${MONTHS[last.getMonth()]}`
  if (first.getMonth() === last.getMonth())
    return `Veckan ${first.getDate()}–${b}`
  return `Veckan ${a} – ${b}`
}
