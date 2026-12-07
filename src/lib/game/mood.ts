import type { ISODate, Mood } from '../types'
import { daysBetween } from './dates'

export function getMood(lastFedOn: ISODate | null, today: ISODate): Mood {
  if (lastFedOn === null) return 'hungry'
  const days = daysBetween(lastFedOn, today)
  if (days <= 0) return 'happy'
  if (days === 1) return 'hungry'
  return 'sleeping'
}
