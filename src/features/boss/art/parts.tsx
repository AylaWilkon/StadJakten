import type { ReactNode } from 'react'
import './bossArt.css'
import {
  bossLabel,
  type BossArtProps,
  type BossId,
  type BossState,
} from './types'
import { INK, r1, type Spot } from './util'

/** Root svg: shadow, wobbling wrapper (for `hit`) and the popping bubbles. */
export function BossSvg({
  bossId,
  state,
  hit = false,
  size = 240,
  className,
  shadowRx = 80,
  children,
}: BossArtProps & { bossId: BossId; shadowRx?: number; children: ReactNode }) {
  const cls = [
    'boss-svg',
    `boss-${bossId}`,
    `boss-state-${state}`,
    hit ? 'boss-hit' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <svg
      className={cls}
      viewBox="0 0 240 240"
      width={size}
      height={size}
      role="img"
      aria-label={bossLabel(bossId, state)}
    >
      <Shadow rx={shadowRx} />
      <g className="boss-anim boss-hitwrap">{children}</g>
      {hit && <HitPops />}
    </svg>
  )
}

export function Shadow({ cx = 120, rx = 80 }: { cx?: number; rx?: number }) {
  return (
    <ellipse cx={cx} cy="217" rx={rx} ry="10" fill="#2d2440" opacity="0.22" />
  )
}

export function Eye({
  cx,
  cy,
  r,
  state,
  look = 0,
}: {
  cx: number
  cy: number
  r: number
  state: BossState
  look?: number
}) {
  if (state === 'cheeky') {
    const pr = r * 0.55
    return (
      <g>
        <path
          d={`M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy} Z`}
          fill="#fff"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d={`M${cx + look - pr} ${cy} A${pr} ${pr} 0 0 0 ${cx + look + pr} ${cy} Z`}
          fill={INK}
        />
        <path
          d={`M${cx - r - 2} ${cy + 1} L${cx + r + 2} ${cy - 2}`}
          stroke={INK}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    )
  }
  if (state === 'worried') {
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={r * 1.1}
          fill="#fff"
          stroke={INK}
          strokeWidth="2.5"
        />
        <circle cx={cx + look * 0.5} cy={cy + 1} r={r * 0.42} fill={INK} />
        <circle
          cx={cx + look * 0.5 - 1.5}
          cy={cy - 1}
          r={r * 0.14}
          fill="#fff"
        />
        <path
          d={`M${cx - r} ${cy - r * 1.55} Q${cx} ${cy - r * 2.1} ${cx + r} ${cy - r * 1.5}`}
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    )
  }
  if (state === 'bubbly') {
    return (
      <path
        d={`M${cx - r * 0.95} ${cy + r * 0.35} Q${cx} ${cy - r * 1.25} ${cx + r * 0.95} ${cy + r * 0.35}`}
        fill="none"
        stroke={INK}
        strokeWidth="4"
        strokeLinecap="round"
      />
    )
  }
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#fff"
        stroke={INK}
        strokeWidth="2.5"
      />
      <circle cx={cx + look * 0.4} cy={cy + 1} r={r * 0.62} fill={INK} />
      <circle
        cx={cx + look * 0.4 - r * 0.2}
        cy={cy - r * 0.2}
        r={r * 0.24}
        fill="#fff"
      />
      <circle
        cx={cx + look * 0.4 + r * 0.2}
        cy={cy + r * 0.25}
        r={r * 0.11}
        fill="#fff"
      />
    </g>
  )
}

export function Mouth({
  cx,
  y,
  w,
  state,
}: {
  cx: number
  y: number
  w: number
  state: BossState
}) {
  if (state === 'cheeky') {
    return (
      <g fill="none" stroke={INK} strokeLinecap="round">
        <path
          d={`M${cx - w} ${y} Q${cx} ${y + w * 0.55} ${cx + w} ${y - w * 0.3}`}
          strokeWidth="3.5"
        />
        <path
          d={`M${cx + w + 2} ${y - w * 0.3 - 4} q4 3 0 8`}
          strokeWidth="2.5"
        />
      </g>
    )
  }
  if (state === 'worried') {
    return (
      <g>
        <ellipse cx={cx} cy={y + 3} rx={w * 0.32} ry={w * 0.44} fill={INK} />
        <ellipse
          cx={cx}
          cy={y + 3 + w * 0.22}
          rx={w * 0.17}
          ry={w * 0.14}
          fill="#ff7a8a"
        />
      </g>
    )
  }
  const open = state === 'bubbly' ? 1.3 : 1.1
  return (
    <g>
      <circle cx={cx - w - 7} cy={y - 4} r="5" fill="#ff8fa3" opacity="0.65" />
      <circle cx={cx + w + 7} cy={y - 4} r="5" fill="#ff8fa3" opacity="0.65" />
      <path
        d={`M${cx - w} ${y - 3} Q${cx} ${y + w * open} ${cx + w} ${y - 3} Z`}
        fill={INK}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse
        cx={cx}
        cy={y + w * 0.5}
        rx={w * 0.38}
        ry={w * 0.2}
        fill="#ff7a8a"
      />
    </g>
  )
}

