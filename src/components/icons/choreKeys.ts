/** The emoji the saved data uses as a chore's icon key, mapped to our drawing. */
export type ChoreArtName =
  | 'bed'
  | 'teddy'
  | 'shirt'
  | 'table'
  | 'sponge'
  | 'toothbrush'
  | 'shoes'
  | 'plant'
  | 'cutlery'
  | 'vacuum'
  | 'socks'
  | 'recycling'
  | 'basket'
  | 'dog'
  | 'cat'
  | 'books'
  | 'backpack'
  | 'soap'
  | 'shower'
  | 'bucket'
  | 'boot'
  | 'mittens'
  | 'window'
  | 'seedling'

/** Removes the emoji variation selector so both spellings match. */
export function normalizeEmoji(icon: string): string {
  return icon.replace(/️/g, '')
}

const PAIRS: readonly (readonly [string, ChoreArtName])[] = [
  ['🛏️', 'bed'],
  ['🧸', 'teddy'],
  ['👕', 'shirt'],
  ['🍽️', 'table'],
  ['🧽', 'sponge'],
  ['🪥', 'toothbrush'],
  ['👟', 'shoes'],
  ['🪴', 'plant'],
  ['🍴', 'cutlery'],
  ['🧹', 'vacuum'],
  ['🧦', 'socks'],
  ['🗑️', 'recycling'],
  ['🧺', 'basket'],
  ['🐶', 'dog'],
  ['🐱', 'cat'],
  ['📚', 'books'],
  ['🎒', 'backpack'],
  ['🧴', 'soap'],
  ['🚿', 'shower'],
  ['🪣', 'bucket'],
  ['🥾', 'boot'],
  ['🧤', 'mittens'],
  ['🪟', 'window'],
  ['🌱', 'seedling'],
]

export const CHORE_ART_BY_EMOJI: ReadonlyMap<string, ChoreArtName> = new Map(
  PAIRS.map(([emoji, name]) => [normalizeEmoji(emoji), name]),
)

/** Every emoji (normalised, no variation selector) that has its own illustration. */
export const CHORE_ICON_KEYS: readonly string[] = PAIRS.map(([emoji]) =>
  normalizeEmoji(emoji),
)
