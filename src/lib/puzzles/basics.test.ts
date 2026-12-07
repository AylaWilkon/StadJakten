import { swedishNumber } from './numbers'
import { createRandom, int, pick, shuffle } from './random'

describe('swedishNumber', () => {
  it('writes numbers as Swedish words', () => {
    const cases: [number, string][] = [
      [0, 'noll'],
      [1, 'ett'],
      [2, 'två'],
      [7, 'sju'],
      [10, 'tio'],
      [11, 'elva'],
      [12, 'tolv'],
      [13, 'tretton'],
      [17, 'sjutton'],
      [18, 'arton'],
      [19, 'nitton'],
      [20, 'tjugo'],
      [21, 'tjugoett'],
      [22, 'tjugotvå'],
      [37, 'trettiosju'],
      [40, 'fyrtio'],
      [58, 'femtioåtta'],
      [66, 'sextiosex'],
      [79, 'sjuttionio'],
      [80, 'åttio'],
      [99, 'nittionio'],
      [100, 'hundra'],
    ]
    for (const [n, w] of cases) expect(swedishNumber(n)).toBe(w)
  })

  it('has a unique word without digits for every number 0-100', () => {
    const words = Array.from({ length: 101 }, (_, n) => swedishNumber(n))
    expect(new Set(words).size).toBe(101)
    for (const w of words) expect(w).toMatch(/^\p{L}+$/u)
  })

  it('rejects numbers it cannot write', () => {
    expect(() => swedishNumber(-1)).toThrow()
    expect(() => swedishNumber(101)).toThrow()
    expect(() => swedishNumber(1.5)).toThrow()
  })
})

describe('createRandom', () => {
  it('is deterministic per seed and differs between seeds', () => {
    const a = createRandom('x')
    const b = createRandom('x')
    const c = createRandom('y')
    const as = Array.from({ length: 10 }, a)
    expect(Array.from({ length: 10 }, b)).toEqual(as)
    expect(Array.from({ length: 10 }, c)).not.toEqual(as)
  })

  it('gives numbers in [0, 1) that are well spread', () => {
    const r = createRandom('spread')
    const buckets = new Array(10).fill(0)
    for (let i = 0; i < 10000; i++) {
      const x = r()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
      buckets[Math.floor(x * 10)]++
    }
    for (const b of buckets) expect(Math.abs(b - 1000)).toBeLessThan(150)
  })

  it('gives different first numbers for similar seeds', () => {
    const firsts = new Set<number>()
    for (let i = 0; i < 200; i++) firsts.add(createRandom(`seed-${i}`)())
    expect(firsts.size).toBe(200)
    let high = 0
    for (let i = 0; i < 200; i++) if (createRandom(`s${i}`)() > 0.5) high++
    expect(high).toBeGreaterThan(70)
    expect(high).toBeLessThan(130)
  })

  it('int covers its whole range, both ends included', () => {
    const r = createRandom('int')
    const seen = new Set<number>()
    for (let i = 0; i < 500; i++) seen.add(int(r, 3, 7))
    expect([...seen].sort()).toEqual([3, 4, 5, 6, 7])
  })

  it('pick and shuffle keep the items', () => {
    const r = createRandom('pick')
    const items = [1, 2, 3, 4, 5]
    expect(items).toContain(pick(r, items))
    const s = shuffle(r, items)
    expect([...s].sort()).toEqual(items)
    expect(items).toEqual([1, 2, 3, 4, 5])
  })

  it('shuffle gives every item every place', () => {
    const r = createRandom('shuffle')
    const first = new Set<number>()
    for (let i = 0; i < 200; i++) first.add(shuffle(r, [1, 2, 3])[0])
    expect(first.size).toBe(3)
  })
})
