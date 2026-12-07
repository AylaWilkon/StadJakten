import { normalizeEmoji } from '../../components/icons/choreKeys'

/** Swedish names for the picker's pictures. Keys are the saved emoji. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['🛏️', 'Säng'],
  ['🧸', 'Nallebjörn'],
  ['👕', 'Tröja'],
  ['🍽️', 'Tallrik'],
  ['🧽', 'Svamp'],
  ['🪥', 'Tandborste'],
  ['👟', 'Sko'],
  ['🪴', 'Blomma'],
  ['🍴', 'Bestick'],
  ['🧹', 'Dammsugare'],
  ['🧦', 'Strumpor'],
  ['🗑️', 'Återvinning'],
  ['🧺', 'Tvättkorg'],
  ['🐶', 'Hund'],
  ['🐱', 'Katt'],
  ['📚', 'Böcker'],
  ['🎒', 'Ryggsäck'],
  ['🧴', 'Tvål'],
  ['🚿', 'Dusch'],
  ['🪣', 'Hink'],
  ['🥾', 'Känga'],
  ['🧤', 'Vantar'],
  ['🪟', 'Fönster'],
  ['🌱', 'Planta'],
]

const LABELS = new Map(PAIRS.map(([e, l]) => [normalizeEmoji(e), l]))

export function choreIconLabel(icon: string): string {
  return LABELS.get(normalizeEmoji(icon)) ?? 'Egen bild'
}
