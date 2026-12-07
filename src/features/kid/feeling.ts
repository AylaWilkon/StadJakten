import type { PetFeeling } from '../../lib/sound'
import type { Mood } from '../../lib/types'

/** Which little sound a monster makes in each mood. */
export const FEELING: Record<Mood, PetFeeling> = {
  happy: 'happy',
  hungry: 'hungry',
  sleeping: 'sleepy',
}
