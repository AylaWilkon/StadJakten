import { toISODate } from './game/dates'
import type { ISODate } from './types'

const realNow = () => new Date()
let source: () => Date = realNow

export function now(): Date {
  return source()
}

export function setClock(fn: () => Date): void {
  source = fn
}

export function resetClock(): void {
  source = realNow
}

export function today(): ISODate {
  return toISODate(now())
}
