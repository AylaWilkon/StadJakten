import type { PuzzleLevel } from '../types'
import { swedishNumber } from './numbers'
import { COUNTABLE_PICTURES, type PictureId } from './pictures'
import { createRandom, int, pick, shuffle, type Random } from './random'
import type { Puzzle, PuzzleOption, PuzzleVisual } from './types'

export const MATH_TYPES = {
  1: ['count', 'piles', 'next', 'pattern', 'add5'],
  2: ['add20', 'sub20', 'pair10', 'double', 'extreme', 'neighbor'],
  3: ['add100', 'sub100', 'oddeven', 'half', 'table', 'tens'],
} as const

export type MathType = (typeof MATH_TYPES)[PuzzleLevel][number]

// ---------------------------------------------------------------- words

interface Word {
  one: string // with the right article
  many: string
  bare: string // capitalised, no article
}

const WORDS: Record<(typeof COUNTABLE_PICTURES)[number], Word> = {
  backpack: { one: 'en ryggsäck', many: 'ryggsäckar', bare: 'Ryggsäck' },
  boot: { one: 'en stövel', many: 'stövlar', bare: 'Stövel' },
  bucket: { one: 'en hink', many: 'hinkar', bare: 'Hink' },
  crown: { one: 'en krona', many: 'kronor', bare: 'Krona' },
  heart: { one: 'ett hjärta', many: 'hjärtan', bare: 'Hjärta' },
  key: { one: 'en nyckel', many: 'nycklar', bare: 'Nyckel' },
  strawberry: { one: 'en jordgubbe', many: 'jordgubbar', bare: 'Jordgubbe' },
  teddy: { one: 'en nalle', many: 'nallar', bare: 'Nalle' },
  toothbrush: {
    one: 'en tandborste',
    many: 'tandborstar',
    bare: 'Tandborste',
  },
}

/** Pictures that are single, countable things. */
export const MATH_PICTURES: PictureId[] = [...COUNTABLE_PICTURES]

const word = (p: PictureId): Word =>
  WORDS[p as (typeof COUNTABLE_PICTURES)[number]]
const sw = swedishNumber
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "en jordgubbe", "två jordgubbar". */
function phrase(n: number, p: PictureId): string {
  return n === 1 ? word(p).one : `${sw(n)} ${word(p).many}`
}

// ---------------------------------------------------------------- helpers

interface Draft {
  problem: string
  prompt: string
  spoken: string
  options: PuzzleOption[]
  answerId: string
  /** Words and digits the hint must not contain. */
  leak: string[]
  visual: PuzzleVisual | null
  /** Best first. The last one must not contain any number. */
  hints: string[]
  hintVisual: PuzzleVisual | null
  fact: string
}

function numberTokens(n: number): string[] {
  return n <= 100 ? [String(n), sw(n)] : [String(n)]
}

function mentions(text: string, tokens: string[]): boolean {
  return tokens.some((t) =>
    new RegExp(`(?<![\\p{L}\\d])${t}(?![\\p{L}\\d])`, 'iu').test(text),
  )
}

const unique = (xs: number[]) => [...new Set(xs)]

/**
 * Three number options: the answer and two wrong ones. The wrong ones are
 * taken from `plausible` first, and the answer's rank (lowest, middle,
 * highest) is chosen at random so it can't be guessed.
 */
function numeric(
  rnd: Random,
  answer: number,
  lo: number,
  hi: number,
  plausible: number[],
  step = 1,
): { options: PuzzleOption[]; answerId: string } {
  const ok = (x: number) =>
    Number.isInteger(x) && x >= lo && x <= hi && x !== answer
  const pref = unique(plausible.filter(ok))
  const near: number[] = []
  for (let d = 1; d <= 8; d++) near.push(answer - d * step, answer + d * step)
  const nearOk = near.filter(ok)
  const below = [
    ...shuffle(
      rnd,
      pref.filter((x) => x < answer),
    ),
    ...nearOk.filter((x) => x < answer && !pref.includes(x)),
  ]
  const above = [
    ...shuffle(
      rnd,
      pref.filter((x) => x > answer),
    ),
    ...nearOk.filter((x) => x > answer && !pref.includes(x)),
  ]
  const ranks = [0, 1, 2].filter(
    (r) => below.length >= r && above.length >= 2 - r,
  )
  if (ranks.length === 0) throw new Error('numeric: no room for options')
  const r = pick(rnd, ranks)
  const values = [answer, ...below.slice(0, r), ...above.slice(0, 2 - r)]
  const options = shuffle(
    rnd,
    values.map((v) => ({ id: String(v), text: String(v) })),
  )
  return { options, answerId: String(answer) }
}

