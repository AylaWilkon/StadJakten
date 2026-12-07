import { getMood } from './mood'

describe('getMood', () => {
  it('happy when fed today', () => {
    expect(getMood('2026-11-28', '2026-11-28')).toBe('happy')
  })
  it('hungry when never fed', () => {
    expect(getMood(null, '2026-11-28')).toBe('hungry')
  })
  it('hungry when fed yesterday', () => {
    expect(getMood('2026-11-27', '2026-11-28')).toBe('hungry')
  })
  it('sleeping when fed 2+ days ago', () => {
    expect(getMood('2026-11-26', '2026-11-28')).toBe('sleeping')
    expect(getMood('2026-01-01', '2026-11-28')).toBe('sleeping')
  })
  it('handles month boundaries', () => {
    expect(getMood('2026-10-31', '2026-11-01')).toBe('hungry')
  })
})
