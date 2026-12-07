import type { PuzzleVisual } from '../../lib/puzzles/types'

/**
 * What to do or look at. Never a count and never the answer: the labels are
 * the same for every number. (For someone who cannot see the pictures, counting
 * them by ear is not possible here, and that is accepted: the answer is never
 * given away to everyone else.)
 */
export function visualLabel(visual: PuzzleVisual): string {
  switch (visual.type) {
    case 'groups':
      if (visual.op)
        return 'Bilder i högar. Plustecknet visar att högarna ska läggas ihop.'
      if (visual.labels)
        return 'Bilder i högar. Varje hög har sitt namn. Titta på alla högarna.'
      return 'Bilder att räkna. Peka på varje bild och räkna högt.'
    case 'takeaway':
      return 'Bilder där några är överstrukna. De överstrukna är borttagna.'
    case 'frame':
      return visual.added
        ? 'Rutnät med gula brickor. De blå brickorna kommer till.'
        : 'Rutnät med gula brickor. Brickorna fyller rutorna från vänster.'
    case 'numberline':
      return 'Tallinje med små tal-lappar. Pilarna visar hur man hoppar på linan.'
    case 'pattern':
      return 'Rad med bilder som upprepas. Sista rutan är tom.'
    case 'rows':
      return 'Bilder i rader. Alla raderna har lika många bilder.'
    default: {
      const unreachable: never = visual
      return unreachable
    }
  }
}
