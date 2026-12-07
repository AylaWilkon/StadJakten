import type { ReactNode } from 'react'

import { INK } from './geometry'

/**
 * The "misprint" look: a flat colour layer sitting a few units off its dark,
 * rounded outline. Only the outer element carries positioning, so no CSS
 * transform ever fights an SVG transform attribute.
 */
export function Mp({
  d,
  fill,
  dx = 3,
  dy = 3,
  sw = 3,
}: {
  d: string
  fill: string
  dx?: number
  dy?: number
  sw?: number
}) {
  return (
    <g>
      <path d={d} fill={fill} transform={`translate(${dx} ${dy})`} />
      <path
        d={d}
        fill="none"
        stroke={INK}
        strokeWidth={sw}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  )
}

/** Decorative inline SVG wrapper. */
export function Deco({
  viewBox,
  className,
  children,
}: {
  viewBox: string
  className: string
  children: ReactNode
}) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function Star({
  x,
  y,
  r,
  fill,
}: {
  x: number
  y: number
  r: number
  fill: string
}) {
  const d = `M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28}Z`
  return <path d={d} fill={fill} />
}

export function Cloud({ fill = '#fffaf0' }: { fill?: string }) {
  return (
    <Mp
      d="M10 44 Q2 30 18 26 Q22 8 44 14 Q56 2 72 16 Q92 12 92 30 Q104 36 94 46 Q60 52 10 44Z"
      fill={fill}
      dx={2}
      dy={3}
      sw={2.5}
    />
  )
}
