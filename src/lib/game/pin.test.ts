import { isValidPin } from './pin'

describe('isValidPin', () => {
  it('accepts exactly 4 digits', () => {
    expect(isValidPin('1234')).toBe(true)
    expect(isValidPin('0000')).toBe(true)
  })
  it('rejects everything else', () => {
    for (const p of [
      '',
      '123',
      '12345',
      'abcd',
      '12a4',
      ' 123',
      '1234\n',
      '12.4',
    ]) {
      expect(isValidPin(p)).toBe(false)
    }
  })
})
