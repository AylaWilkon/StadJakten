export interface PetArtProps {
  stage: 0 | 1 | 2 | 3 | 4 // 0 ägg, 1 bebis, 2 liten, 3 stor, 4 mästare
  mood: 'happy' | 'hungry' | 'sleeping'
  color: string
  size?: number
  chewing?: boolean
  className?: string
}

export const STAGE_NAMES = ['Ägg', 'Bebis', 'Liten', 'Stor', 'Mästare'] as const
export const MOOD_NAMES = {
  happy: 'glad',
  hungry: 'hungrig',
  sleeping: 'sover',
} as const
export const SCALES = [1, 0.55, 0.7, 0.85, 1]
export const INK = '#2d2440'

/** Scales around the ground contact point so pets grow upwards. */
export function groundScale(stage: PetArtProps['stage']): string {
  return `translate(100 180) scale(${SCALES[stage]}) translate(-100 -180)`
}

export function petLabel(
  species: string,
  stage: PetArtProps['stage'],
  mood: PetArtProps['mood'],
): string {
  return `${species}, steg ${STAGE_NAMES[stage]}, ${MOOD_NAMES[mood]}`
}

/** Root class list. `slug` is the lowercase species name. */
export function petClassName(
  slug: string,
  mood: PetArtProps['mood'],
  chewing: boolean,
  className?: string,
): string {
  return [
    'pet-svg',
    `${slug}-svg`,
    `${slug}-mood-${mood}`,
    `pet-mood-${mood}`,
    chewing ? `${slug}-chewing pet-chewing` : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
}
