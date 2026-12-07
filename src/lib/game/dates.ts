import type { ISODate } from '../types'

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date (not UTC). */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local midnight of the given date. */
export function parseISODate(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 1 = Monday … 7 = Sunday */
export function isoWeekday(date: ISODate): number {
  const d = parseISODate(date).getDay()
  return d === 0 ? 7 : d
}

/** The Monday of the week containing `date`. */
export function weekStart(date: ISODate): ISODate {
  const d = parseISODate(date)
  d.setDate(d.getDate() - (isoWeekday(date) - 1))
  return toISODate(d)
}

/** b - a in whole days, DST-safe. */
export function daysBetween(a: ISODate, b: ISODate): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round(
    (Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000,
  )
}
