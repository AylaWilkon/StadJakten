import { INK, type PetArtProps } from './constants'

type Mood = PetArtProps['mood']

/** Both eyes (or closed sleeping arcs) centred on `cx`, `dx` apart. */
export function Eyes({
  cx = 100,
  y,
  dx,
  r,
  mood,
}: {
  cx?: number
  y: number
  dx: number
  r: number
  mood: Mood
}) {
  const pupilR = r * 0.64
  const look = mood === 'hungry' ? -4 : 0
  if (mood === 'sleeping') {
    return (
      <g stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path
          d={`M${cx - dx - r * 0.8} ${y} Q${cx - dx} ${y + r * 0.9} ${cx - dx + r * 0.8} ${y}`}
        />
        <path
          d={`M${cx + dx - r * 0.8} ${y} Q${cx + dx} ${y + r * 0.9} ${cx + dx + r * 0.8} ${y}`}
        />
      </g>
    )
  }
  return (
    <g>
      {[-1, 1].map((d) => {
        const ex = cx + d * dx
        return (
          <g key={d}>
            <circle
              cx={ex}
              cy={y}
              r={r}
              fill="#fff"
              stroke={INK}
              strokeWidth="1.5"
            />
            <circle cx={ex} cy={y + look} r={pupilR} fill={INK} />
            <circle
              cx={ex - pupilR * 0.35}
              cy={y + look - pupilR * 0.4}
              r={pupilR * 0.38}
              fill="#fff"
            />
            {mood === 'happy' && (
              <circle
                cx={ex + pupilR * 0.4}
                cy={y + look + pupilR * 0.35}
                r={pupilR * 0.18}
                fill="#fff"
              />
            )}
          </g>
        )
      })}
    </g>
  )
}

/** Mouth hanging below the eye line `y`. Animates when the root has `pet-chewing`. */
export function Mouth({
  cx = 100,
  y,
  mood,
}: {
  cx?: number
  y: number
  mood: Mood
}) {
  return (
    <g className="pet-chew">
      {mood === 'happy' ? (
        <g>
          <path
            d={`M${cx - 11} ${y + 20} Q${cx} ${y + 38} ${cx + 11} ${y + 20} Z`}
            fill={INK}
          />
          <path
            d={`M${cx - 5} ${y + 29} Q${cx} ${y + 24} ${cx + 5} ${y + 29} Q${cx} ${y + 34} ${cx - 5} ${y + 29} Z`}
            fill="#ff7a8a"
          />
        </g>
      ) : mood === 'hungry' ? (
        <ellipse cx={cx} cy={y + 26} rx="5" ry="6.5" fill={INK} />
      ) : (
        <path
          d={`M${cx - 7} ${y + 24} Q${cx} ${y + 30} ${cx + 7} ${y + 24}`}
          stroke={INK}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

export function Cheeks({
  cx = 100,
  y,
  dx = 34,
}: {
  cx?: number
  y: number
  dx?: number
}) {
  return (
    <g fill="#ff8fa3" opacity="0.7">
      <ellipse cx={cx - dx} cy={y} rx="8" ry="5" />
      <ellipse cx={cx + dx} cy={y} rx="8" ry="5" />
    </g>
  )
}

/** Floating Z / z for sleeping pets. */
export function SleepZs({ x = 140, y = 70 }: { x?: number; y?: number }) {
  return (
    <g aria-hidden="true">
      <text className="pet-z" x={x} y={y} fontSize="22">
        Z
      </text>
      <text className="pet-z pet-z2" x={x + 14} y={y - 18} fontSize="15">
        z
      </text>
    </g>
  )
}

export function Sparkle({
  x,
  y,
  s,
  fill,
  n,
}: {
  x: number
  y: number
  s: number
  fill: string
  n: number
}) {
  const d = `M0 ${-s} L${s * 0.3} ${-s * 0.3} L${s} 0 L${s * 0.3} ${s * 0.3} L0 ${s} L${-s * 0.3} ${s * 0.3} L${-s} 0 L${-s * 0.3} ${-s * 0.3} Z`
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className={`pet-sparkle pet-sparkle-${n}`} d={d} fill={fill} />
    </g>
  )
}