function FoamBlob({ x, y, r }: { x: number; y: number; r: number }) {
  const parts = [
    [x, y, r],
    [x + r * 0.75, y + r * 0.25, r * 0.62],
    [x - r * 0.7, y + r * 0.3, r * 0.56],
  ] as const
  return (
    <g>
      {parts.map(([cx, cy, cr], i) => (
        <circle
          key={`o${i}`}
          cx={r1(cx)}
          cy={r1(cy)}
          r={r1(cr + 1.6)}
          fill="#a9d6ff"
        />
      ))}
      {parts.map(([cx, cy, cr], i) => (
        <circle key={`i${i}`} cx={r1(cx)} cy={r1(cy)} r={r1(cr)} fill="#fff" />
      ))}
      <circle
        cx={r1(x - r * 0.3)}
        cy={r1(y - r * 0.35)}
        r={r1(r * 0.24)}
        fill="#dff1ff"
      />
    </g>
  )
}

/** Foam clumps on the body: some when worried, all when bubbly. */
export function Foam({
  blobs,
  state,
}: {
  blobs: readonly Spot[]
  state: BossState
}) {
  const n =
    state === 'bubbly'
      ? blobs.length
      : state === 'worried'
        ? Math.ceil(blobs.length * 0.35)
        : 0
  return (
    <g>
      {blobs.slice(0, n).map(([x, y, r], i) => (
        <FoamBlob key={i} x={x} y={y} r={r} />
      ))}
    </g>
  )
}

/** Free-floating soap bubbles around the boss. */
export function FloatBubbles({
  spots,
  state,
}: {
  spots: readonly Spot[]
  state: BossState
}) {
  const n =
    state === 'bubbly'
      ? spots.length
      : state === 'worried'
        ? Math.ceil(spots.length / 2)
        : state === 'gone'
          ? 3
          : 0
  return (
    <g>
      {spots.slice(0, n).map(([x, y, r], i) => (
        <g
          key={i}
          className="boss-anim boss-float"
          style={{ animationDelay: `${-i * 0.7}s` }}
        >
          <circle
            cx={x}
            cy={y}
            r={r}
            fill="#ffffff"
            fillOpacity="0.45"
            stroke="#7fbcf5"
            strokeWidth="2"
          />
          <path
            d={`M${r1(x - r * 0.55)} ${r1(y - r * 0.1)} Q${r1(x - r * 0.45)} ${r1(y - r * 0.55)} ${r1(x)} ${r1(y - r * 0.6)}`}
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  )
}

/** Four-point sparkles, only when the boss is gone and squeaky clean. */
export function Sparkles({
  spots,
  state,
}: {
  spots: readonly Spot[]
  state: BossState
}) {
  if (state !== 'gone') return null
  return (
    <g>
      {spots.map(([x, y, s], i) => (
        <path
          key={i}
          className="boss-anim boss-twinkle"
          style={{ animationDelay: `${-i * 0.45}s` }}
          d={`M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z`}
          fill="#fff3b0"
          stroke="#f5b82e"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ))}
    </g>
  )
}

/** A tiny dotted bundle. Centre of the cloth is (x, y). */
export function Bundle({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#e8626f" stroke={INK} strokeWidth="2" />
      <circle cx={x - r * 0.4} cy={y - r * 0.2} r={r * 0.17} fill="#fff" />
      <circle cx={x + r * 0.3} cy={y - r * 0.4} r={r * 0.17} fill="#fff" />
      <circle cx={x + r * 0.1} cy={y + r * 0.35} r={r * 0.17} fill="#fff" />
      <path
        d={`M${x - 4} ${y + r - 1} L${x} ${y + r + 4} L${x + 4} ${y + r - 1} Z`}
        fill="#e8626f"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </g>
  )
}

/**
 * A waving arm holding a stick with a bundle. (x, y) is where the arm leaves
 * the body, `dir` is 1 to wave to the right and -1 to the left. Only shown when gone.
 */
export function Goodbye({
  x,
  y,
  dir,
  skin,
  state,
}: {
  x: number
  y: number
  dir: 1 | -1
  skin: string
  state: BossState
}) {
  if (state !== 'gone') return null
  const hx = x + dir * 14
  const hy = y - 18
  const sx = x + dir * 26
  const sy = y - 46
  return (
    <g
      className={`boss-anim boss-wave ${dir === 1 ? 'boss-wave-r' : 'boss-wave-l'}`}
    >
      <path
        d={`M${sx} ${sy} L${hx - dir * 2} ${hy + 6}`}
        stroke="#8a5a2b"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Bundle x={sx + dir} y={sy - 6} r={10} />
      <path
        d={`M${x} ${y} L${hx} ${hy}`}
        stroke={INK}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d={`M${x} ${y} L${hx} ${hy}`}
        stroke={skin}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx={hx} cy={hy} r="6" fill={skin} stroke={INK} strokeWidth="2" />
    </g>
  )
}

const POPS: readonly Spot[] = [
  [58, 92, 10],
  [182, 78, 12],
  [120, 46, 9],
  [36, 150, 8],
  [206, 146, 10],
  [150, 112, 7],
]

/** Soap bubbles that pop when the boss is hit. */
export function HitPops() {
  return (
    <g>
      {POPS.map(([x, y, r], i) => (
        <circle
          key={i}
          className="boss-anim boss-pop"
          style={{ animationDelay: `${i * 0.05}s` }}
          cx={x}
          cy={y}
          r={r}
          fill="#fff"
          fillOpacity="0.5"
          stroke="#7fbcf5"
          strokeWidth="2.5"
        />
      ))}
    </g>
  )
}
