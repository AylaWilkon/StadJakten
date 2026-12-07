import { useLayoutEffect } from 'react'

/**
 * Starts at the top of the page whenever `view` changes. All screens share one
 * page, so without this a new screen would open where the last one was left.
 */
export function useScrollTop(view: unknown) {
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0
  }, [view])
}
