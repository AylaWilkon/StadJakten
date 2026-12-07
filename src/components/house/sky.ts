export type SkyPeriod = 'morning' | 'day' | 'evening' | 'night'

export function skyPeriod(hour: number): SkyPeriod {
  const h = ((Math.floor(hour) % 24) + 24) % 24
  if (h >= 5 && h < 10) return 'morning'
  if (h < 17 && h >= 10) return 'day'
  if (h >= 17 && h < 21) return 'evening'
  return 'night'
}

/** Strong sky colours for the window picture. */
export const WINDOW_SKY: Record<SkyPeriod, string> = {
  morning: '#f6c9a8',
  day: '#8cc4dd',
  evening: '#eeb08a',
  night: '#2f3f6b',
}

/**
 * Sky colours behind text in the yard and front scenes. Night stays light
 * enough for dark ink text (5.4:1).
 */
export const SCENE_SKY: Record<SkyPeriod, string> = {
  morning: '#f6c9a8',
  day: '#8cc4dd',
  evening: '#eeb08a',
  night: '#8a9ec9',
}
