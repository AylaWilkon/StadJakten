export const INK = '#2d2440'

/** Polygon path from points: used for the slightly crooked shapes. */
export function poly(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ') + 'Z'
}
