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

export type { PetArtProps }

const CX = 100
const CY = 118
const R = 46

function fluffRing(count: number, radius: number, ringR: number) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return {
      x: CX + Math.cos(a) * ringR,
      y: CY + Math.sin(a) * ringR * 0.96,
      r: radius,
    }
  })
}

export function Dammis({
  stage,
  mood,
  color,
  size = 240,
  chewing = false,
  className,
}: PetArtProps) {
  const light = shade(color, 0.35)
  const lighter = shade(color, 0.6)
  const dark = shade(color, -0.25)
  const s = SCALES[stage]
  const big = stage >= 3
  const fluff = fluffRing(big ? 14 : 16, big ? 14 : 11, R - 2)
  const babyEyes = stage === 1
  const eyeR = babyEyes ? 14 : 11
  const eyeY = babyEyes ? 112 : 108
  const eyeDx = babyEyes ? 22 : 21

  return (
    <svg
      className={petClassName('dammis', mood, chewing, className)}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={petLabel('Dammis', stage, mood)}
    >
      <ellipse
        cx="100"
        cy="180"
        rx={30 + 24 * s}
        ry={5 + 5 * s}
        fill="#000"
        opacity="0.12"
      />

      {stage === 4 && (
        <g aria-hidden="true">
          <Sparkle x={28} y={60} s={10} fill="#ffd54a" n={0} />
          <Sparkle x={172} y={50} s={12} fill="#ffe27a" n={1} />
          <Sparkle x={166} y={128} s={8} fill="#ffd54a" n={2} />
          <Sparkle x={34} y={134} s={7} fill="#ffe27a" n={3} />
        </g>
      )}

      <g transform={groundScale(stage)}>
        <g className="dammis-anim">
          {big && (
            <g className={stage === 4 ? 'pet-extra pet-tail-wag' : undefined}>
              <circle cx="152" cy="140" r="9" fill={dark} />
              <circle cx="160" cy="132" r="8" fill={color} />
              <circle cx="164" cy="142" r="6" fill={light} />
            </g>
          )}
          {stage >= 2 && (
            <g>
              <g className="pet-extra pet-antenna-l">
                <path
                  d="M82 76 Q74 56 68 52"
                  stroke={dark}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="67" cy="51" r="6" fill={light} />
              </g>
              <g className="pet-extra pet-antenna-r">
                <path
                  d="M118 76 Q126 56 132 52"
                  stroke={dark}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle cx="133" cy="51" r="6" fill={light} />
              </g>
            </g>
          )}
          {stage >= 2 && (
            <g fill={dark}>
              <ellipse cx="78" cy="168" rx="13" ry="8" />
              <ellipse cx="122" cy="168" rx="13" ry="8" />
            </g>
          )}
          {big && (
            <g fill={dark}>
              <g className="pet-extra pet-arm-l">
                <ellipse
                  cx="50"
                  cy="128"
                  rx="9"
                  ry="13"
                  transform="rotate(25 50 128)"
                />
              </g>
              <g className="pet-extra pet-arm-r">
                <ellipse
                  cx="150"
                  cy="128"
                  rx="9"
                  ry="13"
                  transform="rotate(-25 150 128)"
                />
              </g>
            </g>
          )}

          <g fill={dark}>
            {fluff.map((f, i) => (
              <circle key={i} cx={f.x} cy={f.y + 2} r={f.r} />
            ))}
          </g>
          <g fill={color}>
            {fluff.map((f, i) => (
              <circle key={i} cx={f.x} cy={f.y} r={f.r} />
            ))}
          </g>
          <circle cx={CX} cy={CY} r={R} fill={color} />
          <g fill={light}>
            {fluff.map((f, i) =>
              i % 2 === 0 ? (
                <circle key={i} cx={f.x - 2} cy={f.y - 3} r={f.r * 0.35} />
              ) : null,
            )}
          </g>
          <ellipse
            cx={CX}
            cy={CY + 20}
            rx="26"
            ry="20"
            fill={lighter}
            opacity="0.85"
          />

          <g>
            <path
              d="M100 74 Q92 54 98 46 Q100 58 104 48 Q112 60 100 74 Z"
              fill={dark}
            />
            <path
              d="M100 72 Q95 58 99 52 Q102 60 105 54 Q108 62 100 72 Z"
              fill={light}
            />
          </g>

          {stage === 4 && <Cheeks cx={CX} y={eyeY + 16} />}

          <Eyes cx={CX} y={eyeY} dx={eyeDx} r={eyeR} mood={mood} />
          <Mouth cx={CX} y={eyeY} mood={mood} />

          {mood === 'sleeping' && <SleepZs x={140} y={70} />}
        </g>
      </g>
    </svg>
  )
}
