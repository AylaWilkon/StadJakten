import {
  daysBetween,
  isoWeekday,
  parseISODate,
  toISODate,
  weekStart,
} from './dates'

describe('dates', () => {
  it('toISODate uses local date and zero-pads', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(toISODate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })

  it('parseISODate returns local midnight', () => {
    const d = parseISODate('2026-03-08')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([
      2026, 2, 8, 0,
    ])
  })

  it('isoWeekday maps Mon=1 … Sun=7', () => {
    expect(isoWeekday('2026-11-23')).toBe(1) // Monday
    expect(isoWeekday('2026-11-28')).toBe(6) // Saturday
    expect(isoWeekday('2026-11-29')).toBe(7) // Sunday
  })

  it('weekStart returns the Monday', () => {
    expect(weekStart('2026-11-23')).toBe('2026-11-23') // Monday itself
    expect(weekStart('2026-11-25')).toBe('2026-11-23')
    expect(weekStart('2026-11-29')).toBe('2026-11-23') // Sunday belongs to previous Monday
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(weekStart('2027-01-01')).toBe('2026-12-28') // across year boundary
  })

  it('daysBetween counts whole days', () => {
    expect(daysBetween('2026-11-28', '2026-11-28')).toBe(0)
    expect(daysBetween('2026-11-28', '2026-11-30')).toBe(2)
    expect(daysBetween('2026-11-30', '2026-11-28')).toBe(-2)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
  })

  it('daysBetween is DST-safe', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2) // EU spring forward 29 Mar
    expect(daysBetween('2026-03-08', '2026-03-09')).toBe(1) // US spring forward 8 Mar
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2) // EU fall back 25 Oct
    expect(daysBetween('2026-01-01', '2027-01-01')).toBe(365)
  })
})
