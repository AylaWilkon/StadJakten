import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  window.addEventListener('orientationchange', onChange)
  return () => {
    window.removeEventListener('resize', onChange)
    window.removeEventListener('orientationchange', onChange)
  }
}

// A string so that useSyncExternalStore compares snapshots by value.
const snapshot = () => `${window.innerWidth}x${window.innerHeight}`

/** Viewport size. Updates on resize and when the tablet is rotated. */
export function useViewport(): { width: number; height: number } {
  const [width, height] = useSyncExternalStore(subscribe, snapshot)
    .split('x')
    .map(Number)
  return { width, height }
}
