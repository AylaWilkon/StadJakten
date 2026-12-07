/**
 * Pictures that puzzles can show. The lib layer only knows the ids; the UI
 * maps each one to an illustration.
 */
export const PICTURE_IDS = [
  'backpack',
  'bed',
  'books',
  'boot',
  'bucket',
  'crown',
  'cutlery',
  'dogBowl',
  'heart',
  'key',
  'laundryBasket',
  'mittens',
  'moon',
  'plant',
  'plate',
  'seedling',
  'shoes',
  'soap',
  'socks',
  'sponge',
  'strawberry',
  'teddy',
  'toothbrush',
  'vacuum',
  'window',
] as const

export type PictureId = (typeof PICTURE_IDS)[number]

/**
 * The only pictures that may be used when a child counts things. Each one
 * clearly shows ONE thing. Pictures such as a pair of socks or a row of books
 * must never be counted: a child who counts four socks in two pictures is right.
 */
export const COUNTABLE_PICTURES = [
  'backpack',
  'boot',
  'bucket',
  'crown',
  'heart',
  'key',
  'strawberry',
  'teddy',
  'toothbrush',
] as const satisfies readonly PictureId[]
