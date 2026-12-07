export const INK = '#2d2440'
export const C = {
  wall: '#bfe0d8',
  paper: '#fffaf0',
  pine: '#1f6f63',
  mustard: '#f2b83b',
  tomato: '#d9472f',
  sky: '#8cc4dd',
  rose: '#f0a3a0',
  wood: '#d99a5b',
  white: '#ffffff',
} as const

/** Path for a circle (two arcs), so circles can share the misprint helper. */
export function circ(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
}

/** Path for a slightly lopsided oval. */
export function oval(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`
}