function finish(level: PuzzleLevel, type: MathType, d: Draft): Puzzle {
  const hint = d.hints.find((h) => !mentions(h, d.leak)) ?? d.hints.at(-1)!
  return {
    key: `math:${type}:${d.problem}`,
    kind: 'math',
    level,
    prompt: d.prompt,
    spoken: d.spoken,
    options: d.options,
    answerId: d.answerId,
    visual: d.visual,
    hint,
    hintVisual: d.hintVisual,
    fact: d.fact,
  }
}

function numberDraft(
  rnd: Random,
  p: {
    problem: string
    prompt: string
    spoken: string
    answer: number
    lo: number
    hi: number
    plausible: number[]
    step?: number
    visual?: PuzzleVisual | null
    hints: string[]
    hintVisual?: PuzzleVisual | null
    fact: string
  },
): Draft {
  const o = numeric(rnd, p.answer, p.lo, p.hi, p.plausible, p.step)
  return {
    problem: p.problem,
    prompt: p.prompt,
    spoken: p.spoken,
    options: o.options,
    answerId: o.answerId,
    leak: numberTokens(p.answer),
    visual: p.visual ?? null,
    hints: p.hints,
    hintVisual: p.hintVisual ?? null,
    fact: p.fact,
  }
}

// ---------------------------------------------------------------- level 1

function count(rnd: Random): Draft {
  const n = int(rnd, 1, 10)
  const pic = pick(rnd, MATH_PICTURES)
  const w = word(pic)
  const text = `Hur många ${w.many} är det?`
  return numberDraft(rnd, {
    problem: `${pic}:${n}`,
    prompt: text,
    spoken: text,
    answer: n,
    lo: 1,
    hi: 10,
    plausible: [n - 1, n + 1, n - 2, n + 2],
    visual: { type: 'groups', groups: [n], picture: pic },
    hints: [
      `Peka på varje ${w.bare.toLowerCase()} och räkna högt. Ta en rad i taget.`,
    ],
    hintVisual: { type: 'frame', filled: n },
    fact: `Det är ${phrase(n, pic)}.`,
  })
}

function pileSizes(rnd: Random): number[] {
  for (let i = 0; i < 200; i++) {
    const s = [int(rnd, 1, 10), int(rnd, 1, 10), int(rnd, 1, 10)]
    const spread =
      Math.abs(s[0] - s[1]) >= 2 &&
      Math.abs(s[0] - s[2]) >= 2 &&
      Math.abs(s[1] - s[2]) >= 2
    if (spread) return s
  }
  return shuffle(rnd, [2, 5, 8])
}

function piles(rnd: Random): Draft {
  const most = rnd() < 0.5
  const pic = pick(rnd, MATH_PICTURES)
  const sizes = pileSizes(rnd)
  const target = most ? Math.max(...sizes) : Math.min(...sizes)
  const idx = sizes.indexOf(target)
  const labels = sizes.map((_, i) => `Hög ${i + 1}`)
  const text = `Vilken hög har ${most ? 'flest' : 'minst antal'} ${word(pic).many}?`
  return {
    problem: `${most ? 'most' : 'fewest'}:${pic}:${sizes.join('-')}`,
    prompt: text,
    spoken: text,
    // In the same order as the piles in the picture. Which pile is right varies.
    options: labels.map((text, i) => ({ id: `h${i + 1}`, text })),
    answerId: `h${idx + 1}`,
    leak: [labels[idx]],
    visual: { type: 'groups', groups: sizes, picture: pic, labels },
    hints: [
      most
        ? 'Para ihop en sak från varje hög i taget. Den hög som har saker kvar längst har flest.'
        : 'Para ihop en sak från varje hög i taget. Den hög som tar slut först har minst antal.',
    ],
    hintVisual: null,
    fact: `${labels[idx]} har ${most ? 'flest' : 'minst antal'}. Där finns ${phrase(target, pic)}.`,
  }
}

