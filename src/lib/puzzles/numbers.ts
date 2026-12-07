const ONES = [
  'noll',
  'ett',
  'två',
  'tre',
  'fyra',
  'fem',
  'sex',
  'sju',
  'åtta',
  'nio',
  'tio',
  'elva',
  'tolv',
  'tretton',
  'fjorton',
  'femton',
  'sexton',
  'sjutton',
  'arton',
  'nitton',
]
const TENS = [
  '',
  '',
  'tjugo',
  'trettio',
  'fyrtio',
  'femtio',
  'sextio',
  'sjuttio',
  'åttio',
  'nittio',
]

/** A whole number 0-100 as Swedish words, e.g. 21 -> "tjugoett". */
export function swedishNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100)
    throw new RangeError(`swedishNumber: ${n}`)
  if (n === 100) return 'hundra'
  if (n < 20) return ONES[n]
  const rest = n % 10
  return TENS[Math.floor(n / 10)] + (rest === 0 ? '' : ONES[rest])
}
