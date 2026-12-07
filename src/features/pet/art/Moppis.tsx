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
const KNOT_Y = 56

const BODY =
  'M100 50 C112 72 160 92 160 128 C160 152 132 162 100 162 C68 162 40 152 40 128 C40 92 88 72 100 50 Z'

/** Left-side strand outlines (mirrored for the right side). All start at the knot. */
const STRANDS = {
  // long outer
  A: 'M100 58 C82 60 58 78 52 108 C48 126 50 144 56 160',
  // medium
  B: 'M100 58 C86 64 62 82 58 108 C56 122 58 134 60 144',
  // short fringe, ends above the eye
  C: 'M100 58 C90 66 78 74 70 92',
  // tiny fringe
  D: 'M100 58 C94 68 88 74 84 84',
}

function mirror(d: string) {
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_m, x, y) => {
    return `${200 - Number(x)} ${y}`
  })
}

type StrandKey = keyof typeof STRANDS

const SETS: Record<1 | 2 | 3 | 4, StrandKey[]> = {
  1: ['D', 'C'],
  2: ['D', 'C', 'B'],
  3: ['D', 'C', 'B', 'A'],
  4: ['D', 'C', 'B', 'A'],
}

export function Moppis({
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
  const darker = shade(color, -0.4)
  const s = SCALES[stage]
  const babyEyes = stage === 1
  const eyeR = babyEyes ? 15 : 12
  const eyeY = 114
  const eyeDx = babyEyes ? 23 : 21

  const keys = stage >= 1 ? SETS[stage as 1 | 2 | 3 | 4] : []
  const yarn = [color, light, dark]
  // Draw longest (outermost) first so short fringe lies on top.
  const order = [...keys].reverse()
  const strands = order.flatMap((k, i) =>
    (['l', 'r'] as const).map((side, j) => ({
      key: `${k}${side}`,
      d: side === 'l' ? STRANDS[k] : mirror(STRANDS[k]),
      fill: yarn[(i + j) % 3],
      width: k === 'D' || k === 'C' ? 10 : 11,
    })),
  )

  const braidPoints = [0, 1, 2, 3, 4].map((i) => ({
    y: 104 + i * 12,
    x: 40 + (i % 2 === 0 ? 0 : 2),
    i,
  }))
  const braid = (side: 'l' | 'r') => (
    // Mirroring sits on the outer <g>: a CSS transform animation would
    // override a transform attribute on the same element.
    <g transform={side === 'r' ? 'translate(200 0) scale(-1 1)' : undefined}>
      <g className={`pet-extra pet-braid-${side}`}>
        {braidPoints.map((p) => (
          <ellipse
            key={p.i}
            cx={p.x}
            cy={p.y}
            rx="8"
            ry="6"
            transform={`rotate(${p.i % 2 === 0 ? 35 : -35} ${p.x} ${p.y})`}
            fill={p.i % 2 === 0 ? light : color}
            stroke={darker}
            strokeWidth="1.5"
          />
        ))}
        <circle cx="41" cy="164" r="5" fill={dark} stroke={darker} />
      </g>
    </g>
  )

  return (
    <svg
      className={petClassName('moppis', mood, chewing, className)}
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={petLabel('Moppis', stage, mood)}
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
          <Sparkle x={24} y={58} s={10} fill="#ffd54a" n={0} />
          <Sparkle x={176} y={46} s={12} fill="#ffe27a" n={1} />
          <Sparkle x={178} y={128} s={8} fill="#ffd54a" n={2} />
          <Sparkle x={22} y={132} s={7} fill="#ffe27a" n={3} />
        </g>
      )}

      <g transform={groundScale(stage)}>
        <g className="moppis-anim">
          {stage >= 2 && (
            <g fill={dark} stroke={darker} strokeWidth="1.5">
              <ellipse
                className="pet-extra pet-foot-l"
                cx="76"
                cy="168"
                rx="15"
                ry="9"
              />
              <ellipse
                className="pet-extra pet-foot-r"
                cx="124"
                cy="168"
                rx="15"
                ry="9"
              />
            </g>
          )}

          {stage >= 3 && (
            <g fill={dark} stroke={darker} strokeWidth="1.5">
              <g className="pet-extra pet-arm-l">
                <ellipse
                  cx="36"
                  cy="136"
                  rx="8"
                  ry="13"
                  transform="rotate(25 36 136)"
                />
              </g>
              <g className="pet-extra pet-arm-r">
                <ellipse
                  cx="164"
                  cy="136"
                  rx="8"
                  ry="13"
                  transform="rotate(-25 164 136)"
                />
              </g>
            </g>
          )}

          <path d={BODY} fill={color} stroke={darker} strokeWidth="2" />
          <ellipse
            cx={CX}
            cy="146"
            rx="30"
            ry="14"
            fill={lighter}
            opacity="0.75"
          />
          <path
            d="M70 96 Q76 86 86 80"
            fill="none"
            stroke="#fff"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.45"
          />

          {stage === 4 && <Cheeks cx={CX} y={eyeY + 16} dx={36} />}

          <Eyes cx={CX} y={eyeY} dx={eyeDx} r={eyeR} mood={mood} />
          <Mouth cx={CX} y={eyeY} mood={mood} />

          {/* yarn fringe: swings as a unit around the knot */}
          <g className="moppis-fringe">
            {stage === 4 && (
              <>
                {braid('l')}
                {braid('r')}
              </>
            )}
            {strands.map((st) => (
              <g key={st.key} fill="none" strokeLinecap="round">
                <path d={st.d} stroke={darker} strokeWidth={st.width + 3} />
                <path d={st.d} stroke={st.fill} strokeWidth={st.width} />
                <path
                  d={st.d}
                  stroke="#fff"
                  strokeWidth="2"
                  opacity="0.25"
                  transform="translate(-1.5 -1)"
                />
              </g>
            ))}
            {stage < 3 ? (
              <circle
                cx={CX}
                cy={KNOT_Y}
                r="8"
                fill={dark}
                stroke={darker}
                strokeWidth="1.5"
              />
            ) : (
              <g stroke={darker} strokeWidth="1.5">
                <ellipse
                  cx="84"
                  cy="46"
                  rx="15"
                  ry="9"
                  transform="rotate(-22 84 46)"
                  fill={light}
                />
                <ellipse
                  cx="116"
                  cy="46"
                  rx="15"
                  ry="9"
                  transform="rotate(22 116 46)"
                  fill={light}
                />
                <circle cx={CX} cy="52" r="8" fill={color} />
              </g>
            )}
          </g>

          {mood === 'sleeping' && <SleepZs x={148} y={64} />}
        </g>
      </g>
    </svg>
  )
}
