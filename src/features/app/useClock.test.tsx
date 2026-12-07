import { act, render, screen } from '@testing-library/react'
import { resetClock, setClock } from '../../lib/clock'
import { useClock } from './useClock'

function Show() {
  const { today, hour } = useClock()
  return <p>{`${today} ${hour}`}</p>
}

afterEach(() => {
  vi.useRealTimers()
  resetClock()
})

describe('useClock', () => {
  it('moves on to the new day by itself', () => {
    vi.useFakeTimers()
    setClock(() => new Date(2026, 10, 29, 23, 59, 50))
    render(<Show />)
    expect(screen.getByText('2026-11-29 23')).toBeInTheDocument()
    setClock(() => new Date(2026, 10, 30, 0, 0, 5))
    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(screen.getByText('2026-11-30 0')).toBeInTheDocument()
  })

  it('updates at once when the tablet wakes up', () => {
    setClock(() => new Date(2026, 10, 29, 20, 0))
    render(<Show />)
    setClock(() => new Date(2026, 10, 30, 7, 0))
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(screen.getByText('2026-11-30 7')).toBeInTheDocument()
  })
})