function next(rnd: Random): Draft {
  const n = int(rnd, 1, 9)
  return numberDraft(rnd, {
    problem: String(n),
    prompt: `Vilket tal kommer efter ${n}?`,
    spoken: `Vilket tal kommer efter ${sw(n)}?`,
    answer: n + 1,
    lo: 1,
    hi: 10,
    plausible: [n, n + 2, n - 1, n + 3],
    visual: { type: 'frame', filled: n },
    hints: [
      n === 1
        ? 'Säg ett högt. Vilket tal kommer sedan?'
        : `Räkna högt från ett upp till ${n}. Vilket tal säger du sedan?`,
    ],
    hintVisual: { type: 'frame', filled: n, added: 1 },
    fact: `Efter ${sw(n)} kommer ${sw(n + 1)}. Det är ett mer.`,
  })
}

const PATTERNS = [
  [0, 1],
  [0, 0, 1],
  [0, 1, 2],
]

function pattern(rnd: Random): Draft {
  const shape = pick(rnd, PATTERNS)
  const period = shape.length
  const k = Math.max(...shape) + 1
  const pool = shuffle(rnd, MATH_PICTURES)
  const used = pool.slice(0, k)
  const offset = int(rnd, 0, period - 1)
  const items = Array.from(
    { length: 2 * period + offset },
    (_, i) => used[shape[i % period]],
  )
  const answer = used[shape[offset]]
  const wrong = shuffle(
    rnd,
    pool.filter((p) => p !== answer),
  ).slice(0, 2)
  const options = shuffle(
    rnd,
    [answer, ...wrong].map((p) => ({
      id: p,
      text: word(p).bare,
      picture: p,
    })),
  )
  const text = 'Vilken bild passar i den tomma rutan?'
  return {
    problem: items.join('-'),
    prompt: text,
    spoken: text,
    options,
    answerId: answer,
    leak: [word(answer).bare, word(answer).many],
    visual: { type: 'pattern', items },
    hints: [
      'Peka på varje bild från början och säg vad den heter. Då hör du hur mönstret upprepas.',
    ],
    hintVisual: null,
    fact: `Mönstret upprepas hela tiden, så härnäst kommer ${word(answer).one}.`,
  }
}

function add5(rnd: Random): Draft {
  const a = int(rnd, 1, 4)
  const b = int(rnd, 1, 5 - a)
  const sum = a + b
  const pic = pick(rnd, MATH_PICTURES)
  return numberDraft(rnd, {
    problem: `${a}+${b}`,
    prompt: `${a} + ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} plus ${sw(b)}?`,
    answer: sum,
    lo: 1,
    hi: 10,
    plausible: [sum - 1, sum + 1, a, b, sum + 2],
    visual: { type: 'groups', groups: [a, b], picture: pic, op: '+' },
    hints: [
      `Räkna alla ${word(pic).many} tillsammans. Börja i första högen och fortsätt i nästa.`,
    ],
    hintVisual: { type: 'frame', filled: a, added: b },
    fact: `${a} + ${b} = ${sum}. ${cap(phrase(a, pic))} och ${phrase(b, pic)} är tillsammans ${phrase(sum, pic)}.`,
  })
}

// ---------------------------------------------------------------- level 2

