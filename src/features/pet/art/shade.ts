/** Lightens (amount > 0) or darkens (amount < 0) a hex color. amount is -1..1. */
export function shade(hex: string, amount: number): string {
  let h = hex.replace('#', '')
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  const n = parseInt(h, 16)
  if (Number.isNaN(n) || h.length !== 6) return hex
  const ch = (v: number) => {
    const t = amount >= 0 ? 255 : 0
    const out = Math.round(v + (t - v) * Math.abs(amount))
    return Math.max(0, Math.min(255, out)).toString(16).padStart(2, '0')
  }
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`
}
