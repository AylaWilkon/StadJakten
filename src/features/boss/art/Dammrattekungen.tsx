import { useId } from 'react'
import {
  BossSvg,
  Eye,
  FloatBubbles,
  Foam,
  Goodbye,
  Mouth,
  Sparkles,
} from './parts'
import { CLEAN, INK, cleanId, messCount, mix, r1, type Spot } from './util'
import type { BossArtProps } from './types'

/** A lumpy blob with little wisps sticking out of the edge. */
function wispy(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tips: number,
  seed: number,
): string {
  const pts: [number, number][] = []
  for (let i = 0; i < tips * 2; i++) {
    const a = (i / (tips * 2)) * Math.PI * 2
    const wob = 1 + 0.07 * Math.sin(i * 1.7 + seed)
    const k = (i % 2 === 1 ? 1.1 : 0.93) * wob
    pts.push([r1(cx + rx * k * Math.cos(a)), r1(cy + ry * k * Math.sin(a))])
  }
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i += 2) {
    const next = pts[(i + 1) % pts.length]
    d += ` Q${pts[i][0]} ${pts[i][1]} ${next[0]} ${next[1]}`
  }
  return d + ' Z'
}

const FOAM: readonly Spot[] = [
  [76, 138, 13],
  [166, 134, 14],
  [100, 120, 11],
  [60, 176, 12],
  [184, 172, 13],
  [120, 196, 14],
  [140, 124, 10],
  [92, 168, 9],
  [150, 190, 10],
  [44, 150, 10],
]
const BUBBLES: readonly Spot[] = [
  [44, 92, 9],
  [198, 84, 10],
  [78, 58, 7],
  [168, 52, 8],
  [16, 190, 7],
  [226, 190, 8],
]
const SPARKLES: readonly Spot[] = [
  [34, 100, 9],
  [206, 96, 11],
  [120, 56, 8],
  [60, 70, 7],
  [190, 60, 7],
]
const MOTES: readonly (readonly [number, number])[] = [
  [30, 112],
  [206, 106],
  [48, 72],
  [188, 66],
  [22, 160],
  [220, 156],
  [64, 122],
  [176, 98],
]

export function Dammrattekungen({ state, size, hit, className }: BossArtProps) {
  const id = cleanId(useId())
  const t = CLEAN[state]
  const back = mix('#8c88a8', '#cfcaf0', t)
  const midC = mix('#a39fc0', '#e0dcf6', t)
  const front = mix('#b9b5d2', '#f0edfd', t)
  const edge = mix('#5b5578', '#7a72b0', t)
  const motes = messCount(MOTES.length, state)

  return (
    <BossSvg
      bossId="dammrattekungen"
      state={state}
      size={size}
      hit={hit}
      className={className}
      shadowRx={96}
    >
      <defs>
        <pattern
          id={`${id}-check`}
          patternUnits="userSpaceOnUse"
          width="14"
          height="14"
        >
          <rect width="14" height="14" fill="#fffaf0" />
          <rect width="7" height="7" fill="#d9534f" />
          <rect x="7" y="7" width="7" height="7" fill="#d9534f" />
        </pattern>
      </defs>

      {/* dust motes floating around (full mess when cheeky) */}
      {MOTES.slice(0, motes).map(([x, y], i) => (
        <path
          key={i}
          className="boss-anim boss-dust-mote"
          style={{ animationDelay: `${-i * 0.5}s` }}
          d={wispy(x, y, 10, 7, 5, i)}
          fill={midC}
          stroke={edge}
          strokeWidth="1.5"
        />
      ))}

      <g className="boss-anim boss-dust-heap">
        {/* back layer */}
        <path
          d={wispy(120, 158, 92, 58, 16, 0.5)}
          fill={back}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* cape made from a checkered dust cloth */}
        <path
          d="M164 118 C190 122 214 148 217 200 Q206 193 197 201 Q187 194 177 203 Q170 160 150 140 Z"
          fill={`url(#${id}-check)`}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* middle layer */}
        <path
          d={wispy(120, 162, 84, 50, 14, 2.1)}
          fill={midC}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* wisps on top */}
        <g fill="none" stroke={edge} strokeWidth="2.5" strokeLinecap="round">
          <path d="M70 122 q-4 -10 4 -16" />
          <path d="M92 112 q-2 -9 5 -12" />
          <path d="M150 112 q3 -9 -2 -14" />
          <path d="M172 126 q6 -8 2 -14" />
        </g>
        {/* cape knot */}
        <circle
          cx="166"
          cy="126"
          r="6"
          fill="#ffd166"
          stroke={edge}
          strokeWidth="2"
        />

        {/* paper crown, crooked */}
        <g transform="rotate(-11 122 110)">
          <path
            d="M98 112 L102 80 L113 96 L122 72 L131 96 L142 80 L146 112 Z"
            fill="#ffd166"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M113 96 L116 112 M131 96 L128 112"
            stroke="#e0a82e"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="122" cy="100" r="3.5" fill="#e8626f" />
        </g>

        {/* face */}
        <Eye cx={100} cy={148} r={11} state={state} look={3} />
        <Eye cx={144} cy={150} r={11} state={state} look={3} />
        <Mouth cx={122} y={172} w={13} state={state} />

        {/* front tufts */}
        <path
          d={wispy(62, 192, 40, 24, 9, 4)}
          fill={front}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d={wispy(180, 192, 40, 24, 9, 5)}
          fill={front}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d={wispy(120, 202, 48, 16, 9, 6)}
          fill={front}
          stroke={edge}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* things it collected */}
        <g>
          <circle
            cx="74"
            cy="172"
            r="8"
            fill="#4aa3df"
            stroke={INK}
            strokeWidth="2"
          />
          <circle cx="71.5" cy="170" r="1.6" fill={INK} />
          <circle cx="76.5" cy="170" r="1.6" fill={INK} />
          <circle cx="71.5" cy="175" r="1.6" fill={INK} />
          <circle cx="76.5" cy="175" r="1.6" fill={INK} />
          <path
            d="M154 140 v18 a5 5 0 0 0 10 0 v-22 a8 8 0 0 0 -16 0 v20"
            fill="none"
            stroke="#8e98a8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M88 192 h22 a4 4 0 0 1 0 8 h-22"
            fill="none"
            stroke="#3b3550"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>

        <Foam blobs={FOAM} state={state} />
        <Goodbye x={50} y={168} dir={-1} skin={front} state={state} />
      </g>

      <FloatBubbles spots={BUBBLES} state={state} />
      <Sparkles spots={SPARKLES} state={state} />
    </BossSvg>
  )
}
