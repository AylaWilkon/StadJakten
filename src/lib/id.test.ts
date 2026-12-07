import { afterEach, describe, expect, it } from 'vitest'
import { newId } from './id'

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const original = Object.getOwnPropertyDescriptor(crypto, 'randomUUID')

describe('newId', () => {
  afterEach(() => {
    if (original) Object.defineProperty(crypto, 'randomUUID', original)
    else delete (crypto as { randomUUID?: unknown }).randomUUID
  })

  it('gives a uuid', () => {
    expect(newId()).toMatch(UUID)
  })

  it('works without crypto.randomUUID (plain http on the home network)', () => {
    Object.defineProperty(crypto, 'randomUUID', {
      value: undefined,
      configurable: true,
    })
    const a = newId()
    const b = newId()
    expect(a).toMatch(UUID)
    expect(a).not.toBe(b)
  })
})
