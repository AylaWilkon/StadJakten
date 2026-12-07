import { useSyncExternalStore } from 'react'
import { now } from '../../lib/clock'
import { toISODate } from '../../lib/game/dates'
import type { ISODate } from '../../lib/types'

const CHECK_EVERY_MS = 30_000

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, CHECK_EVERY_MS)
  document.addEventListener('visibilitychange', onChange)
  window.addEventListener('focus', onChange)
  return () => {
    window.clearInterval(id)
    document.removeEventListener('visibilitychange', onChange)
    window.removeEventListener('focus', onChange)
  }
}

// A string, so that useSyncExternalStore can compare snapshots by value.
function snapshot(): string {
  const d = now()
  return `${toISODate(d)}|${d.getHours()}`
}

/**
 * Today's date and hour. Re-renders when either changes, so a tablet that is
 * left on overnight wakes up to a new day without anyone touching it.
 */
export function useClock(): { today: ISODate; hour: number } {
  const [today, hour] = useSyncExternalStore(subscribe, snapshot).split('|')
  return { today, hour: Number(hour) }
}
