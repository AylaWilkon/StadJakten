import { useId } from 'react'
import './petArt.css'
import { shade } from './shade'
import {
  groundScale,
  petClassName,
  petLabel,
  SCALES,
  type PetArtProps,
} from './constants'
import { Cheeks, Eyes, Mouth, SleepZs, Sparkle } from './parts'

const CX = 100
const CY = 104
const R = 44

const RIM_PINK = '#ff9ed8'
const RIM_BLUE = '#8fe3ff'
const RIM_VIOLET = '#c6a8ff'
const RIM_MINT = '#a9f5c4'

function arcPath(r: number, from: number, to: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const x0 = CX + r * Math.cos(rad(from))
  const y0 = CY + r * Math.sin(rad(from))
  const x1 = CX + r * Math.cos(rad(to))
  const y1 = CY + r * Math.sin(rad(to))
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

/** A small satellite bubble using the shared per-instance gradient. */
function Bub({
  x,
  y,
  r,
  fillId,
  edge,
}: {
  x: number
  y: number
  r: number
  fillId: string
  edge: string
}) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={`url(#${fillId})`}
        stroke={edge}
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      <circle
        cx={x - r * 0.35}
        cy={y - r * 0.4}
        r={Math.max(r * 0.22, 1)}
        fill="#fff"
        opacity="0.9"
      />
    </g>
  )
}

export function Bubblis({
  stage,
  mood,
  color,
  size = 240,
  chewing = false,
  className,
}: PetArtProps) {
  // useId output can contain ':' or other characters that break url(#...)
  const uid = 'bub' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bodyId = `${uid}-body`
  const rimId = `${uid}-rim`
  const bubId = `${uid}-bub`

  const light = shade(color, 0.5)
  const dark = shade(color, -0.25)
  const s = SCALES[stage]
  const babyEyes = stage === 1
  const eyeR = babyEyes ? 16 : 12
  const eyeY = babyEyes ? 98 : 96
  const eyeDx = babyEyes ? 21 : 20

  return (
    <svg
      className={petClassName('bubblis', mood, chewing, className)}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={petLabel('Bubblis', stage, mood)}
    >
      <defs>
        <radialGradient id={bodyId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="55%" stopColor={light} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} stopOpacity="0.8" />
        </radialGradient>
        <radialGradient id={bubId} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor={light} stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={RIM_PINK} />
          <stop offset="35%" stopColor={RIM_BLUE} />
          <stop offset="70%" stopColor={RIM_VIOLET} />
          <stop offset="100%" stopColor={RIM_MINT} />
        </linearGradient>
      </defs>

      <ellipse
        cx="100"
        cy="180"
        rx={26 + 22 * s}
        ry={4 + 4 * s}
        fill="#000"
        opacity="0.12"
      />

      {stage === 4 && (
        <g aria-hidden="true">
          <Sparkle x={28} y={64} s={10} fill="#ffd54a" n={0} />
          <Sparkle x={174} y={50} s={12} fill="#ffe27a" n={1} />
          <Sparkle x={170} y={136} s={8} fill="#ffd54a" n={2} />
          <Sparkle x={30} y={140} s={7} fill="#ffe27a" n={3} />
        </g>
      )}

      <g transform={groundScale(stage)}>
        <g className="bubblis-anim">
          {stage >= 3 && (
            <path
              d="M100 148 C86 154 112 160 100 167 C92 172 106 174 100 177"
              fill="none"
              stroke={light}
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}

          {stage === 4 && (
            <g className="pet-extra pet-orbit pet-orbit-ring">
              <Bub x={100} y={42} r={6} fillId={bubId} edge={dark} />
              <Bub x={158} y={88} r={4} fillId={bubId} edge={dark} />
              <Bub x={146} y={152} r={7} fillId={bubId} edge={dark} />
              <Bub x={62} y={156} r={5} fillId={bubId} edge={dark} />
              <Bub x={44} y={80} r={4} fillId={bubId} edge={dark} />
            </g>
          )}
          {stage >= 2 && (
            <g className="pet-extra pet-orbit">
              <Bub x={154} y={70} r={8} fillId={bubId} edge={dark} />
            </g>
          )}

          {/* body */}
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill={`url(#${bodyId})`}
            stroke={dark}
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R - 2.5}
            fill="none"
            stroke={`url(#${rimId})`}
            strokeWidth="3"
            opacity="0.5"
          />
          <g
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.85"
            aria-hidden="true"
          >
            <path d={arcPath(R - 4, 196, 252)} stroke={RIM_PINK} />
            <path d={arcPath(R - 4, 300, 352)} stroke={RIM_BLUE} />
            <path d={arcPath(R - 4, 28, 78)} stroke={RIM_VIOLET} />
            <path d={arcPath(R - 4, 108, 150)} stroke={RIM_MINT} />
          </g>
          {/* window-like highlight */}
          <path
            d="M70 84 A36 36 0 0 1 90 68"
            fill="none"
            stroke="#fff"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.9"
          />
          <circle cx="98" cy="65" r="2.8" fill="#fff" opacity="0.9" />

          {/* lopsided foam tuft */}
          {stage >= 2 && (
            <g>
              <Bub x={84} y={60} r={10} fillId={bubId} edge={dark} />
              <Bub x={100} y={52} r={8} fillId={bubId} edge={dark} />
              <Bub x={113} y={58} r={6} fillId={bubId} edge={dark} />
              <Bub x={92} y={44} r={5} fillId={bubId} edge={dark} />
              <Bub x={72} y={50} r={3.5} fillId={bubId} edge={dark} />
            </g>
          )}

          {/* bubble arms */}
          {stage >= 3 && (
            <g>
              <g className="pet-extra pet-arm-l">
                <ellipse
                  cx="54"
                  cy="118"
                  rx="8"
                  ry="13"
                  transform="rotate(28 54 118)"
                  fill={`url(#${bubId})`}
                  stroke={dark}
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                />
              </g>
              <g className="pet-extra pet-arm-r">
                <ellipse
                  cx="146"
                  cy="118"
                  rx="8"
                  ry="13"
                  transform="rotate(-28 146 118)"
                  fill={`url(#${bubId})`}
                  stroke={dark}
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                />
              </g>
            </g>
          )}

          {stage === 4 && <Cheeks cx={CX} y={eyeY + 16} dx={33} />}

          <Eyes cx={CX} y={eyeY} dx={eyeDx} r={eyeR} mood={mood} />
          <Mouth cx={CX} y={eyeY} mood={mood} />

          {mood === 'sleeping' && <SleepZs x={142} y={60} />}
        </g>
      </g>
    </svg>
  )
}
