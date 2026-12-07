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
import { CLEAN, INK, cleanId, messCount, mix, type Spot } from './util'
import type { BossArtProps } from './types'

const BODY =
  'M72 214 C68 180 72 140 76 112 C78 84 90 56 122 54 C154 56 166 84 168 112 C172 140 176 180 172 214 C150 220 94 220 72 214 Z'

const FOAM: readonly Spot[] = [
  [84, 100, 10],
  [160, 104, 11],
  [100, 150, 13],
  [146, 158, 12],
  [120, 206, 14],
  [88, 196, 12],
  [158, 200, 12],
  [122, 62, 9],
  [104, 176, 9],
]
const BUBBLES: readonly Spot[] = [
  [36, 118, 9],
  [206, 106, 10],
  [212, 168, 8],
  [30, 172, 7],
  [60, 26, 7],
  [184, 30, 8],
]
const SPARKLES: readonly Spot[] = [
  [32, 108, 9],
  [208, 124, 10],
  [122, 28, 8],
  [190, 40, 7],
  [40, 150, 7],
]
// stray socks lying around: x, y, rotation, color
const SOCKS: readonly (readonly [number, number, number, string])[] = [
  [18, 190, -20, '#f4a261'],
  [190, 192, 15, '#8ecae6'],
  [6, 130, 35, '#e9c46a'],
  [208, 132, -30, '#b5838d'],
]

function MiniSock({
  x,
  y,
  rot,
  color,
}: {
  x: number
  y: number
  rot: number
  color: string
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path
        d="M0 0 h11 v13 c0 6 9 6 14 8 c5 3 3 10 -4 10 h-9 c-8 0 -12 -7 -12 -15 Z"
        fill={color}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M0 5 h11" stroke="#fff" strokeWidth="2.5" opacity="0.8" />
    </g>
  )
}

/** One floppy ear made of a sock, tied in a knot. dir -1 = left ear, 1 = right. */
function Ear({
  dir,
  color,
  stripe,
}: {
  dir: -1 | 1
  color: string
  stripe: string
}) {
  const X = (x: number) => (dir === -1 ? x : 240 - x)
  const tube = `M${X(84)} 92 C${X(64)} 88 ${X(48)} 72 ${X(44)} 54 C${X(42)} 40 ${X(30)} 36 ${X(24)} 46`
  return (
    <g className={`boss-anim ${dir === -1 ? 'boss-ear-l' : 'boss-ear-r'}`}>
      <path
        d={tube}
        fill="none"
        stroke={INK}
        strokeWidth="21"
        strokeLinecap="round"
      />
      <path
        d={tube}
        fill="none"
        stroke={color}
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path
        d={tube}
        fill="none"
        stroke={stripe}
        strokeWidth="16"
        strokeDasharray="7 14"
      />
      <circle
        cx={X(47)}
        cy="62"
        r="9"
        fill={color}
        stroke={INK}
        strokeWidth="2.5"
      />
      <path
        d={`M${X(42)} 58 q5 4 10 8 M${X(52)} 57 q-5 4 -10 9`}
        stroke={INK}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  )
}

function Peg({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect
        x={x - 6}
        y={y - 13}
        width="12"
        height="26"
        rx="3"
        fill="#e3b571"
        stroke={INK}
        strokeWidth="2"
      />
      <path d={`M${x} ${y - 1} v14`} stroke={INK} strokeWidth="2" />
      <circle
        cx={x}
        cy={y - 2}
        r="2.6"
        fill="#b4bcc8"
        stroke={INK}
        strokeWidth="1.5"
      />
    </g>
  )
}

export function Strumptrollet({ state, size, hit, className }: BossArtProps) {
  const id = cleanId(useId())
  const t = CLEAN[state]
  const teal = mix('#4fa9a1', '#7fe0d4', t)
  const s1 = mix('#e2b43f', '#ffe27a', t)
  const s2 = mix('#d9485a', '#ff7b8e', t)
  const dots = mix('#6f7fc9', '#9fb0ff', t)
  const patchA = mix('#e8934a', '#ffb976', t)
  const patchB = mix('#d6577d', '#ff86a8', t)
  const nose = mix('#e04a4a', '#ff6f6f', t)
  const socks = messCount(SOCKS.length, state)

  return (
    <BossSvg
      bossId="strumptrollet"
      state={state}
      size={size}
      hit={hit}
      className={className}
      shadowRx={68}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={BODY} />
        </clipPath>
        <pattern
          id={`${id}-dots`}
          patternUnits="userSpaceOnUse"
          width="16"
          height="16"
        >
          <rect width="16" height="16" fill={dots} />
          <circle cx="4" cy="4" r="2.6" fill="#fff" />
          <circle cx="12" cy="12" r="2.6" fill="#fff" />
        </pattern>
      </defs>

      {SOCKS.slice(0, socks).map(([x, y, rot, c], i) => (
        <MiniSock key={i} x={x} y={y} rot={rot} color={c} />
      ))}

      <g className="boss-anim boss-sockbody">
        <Ear dir={-1} color="#f4a261" stripe="#fff3d6" />
        <Ear dir={1} color="#9b8ee0" stripe="#ffe27a" />

        {/* body made from several socks */}
        <path d={BODY} fill={teal} />
        <g clipPath={`url(#${id}-clip)`}>
          {/* patches */}
          <rect
            x="78"
            y="116"
            width="20"
            height="20"
            rx="3"
            fill={patchA}
            stroke={INK}
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <rect
            x="148"
            y="94"
            width="20"
            height="20"
            rx="3"
            fill={patchB}
            stroke={INK}
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          {/* striped sock */}
          <rect x="60" y="140" width="130" height="40" fill={s1} />
          {[140, 160].map((y) => (
            <rect key={y} x="60" y={y} width="130" height="10" fill={s2} />
          ))}
          <rect x="60" y="150" width="130" height="10" fill={s1} />
          <rect x="60" y="170" width="130" height="10" fill={s1} />
          {/* dotted sock */}
          <rect
            x="60"
            y="180"
            width="130"
            height="44"
            fill={`url(#${id}-dots)`}
          />
          {/* seams */}
          <path
            d="M60 138 H190 M60 181 H190"
            stroke={INK}
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
        </g>
        <path
          d={BODY}
          fill="none"
          stroke={INK}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* pegs as buttons */}
        <Peg x={122} y={158} />
        <Peg x={122} y={196} />

        {/* face: odd eyes, bobble nose */}
        <Eye cx={100} cy={82} r={10} state={state} look={2} />
        <Eye cx={146} cy={79} r={7} state={state} look={2} />
        <g>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2
            return (
              <circle
                key={i}
                cx={122 + Math.cos(a) * 11}
                cy={101 + Math.sin(a) * 11}
                r="5.2"
                fill={nose}
                stroke={INK}
                strokeWidth="1.5"
              />
            )
          })}
          <circle cx="122" cy="101" r="11" fill={nose} />
          <circle cx="118" cy="97" r="3" fill="#fff" opacity="0.7" />
        </g>
        <Mouth cx={122} y={122} w={13} state={state} />

        <Foam blobs={FOAM} state={state} />
        <Goodbye x={170} y={150} dir={1} skin={teal} state={state} />
      </g>

      <FloatBubbles spots={BUBBLES} state={state} />
      <Sparkles spots={SPARKLES} state={state} />
    </BossSvg>
  )
}