function add20(rnd: Random): Draft {
  const sum = int(rnd, 5, 20)
  const a = int(rnd, 1, sum - 1)
  const b = sum - a
  const hints: string[] = []
  // Making ten helps when both numbers are below ten, starting from the larger
  // one. With 3 + 11 it's easier to start at 11 and count on.
  const big = Math.max(a, b)
  const small = Math.min(a, b)
  if (big < 10 && sum > 10 && a !== b) {
    const need = 10 - big
    hints.push(
      `Fyll upp till tio först: ${big} + ${need} = 10. Sedan är det ${small - need} kvar att lägga till.`,
    )
  }
  if (a === b)
    hints.push(`Det är dubbelt så mycket som ${a}. Tänk ${a} och ${a} igen.`)
  else
    hints.push(
      `Börja på det största talet, ${big}. Räkna sedan ${small} steg framåt.`,
    )
  hints.push('Dela upp det ena talet i mindre bitar. Lägg till en bit i taget.')
  return numberDraft(rnd, {
    problem: `${a}+${b}`,
    prompt: `${a} + ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} plus ${sw(b)}?`,
    answer: sum,
    lo: 0,
    hi: 20,
    plausible: [sum - 1, sum + 1, sum - 2, sum + 2, sum - 10, sum + 10, a - b],
    hints,
    hintVisual: { type: 'frame', filled: big, added: small },
    fact: `${a} + ${b} = ${sum}. Du kan också tänka ${b} + ${a}.`,
  })
}

function sub20(rnd: Random): Draft {
  const a = int(rnd, 5, 20)
  const b = int(rnd, 1, a - 1)
  const res = a - b
  const hints: string[] = []
  // The easiest way depends on the numbers: a few steps back, a few steps up
  // between two close numbers, or by way of ten.
  if (b <= 3)
    hints.push(`Börja på ${a} och räkna ${b} steg bakåt. Var hamnar du?`)
  else if (res <= 3)
    hints.push(`Räkna uppåt från ${b} till ${a}. Hur många steg blir det?`)
  else if (a > 10 && b > a - 10) {
    const need = a - 10
    hints.push(
      `Ta bort till tio först: ${a} − ${need} = 10. Sedan är det ${b - need} kvar att ta bort.`,
    )
  }
  hints.push(`Räkna uppåt från ${b} till ${a}. Hur många steg blir det?`)
  hints.push('Räkna bakåt steg för steg, eller tänk på vad som är kvar.')
  return numberDraft(rnd, {
    problem: `${a}-${b}`,
    prompt: `${a} − ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} minus ${sw(b)}?`,
    answer: res,
    lo: 0,
    hi: 20,
    plausible: [res - 1, res + 1, res - 2, res + 2, res + 10, res - 10, a + b],
    hints,
    hintVisual: {
      type: 'takeaway',
      total: a,
      removed: b,
      picture: 'strawberry',
    },
    fact: `${a} − ${b} = ${res}. Du kan också tänka ${res} + ${b} = ${a}.`,
  })
}

function pair10(rnd: Random): Draft {
  const a = int(rnd, 1, 9)
  const ans = 10 - a
  return numberDraft(rnd, {
    problem: `${a}`,
    prompt: `${a} + ? = 10`,
    spoken: `${cap(sw(a))} plus vad är lika med tio?`,
    answer: ans,
    lo: 0,
    hi: 20,
    plausible: [ans - 1, ans + 1, a, ans + 2, ans - 2, 10 + a],
    hints: [
      a === 1
        ? 'Tänk på en ruta med tio platser, där en är full. Hur många är tomma?'
        : `Tänk på en ruta med tio platser, där ${a} är fulla. Hur många är tomma?`,
      'Tänk på en ruta med tio platser, där några är fulla. Hur många är tomma?',
    ],
    hintVisual: { type: 'frame', filled: a },
    fact: `${a} + ${ans} = 10. ${a} och ${ans} är talkamrater till tio.`,
  })
}

