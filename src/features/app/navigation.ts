import { create } from 'zustand'

/**
 * App navigation. The game runs as a kiosk-style app on a shared tablet,
 * so navigation is plain in-memory state – no URLs.
 */
export type Screen =
  | { name: 'who' }
  | { name: 'pet'; childId: string }
  | { name: 'chores'; childId: string }
  | { name: 'boss'; childId: string }
  | { name: 'puzzle'; childId: string; slot: number }
  | { name: 'parent' }

interface NavState {
  screen: Screen
  go: (screen: Screen) => void
  home: () => void
}

export const useNav = create<NavState>()((set) => ({
  screen: { name: 'who' },
  go: (screen) => set({ screen }),
  home: () => set({ screen: { name: 'who' } }),
}))
