import {
  BossSvg,
  Eye,
  FloatBubbles,
  Foam,
  Goodbye,
  Mouth,
  Sparkles,
} from './parts'
import { CLEAN, INK, messCount, mix, r1, type Spot } from './util'
import type { BossArtProps } from './types'

/** A wobbly rounded block, jittered so it looks like a lump of crumbs. */
function lumpy(x: number, y: number, w: number, h: number, seed: number) {
  const j = (k: number) => Math.sin(seed * 3.1 + k * 1.9) * 3.5
  const mx = x + w / 2
  const my = y + h / 2
  const top = [r1(mx + j(1)), r1(y + j(2))]
  const right = [r1(x + w + j(3)), r1(my + j(4))]
  const bottom = [r1(mx + j(5)), r1(y + h + j(6))]
  const left = [r1(x + j(7)), r1(my + j(8))]
  return (
    `M${top} Q${r1(x + w + j(9))} ${r1(y + j(10))} ${right} ` +
    `Q${r1(x + w + j(11))} ${r1(y + h + j(12))} ${bottom} ` +
    `Q${r1(x + j(13))} ${r1(y + h + j(14))} ${left} ` +
    `Q${r1(x + j(15))} ${r1(y + j(16))} ${top} Z`
  )
}

function crumb(x: number, y: number, s: number, k: number) {
  const a = k * 1.3
  const p = [0, 1, 2].map((i) => {
    const ang = a + (i * Math.PI * 2) / 3 + Math.sin(k * 2 + i)
    const rr = s * (0.7 + 0.5 * Math.abs(Math.sin(k + i * 2)))
    return `${r1(x + Math.cos(ang) * rr)},${r1(y + Math.sin(ang) * rr)}`
  })
  return p.join(' ')
}

const CRUMBS: readonly Spot[] = [
  [58, 198, 5],
  [184, 202, 6],
  [40, 176, 4],
  [200, 178, 5],
  [96, 208, 4],
  [150, 209, 5],
  [66, 104, 4],
  [180, 112, 5],
  [52, 140, 5],
  [192, 146, 4],
]
const FOAM: readonly Spot[] = [
  [96, 40, 11],
  [142, 38, 10],
  [120, 108, 14],
  [90, 140, 14],
  [150, 150, 13],
  [112, 190, 14],
  [140, 194, 12],
  [160, 70, 9],
  [84, 72, 9],
  [120, 160, 10],
]
const BUBBLES: readonly Spot[] = [
  [56, 60, 9],
  [188, 48, 10],
  [200, 120, 8],
  [46, 150, 7],
  [34, 200, 8],
  [210, 200, 8],
]
const SPARKLES: readonly Spot[] = [
  [60, 40, 8],
  [184, 36, 9],
  [196, 120, 7],
  [52, 130, 7],
  [120, 14, 6],
]

export function Smulfursten({ state, size, hit, className }: BossArtProps) {
  const t = CLEAN[state]
  const toast = mix('#d9a05b', '#f4c982', t)
  const toastIn = mix('#e8b676', '#fbdca2', t)
  const cracker = mix('#e4c488', '#f9e7b9', t)
  const crust = mix('#9c5f2c', '#b9803f', t)
  const crustDark = mix('#7a4a22', '#946432', t)
  const stroke = mix('#6e4420', '#8b5f2e', t)
  const crumbs = messCount(CRUMBS.length, state)

  return (
    <BossSvg
      bossId="smulfursten"
      state={state}
      size={size}
      hit={hit}
      className={className}
      shadowRx={62}
    >
      {/* crumbs falling and lying around */}
      {CRUMBS.slice(0, crumbs).map(([x, y, s], i) => (
        <polygon
          key={i}
          className={i % 2 === 0 ? 'boss-anim boss-crumb' : undefined}
          style={i % 2 === 0 ? { animationDelay: `${-i * 0.4}s` } : undefined}
          points={crumb(x, y, s, i)}
          fill={i % 3 === 0 ? crust : toast}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ))}

      <g className="boss-anim boss-tower">
        {/* cracker base */}
        <path
          d={lumpy(66, 166, 108, 48, 1)}
          fill={cracker}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <g fill={crustDark} opacity="0.55">
          {[
            [88, 184],
            [110, 192],
            [132, 184],
            [152, 194],
            [100, 204],
            [140, 205],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.6" />
          ))}
        </g>

        {/* torso chunk of toast, plus little side crumbs stuck on */}
        <path
          d={lumpy(150, 134, 30, 24, 4)}
          fill={cracker}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d={lumpy(58, 122, 30, 24, 5)}
          fill={toast}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d={lumpy(78, 108, 86, 66, 2)}
          fill={toast}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d={lumpy(88, 118, 66, 46, 3)} fill={toastIn} opacity="0.8" />
        <g fill={crust} opacity="0.7">
          <circle cx="98" cy="150" r="2.4" />
          <circle cx="146" cy="128" r="2.2" />
          <circle cx="136" cy="156" r="2.6" />
          <circle cx="104" cy="126" r="2" />
        </g>
        {/* raisin button */}
        <ellipse
          cx="120"
          cy="136"
          rx="9"
          ry="7.5"
          fill="#4b2b52"
          stroke={INK}
          strokeWidth="2"
        />
        <ellipse cx="117" cy="133" rx="3" ry="1.8" fill="#8f6a96" />
        <path
          d="M116 138 l8 0"
          stroke="#2f1a34"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* head: a slice of toast */}
        <path
          d="M78 94 C68 78 70 62 80 52 C72 36 88 22 104 28 C112 20 130 20 138 28 C154 22 170 36 160 52 C170 62 172 78 162 94 Z"
          fill={toast}
          stroke={crust}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M86 88 C78 76 80 64 88 56 C84 44 94 34 106 38 C114 32 128 32 136 38 C148 34 158 44 152 56 C160 64 162 76 154 88 Z"
          fill={toastIn}
        />

        {/* eyes set into the toast */}
        <ellipse cx="106" cy="58" rx="13" ry="14" fill={crustDark} />
        <ellipse cx="136" cy="62" rx="9" ry="9.5" fill={crustDark} />
        <Eye cx={106} cy={58} r={9.5} state={state} look={-2} />
        <Eye cx={136} cy={62} r={6.5} state={state} look={-2} />

        {/* bread-crust mustache */}
        <path
          d="M120 76 C108 70 92 72 85 84 C95 80 104 84 120 82 C136 84 145 80 155 84 C148 72 132 70 120 76 Z"
          fill={crust}
          stroke={INK}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <Mouth cx={120} y={89} w={8} state={state} />

        {/* napkin ruff */}
        <path
          d="M70 104 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 q6 -9 12 0 L170 112 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 q-6 8 -12 0 Z"
          fill="#fffaf0"
          stroke="#c9bba5"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M88 100 v10 M104 100 v10 M120 100 v10 M136 100 v10 M152 100 v10"
          stroke="#e3d7c3"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        <Foam blobs={FOAM} state={state} />
        <Goodbye x={162} y={150} dir={1} skin={toast} state={state} />
      </g>

      <FloatBubbles spots={BUBBLES} state={state} />
      <Sparkles spots={SPARKLES} state={state} />
    </BossSvg>
  )
}