function double(rnd: Random): Draft {
  const a = int(rnd, 1, 10)
  const ans = 2 * a
  return numberDraft(rnd, {
    problem: `${a}`,
    prompt: `Vad är dubbelt så mycket som ${a}?`,
    spoken: `Vad är dubbelt så mycket som ${sw(a)}?`,
    answer: ans,
    lo: 0,
    hi: 30,
    plausible: [ans - 1, ans + 1, a, ans + 2, ans - 2, 3 * a],
    hints: [
      `Dubbelt betyder lika mycket en gång till. Tänk ${a} och ${a} tillsammans.`,
      'Dubbelt betyder lika mycket en gång till. Lägg ihop talet med sig självt.',
    ],
    hintVisual: {
      type: 'groups',
      groups: [a, a],
      picture: 'strawberry',
      op: '+',
    },
    fact: `${a} + ${a} = ${ans}. Dubbelt så mycket som ${a} är ${ans}.`,
  })
}

function distinctNumbers(
  rnd: Random,
  count: number,
  lo: number,
  hi: number,
): number[] {
  const out: number[] = []
  while (out.length < count) {
    const x = int(rnd, lo, hi)
    if (!out.includes(x)) out.push(x)
  }
  return out
}

const listWords = (xs: number[]) =>
  `${xs
    .slice(0, -1)
    .map((x) => sw(x))
    .join(', ')} eller ${sw(xs.at(-1)!)}`
const listDigits = (xs: number[]) =>
  `${xs.slice(0, -1).join(', ')} eller ${xs.at(-1)}`

function extreme(rnd: Random): Draft {
  const variant = pick(rnd, ['max', 'min', 'mid'] as const)
  const shown = distinctNumbers(rnd, 3, 10, 99)
  const sorted = [...shown].sort((x, y) => x - y)
  const ans =
    variant === 'max' ? sorted[2] : variant === 'min' ? sorted[0] : sorted[1]
  const q =
    variant === 'max'
      ? 'Vilket tal är störst'
      : variant === 'min'
        ? 'Vilket tal är minst'
        : 'Vilket tal ligger mellan de andra två'
  const tens = shown.map((x) => Math.floor(x / 10))
  const tensText = `${tens.slice(0, -1).join(', ')} och ${tens.at(-1)}`
  const rule =
    variant === 'max'
      ? 'Flest tiotal ger det största talet, och är de lika många jämför du entalen.'
      : variant === 'min'
        ? 'Minst antal tiotal ger det minsta talet, och är de lika många jämför du entalen.'
        : 'Hitta det största och det minsta, så är det talet mellan dem du söker.'
  return {
    problem: `${variant}:${sorted.join('-')}`,
    prompt: `${q}: ${listDigits(shown)}?`,
    spoken: `${q}: ${listWords(shown)}?`,
    options: shuffle(
      rnd,
      shown.map((x) => ({ id: String(x), text: String(x) })),
    ),
    answerId: String(ans),
    leak: numberTokens(ans),
    visual: null,
    hints: [
      `Jämför tiotalen: ${tensText}. ${rule}`,
      `Titta på första siffran i varje tal. ${rule}`,
    ],
    hintVisual: null,
    fact: `${ans} är rätt. Från minst till störst: ${sorted.join(', ')}.`,
  }
}

