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
import type { BossArtProps, BossState } from './types'

const MOUND =
  'M20 214 C16 186 40 156 84 146 C96 124 128 118 150 134 C192 142 224 174 220 214 Z'
const PUDDLE =
  'M10 214 C6 204 24 200 34 206 C44 198 62 202 70 208 C86 202 100 208 112 206 C130 200 146 208 158 206 C172 200 192 204 200 208 C214 200 234 206 230 214 Z'

const FOAM: readonly Spot[] = [
  [70, 162, 13],
  [170, 158, 14],
  [120, 136, 12],
  [100, 198, 14],
  [144, 198, 13],
  [48, 196, 12],
  [196, 190, 12],
  [88, 140, 9],
]
const BUBBLES: readonly Spot[] = [
  [30, 120, 9],
  [206, 112, 10],
  [120, 80, 8],
  [60, 90, 7],
  [176, 82, 8],
  [16, 160, 7],
]
const SPARKLES: readonly Spot[] = [
  [34, 130, 9],
  [204, 126, 10],
  [120, 92, 8],
  [70, 100, 7],
  [170, 96, 7],
]
const SPLATS: readonly Spot[] = [
  [34, 150, 5],
  [206, 150, 6],
  [18, 172, 4],
  [224, 176, 5],
  [60, 120, 4],
  [184, 118, 5],
]

function Drip({
  x,
  y,
  h,
  fill,
}: {
  x: number
  y: number
  h: number
  fill: string
}) {
  return (
    <path
      className="boss-anim boss-drip"
      style={{ animationDelay: `${-(x % 7) * 0.3}s` }}
      d={`M${x - 3} ${y} C${x - 3} ${y + h * 0.5} ${x - 6} ${y + h * 0.7} ${x - 6} ${y + h - 6} a6 6 0 0 0 12 0 C${x + 6} ${y + h * 0.7} ${x + 3} ${y + h * 0.5} ${x + 3} ${y} Z`}
      fill={fill}
      stroke="#4a2a14"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  )
}

function BootPrint({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rot})`}
      fill="#4a2a14"
      opacity="0.8"
    >
      <ellipse cx="0" cy="0" rx="9" ry="13" />
      <ellipse cx="0" cy="19" rx="6.5" ry="5" />
      <g stroke="#a06a42" strokeWidth="1.8" strokeLinecap="round">
        <path d="M-5 -6 h10 M-6 -1 h12 M-5 4 h10" />
      </g>
    </g>
  )
}

/** Grass tuft eyebrow. `lift` raises it, `lean` tilts the blades sideways. */
function Brow({
  x,
  y,
  lift,
  lean,
}: {
  x: number
  y: number
  lift: number
  lean: number
}) {
  return (
    <g fill="none" stroke="#3f9d47" strokeWidth="3.6" strokeLinecap="round">
      {[-1, 0, 1].map((i) => (
        <path
          key={i}
          d={`M${x + i * 5} ${y - lift} Q${x + i * 5 + lean} ${y - lift - 8} ${x + i * 8 + lean * 1.6} ${y - lift - 16 + Math.abs(i) * 2}`}
        />
      ))}
    </g>
  )
}

function browPose(state: BossState) {
  // [leftLift, rightLift, leftLean, rightLean]
  if (state === 'cheeky') return [0, 3, 5, -3]
  if (state === 'worried') return [8, 8, -2, 2]
  if (state === 'bubbly') return [4, 4, 0, 0]
  return [3, 3, 0, 0]
}

export function Lerklumpen({ state, size, hit, className }: BossArtProps) {
  const id = cleanId(useId())
  const t = CLEAN[state]
  const mud = mix('#7a4a2a', '#b07a4e', t)
  const mudHi = mix('#a56d42', '#d9a173', t)
  const puddle = mix('#5e3820', '#8f5d38', t)
  const leaf = mix('#5aa84f', '#7fd46f', t)
  const splats = messCount(SPLATS.length, state)
  const [ll, rl, lln, rln] = browPose(state)

  return (
    <BossSvg
      bossId="lerklumpen"
      state={state}
      size={size}
      hit={hit}
      className={className}
      shadowRx={104}
    >
      <defs>
        <radialGradient id={`${id}-shine`} cx="40%" cy="30%" r="80%">
          <stop offset="0%" stopColor={mudHi} />
          <stop offset="55%" stopColor={mud} />
          <stop offset="100%" stopColor={mix(mud, '#000000', 0.25)} />
        </radialGradient>
      </defs>

      {/* flying mud splats */}
      {SPLATS.slice(0, splats).map(([x, y, r], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill={mud}
          stroke="#4a2a14"
          strokeWidth="1.5"
        />
      ))}

      <path
        d={PUDDLE}
        fill={puddle}
        stroke="#4a2a14"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      <g className="boss-anim boss-mudmound">
        <path
          d={MOUND}
          fill={`url(#${id}-shine)`}
          stroke="#4a2a14"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* drips along the edge */}
        <Drip x={48} y={176} h={24} fill={mud} />
        <Drip x={78} y={198} h={14} fill={mud} />
        <Drip x={170} y={186} h={22} fill={mud} />
        <Drip x={198} y={178} h={26} fill={mud} />

        <BootPrint x={60} y={184} rot={-15} />
        <BootPrint x={184} y={194} rot={14} />

        {/* shine */}
        <g fill="none" stroke="#fff" strokeLinecap="round" opacity="0.55">
          <path d="M52 170 Q58 158 80 152" strokeWidth="5" />
          <path d="M166 146 Q184 150 194 162" strokeWidth="4" />
        </g>
        <ellipse cx="110" cy="130" rx="12" ry="4" fill="#fff" opacity="0.35" />

        {/* leaf hat */}
        <g transform="translate(120 124) rotate(-18)">
          <path
            d="M-34 0 C-26 -26 18 -28 40 -6 C20 14 -20 14 -34 0 Z"
            fill={leaf}
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M-30 0 L34 -6 M-10 -3 l8 -10 M10 -5 l8 -9 M-8 -2 l7 9 M12 -5 l8 8"
            fill="none"
            stroke="#2f7a38"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M-34 0 q-8 4 -10 10"
            fill="none"
            stroke="#2f7a38"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* face */}
        <Brow x={98} y={146} lift={ll} lean={lln} />
        <Brow x={144} y={144} lift={rl} lean={rln} />
        <Eye cx={98} cy={160} r={10} state={state} look={3} />
        <Eye cx={144} cy={158} r={10} state={state} look={3} />
        <Mouth cx={121} y={180} w={14} state={state} />

        <Foam blobs={FOAM} state={state} />
        <Goodbye x={196} y={160} dir={1} skin={mud} state={state} />
      </g>

      <FloatBubbles spots={BUBBLES} state={state} />
      <Sparkles spots={SPARKLES} state={state} />
    </BossSvg>
  )
}
