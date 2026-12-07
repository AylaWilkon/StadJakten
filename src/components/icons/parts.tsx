import { INK } from './palette'

/**
 * The shared "misprint": the flat colour sits 2 units right and 2 units down
 * from the dark outline, so a sliver of paper shows on one side and colour
 * peeks out past the outline on the other.
 */
export function P({
  d,
  fill,
  w = 3,
  evenOdd,
}: {
  d: string
  fill: string
  w?: number
  evenOdd?: boolean
}) {
  return (
    <>
      <path
        d={d}
        fill={fill}
        stroke="none"
        transform="translate(2 2)"
        fillRule={evenOdd ? 'evenodd' : undefined}
      />
      <path
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={w}
        fillRule={evenOdd ? 'evenodd' : undefined}
      />
    </>
  )
}

/** A plain stroke (inner detail, strings, folds). */
export function L({
  d,
  w = 2,
  color = INK,
}: {
  d: string
  w?: number
  color?: string
}) {
  return <path d={d} fill="none" stroke={color} strokeWidth={w} />
}

/** A flat colour patch with the misprint offset but no outline. */
export function F({ d, fill }: { d: string; fill: string }) {
  return <path d={d} fill={fill} stroke="none" transform="translate(2 2)" />
}

/** A small solid ink dot (eyes, seeds, knobs). */
export function Dot({ x, y, r = 1.6 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={INK} stroke="none" />
}

/** A thick tube (hose, string with weight): ink edge, coloured core. */
export function Tube({
  d,
  color,
  w = 7,
}: {
  d: string
  color: string
  w?: number
}) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={w} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={w - 4}
        transform="translate(1 1)"
      />
    </>
  )
}