function neighbor(rnd: Random): Draft {
  const after = rnd() < 0.5
  const n = after ? int(rnd, 10, 98) : int(rnd, 11, 98)
  const ans = after ? n + 1 : n - 1
  const hints: string[] = []
  if (after && n % 10 === 9)
    hints.push(`Efter ${n} byter man tiotal. Tänk på hur nästa tiotal börjar.`)
  else if (!after && n % 10 === 0)
    hints.push(
      `Går du bakåt från ${n} hamnar du på det förra tiotalet. Vilket tal är sist där?`,
    )
  else
    hints.push(
      after
        ? `Ta ett steg framåt från ${n}. Tiotalet är detsamma och entalet blir ett mer.`
        : `Ta ett steg bakåt från ${n}. Tiotalet är detsamma och entalet blir ett mindre.`,
    )
  hints.push('Ta ett steg på talraden. Vilket håll ska du gå?')
  const text = after
    ? {
        p: `Vilket tal kommer efter ${n}?`,
        s: `Vilket tal kommer efter ${sw(n)}?`,
      }
    : {
        p: `Vilket tal kommer före ${n}?`,
        s: `Vilket tal kommer före ${sw(n)}?`,
      }
  return numberDraft(rnd, {
    problem: `${after ? 'after' : 'before'}:${n}`,
    prompt: text.p,
    spoken: text.s,
    answer: ans,
    lo: 0,
    hi: 100,
    plausible: [ans + 1, ans - 1, ans + 10, ans - 10, n, after ? n + 2 : n - 2],
    hints,
    // The line goes on past the number, so the child can see where the
    // answer belongs. Only the numbers on the other side are written out.
    hintVisual: {
      type: 'numberline',
      from: n - 2,
      to: n + 2,
      marks: after ? [n - 2, n - 1, n] : [n, n + 1, n + 2],
    },
    fact: after ? `Efter ${n} kommer ${ans}.` : `Före ${n} kommer ${ans}.`,
  })
}

// ---------------------------------------------------------------- level 3

function add100(rnd: Random): Draft {
  const wantCross = rnd() < 0.5
  let a = 0
  let b = 0
  for (let i = 0; i < 60; i++) {
    a = int(rnd, 11, 90)
    b = int(rnd, 2, 100 - a)
    if ((a % 10) + (b % 10) >= 10 === wantCross) break
  }
  const sum = a + b
  const cross = (a % 10) + (b % 10) >= 10
  const bt = b - (b % 10)
  const bo = b % 10
  const need = 10 - (a % 10)
  const hints: string[] = []
  if (cross && b > need)
    hints.push(
      `Gå först upp till nästa tiotal: ${a} + ${need} = ${a + need}. Sedan är det ${b - need} kvar att lägga till.`,
    )
  if (!cross && bt > 0 && bo > 0)
    hints.push(
      `Dela upp ${b} i ${bt} och ${bo}. Lägg först till ${bt} och sedan ${bo}.`,
    )
  hints.push(
    'Dela upp talen i tiotal och ental. Lägg ihop tiotalen först och sedan entalen.',
  )
  return numberDraft(rnd, {
    problem: `${a}+${b}`,
    prompt: `${a} + ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} plus ${sw(b)}?`,
    answer: sum,
    lo: 0,
    hi: 100,
    plausible: [sum - 1, sum + 1, sum - 10, sum + 10, a - b],
    hints,
    hintVisual:
      cross && b > need && a + need !== sum
        ? {
            type: 'numberline',
            from: a,
            to: a + need,
            marks: [a, a + need],
            jumps: [{ from: a, to: a + need }],
          }
        : null,
    fact: `${a} + ${b} = ${sum}. Du kan också tänka ${b} + ${a}.`,
  })
}

function sub100(rnd: Random): Draft {
  const wantCross = rnd() < 0.5
  let a = 0
  let b = 0
  for (let i = 0; i < 60; i++) {
    a = int(rnd, 21, 100)
    b = int(rnd, 2, a - 1)
    if (b % 10 > a % 10 === wantCross) break
  }
  const res = a - b
  const cross = b % 10 > a % 10
  const bt = b - (b % 10)
  const bo = b % 10
  const down = a % 10
  const hints: string[] = []
  // Close numbers are easiest counted upwards. Going by way of a whole ten
  // only helps when the first number isn't a whole ten already.
  const close = res <= 10
  const viaTen = !close && cross && down > 0
  if (close)
    hints.push(`Räkna uppåt från ${b} till ${a}. Hur många steg blir det?`)
  if (viaTen)
    hints.push(
      `Gå först ner till närmaste tiotal: ${a} − ${down} = ${a - down}. Sedan är det ${b - down} kvar att ta bort.`,
    )
  if (bt > 0 && bo > 0)
    hints.push(
      `Dela upp ${b} i ${bt} och ${bo}. Ta först bort ${bt} och sedan ${bo}.`,
    )
  hints.push(
    'Dela upp det du tar bort i tiotal och ental. Ta bort ett i taget.',
  )
  return numberDraft(rnd, {
    problem: `${a}-${b}`,
    prompt: `${a} − ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} minus ${sw(b)}?`,
    answer: res,
    lo: 0,
    hi: 100,
    plausible: [res - 1, res + 1, res - 10, res + 10, a + b],
    hints,
    hintVisual:
      viaTen && a - down !== res
        ? {
            type: 'numberline',
            from: a - down,
            to: a,
            marks: [a - down, a],
            jumps: [{ from: a, to: a - down }],
          }
        : null,
    fact: `${a} − ${b} = ${res}. Du kan också tänka ${res} + ${b} = ${a}.`,
  })
}

