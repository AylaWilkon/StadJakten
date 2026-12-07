import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

// A string, so that useSyncExternalStore can compare snapshots by value.
function snapshot(): string {
  return `${window.innerWidth}x${window.innerHeight}`
}

export interface Viewport {
  w: number
  h: number
}

/** The window size. Updates when the tablet is rotated or resized. */
export function useViewport(): Viewport {
  const [w, h] = useSyncExternalStore(subscribe, snapshot).split('x')
  return { w: Number(w), h: Number(h) }
}

const MAX_PET = 300
const BOWL_MIN = 150
const BOWL_MAX = 230

const CHEST_W = 100

/**
 * The floor row of the pet's room: the rug (with the pet on it) next to the
 * bowl, and the chest too when the screen is wide enough. Mirrors the CSS of
 * .house-bowl. On narrow screens the chest wraps under the rug instead.
 */
export function roomLayout(
  { w, h }: Viewport,
  hasChest: boolean,
  thoughtHeight = 0,
): { pet: number; rug: number } {
  const room = Math.min(w, 960) - 36 // .screen-content padding
  const bowl = Math.min(BOWL_MAX, Math.max(BOWL_MIN, w * 0.42))
  const chest = hasChest && w >= 600 ? CHEST_W : 0
  const avail = room - bowl - chest - 12
  const pet = Math.round(
    Math.max(
      110,
      Math.min(MAX_PET, h * 0.32 - thoughtHeight * 0.6, avail / 1.25),
    ),
  )
  const rug = Math.round(Math.min(avail, pet * 1.5))
  return { pet, rug }
}

/**
 * Width of the thought bubble above the pet. Small on phones, otherwise it
 * grows with the height of the screen.
 */
export function thoughtWidth({ w, h }: Viewport): number {
  if (w < 600) return 100
  return Math.round(Math.max(130, Math.min(190, h * 0.2)))
}

/** The bubble's art is 220 wide and 150 high. */
export function thoughtHeightFor(width: number): number {
  return Math.round((width * 150) / 220)
}

/** Pet size in a celebration: a share of the height, so no scrolling. */
export function partyPetSize({ w, h }: Viewport, heightShare = 0.34): number {
  return Math.round(Math.max(96, Math.min(w * 0.7, h * heightShare, 400)))
}

const HEADER_H = 110
const DOOR_GAP = 16
const DOOR_MIN = 140
const DOOR_MAX = 300

/** How many doors of this width fit next to each other in the hallway. */
export function doorsPerRow({ w }: Viewport, door: number): number {
  const room = Math.min(w, 960) - 36 // .screen-content padding
  return Math.max(1, Math.floor((room + 12) / (door + 12)))
}

/**
 * How wide each door in the hallway may be so that all of them fit on screen
 * without scrolling (doors are about 1.42 times as tall as wide).
 */
export function hallDoorWidth(vp: Viewport, count: number): number {
  const { w, h } = vp
  const floor = h * (w > h ? 0.38 : 0.42)
  const free = h - HEADER_H - 8 - floor * 0.15
  for (let door = DOOR_MAX; door > DOOR_MIN; door -= 4) {
    const perRow = doorsPerRow(vp, door)
    const rows = Math.ceil(Math.max(1, count) / perRow)
    if (rows * (door * 1.42 + 24) + (rows - 1) * DOOR_GAP <= free) return door
  }
  return DOOR_MIN
}
