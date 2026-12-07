import { CHORE_LIBRARY } from './choreLibrary'

describe('CHORE_LIBRARY', () => {
  it('has 13 templates with unique kebab-case ids', () => {
    expect(CHORE_LIBRARY).toHaveLength(13)
    const ids = CHORE_LIBRARY.map((t) => t.id)
    expect(new Set(ids).size).toBe(13)
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })
  it('has 8 for all and 5 for older', () => {
    expect(CHORE_LIBRARY.filter((t) => t.suggestedFor === 'all')).toHaveLength(
      8,
    )
    expect(
      CHORE_LIBRARY.filter((t) => t.suggestedFor === 'older'),
    ).toHaveLength(5)
  })
  it('sizes are 1..3', () => {
    for (const t of CHORE_LIBRARY) expect([1, 2, 3]).toContain(t.size)
  })
})