function oddeven(rnd: Random): Draft {
  const odd = rnd() < 0.5
  const parity = (want: number, taken: number[]): number => {
    for (;;) {
      const x = int(rnd, 11, 99)
      if (x % 2 === want && !taken.includes(x)) return x
    }
  }
  const target = odd ? 1 : 0
  const ans = parity(target, [])
  const w1 = parity(1 - target, [])
  const w2 = parity(1 - target, [w1])
  const shown = shuffle(rnd, [ans, w1, w2])
  const sorted = [...shown].sort((x, y) => x - y)
  const q = odd ? 'Vilket av talen är udda' : 'Vilket av talen är jämnt'
  const lasts = shown.map((x) => x % 10)
  const lastText = `${lasts.slice(0, -1).join(', ')} och ${lasts.at(-1)}`
  return {
    problem: `${odd ? 'odd' : 'even'}:${sorted.join('-')}`,
    prompt: `${q}: ${listDigits(shown)}?`,
    spoken: `${q}: ${listWords(shown)}?`,
    options: shuffle(
      rnd,
      shown.map((x) => ({ id: String(x), text: String(x) })),
    ),
    answerId: String(ans),
    leak: numberTokens(ans),
    visual: null,
    hints: [
      `Titta på sista siffran i varje tal: ${lastText}. ${odd ? 'Udda tal slutar på 1, 3, 5, 7 eller 9.' : 'Jämna tal slutar på 0, 2, 4, 6 eller 8.'}`,
    ],
    hintVisual: null,
    fact: `Talet ${ans} är ${odd ? 'udda' : 'jämnt'} eftersom det slutar på ${ans % 10}. ${w1} och ${w2} är ${odd ? 'jämna' : 'udda'}.`,
  }
}

function half(rnd: Random): Draft {
  const ans = int(rnd, 1, 20)
  const n = 2 * ans
  return numberDraft(rnd, {
    problem: `${n}`,
    prompt: `Hälften av ${n} = ?`,
    spoken: `Hur mycket är hälften av ${sw(n)}?`,
    answer: ans,
    lo: 0,
    hi: 100,
    plausible: [ans - 1, ans + 1, ans - 2, ans + 2, n, ans + 10, ans - 10],
    hints: [`Tänk: vilket tal plus samma tal blir ${n}?`],
    hintVisual: null,
    fact: `Hälften av ${n} är ${ans}, för ${ans} + ${ans} = ${n}.`,
  })
}

function table(rnd: Random): Draft {
  const a = pick(rnd, [2, 5, 10])
  const b = int(rnd, 1, 10)
  const ans = a * b
  const hints: string[] = []
  if (a === 2) hints.push(`Tänk dubbelt: ${b} + ${b}.`)
  if (a === 5)
    hints.push(
      `Hoppa 5 i taget på talraden: 5, 10, 15. Fortsätt tills du har hoppat ${b} gånger.`,
    )
  if (a === 10)
    hints.push(
      `Hoppa 10 i taget på talraden: 10, 20, 30. Fortsätt tills du har hoppat ${b} gånger.`,
    )
  hints.push(
    a === 2
      ? 'Det är dubbelt så mycket. Lägg ihop talet med sig självt.'
      : a === 5
        ? 'Hoppa i lika stora steg på talraden. Hoppa så många gånger som det andra talet säger.'
        : 'Tänk på tiotal. Hur många tior blir det?',
  )
  return numberDraft(rnd, {
    problem: `${a}x${b}`,
    prompt: `${a} × ${b} = ?`,
    spoken: `Hur mycket är ${sw(a)} gånger ${sw(b)}?`,
    answer: ans,
    lo: 0,
    hi: 100,
    plausible: [ans - a, ans + a, ans - 1, ans + 1, a + b, ans + 10, ans - 10],
    hints,
    hintVisual:
      ans > 50
        ? null
        : a === 2
          ? // "Think double: 6 + 6" is two rows of six, not six rows of two.
            { type: 'rows', rows: 2, perRow: b, picture: 'strawberry' }
          : { type: 'rows', rows: b, perRow: a, picture: 'strawberry' },
    fact: `${a} × ${b} = ${ans}. Du kan också tänka ${b} × ${a}.`,
  })
}

function tens(rnd: Random): Draft {
  const a = 10 * int(rnd, 1, 8)
  const b = 10 * int(rnd, 1, Math.min(9, (100 - a) / 10))
  const s = a + b
  const missingFirst = rnd() < 0.5
  const prompt = missingFirst ? `? + ${b} = ${s}` : `${s} − ? = ${b}`
  const spoken = missingFirst
    ? `Vilket tal plus ${sw(b)} är lika med ${sw(s)}?`
    : `${cap(sw(s))} minus vilket tal är lika med ${sw(b)}?`
  return numberDraft(rnd, {
    problem: missingFirst ? `?+${b}=${s}` : `${s}-?=${b}`,
    prompt,
    spoken,
    answer: a,
    lo: 0,
    hi: 100,
    plausible: [a - 10, a + 10, a - 20, a + 20, b, s],
    step: 10,
    hints: [
      `Tänk i tiotal: Du har ${b / 10} tiotal. Hur många fler behövs för att det ska bli ${s / 10} tiotal?`,
      'Tänk i tiotal. Hur många tiotal behövs för att det ska stämma?',
    ],
    hintVisual: null,
    fact: missingFirst
      ? `${a} + ${b} = ${s}. ${a / 10} tiotal och ${b / 10} tiotal är ${s / 10} tiotal.`
      : `${s} − ${a} = ${b}. Du kan också tänka ${a} + ${b} = ${s}.`,
  })
}

// ---------------------------------------------------------------- public API

const GENERATORS: Record<MathType, (rnd: Random) => Draft> = {
  count,
  piles,
  next,
  pattern,
  add5,
  add20,
  sub20,
  pair10,
  double,
  extreme,
  neighbor,
  add100,
  sub100,
  oddeven,
  half,
  table,
  tens,
}

/** A puzzle of a chosen type. Used by createMathPuzzle and by tests. */
export function createMathPuzzleOfType(
  level: PuzzleLevel,
  type: MathType,
  seed: string,
): Puzzle {
  const rnd = createRandom(`${seed}|${level}|${type}`)
  return finish(level, type, GENERATORS[type](rnd))
}

/**
 * How many fixed puzzles there are of each type. The set is fixed so that
 * every text can be read by the narrator's recorded voice. Changing the
 * number or a generator means new texts, which need new audio files.
 */
export const MATH_POOL_SIZE = 24

/** Puzzle number n (0 to MATH_POOL_SIZE - 1) of a type. */
export function poolMathPuzzle(
  level: PuzzleLevel,
  type: MathType,
  n: number,
): Puzzle {
  return createMathPuzzleOfType(level, type, `pool${n}`)
}

/** One of the fixed puzzles. Fully determined by level and seed. */
export function createMathPuzzle(level: PuzzleLevel, seed: string): Puzzle {
  const rnd = createRandom(`${seed}|${level}|type`)
  const type = pick(rnd, MATH_TYPES[level])
  return poolMathPuzzle(level, type, int(rnd, 0, MATH_POOL_SIZE - 1))
}
