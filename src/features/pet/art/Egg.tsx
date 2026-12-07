import './petArt.css'
import { shade } from './shade'

export function Egg({
  color,
  size = 240,
  wobble = false,
}: {
  color: string
  size?: number
  wobble?: boolean
}) {
  const light = shade(color, 0.75)
  const dark = shade(color, -0.2)
  const spots: [number, number, number][] = [
    [82, 100, 6],
    [118, 92, 5],
    [100, 130, 7],
    [76, 144, 4.5],
    [126, 142, 5.5],
    [104, 76, 3.5],
  ]
  return (
    <svg
      className="dammis-svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label="Ägg"
    >
      <ellipse cx="100" cy="180" rx="48" ry="9" fill="#000" opacity="0.12" />
      <g className={wobble ? 'dammis-egg-wobble' : undefined}>
        <path
          d="M100 30 C138 30 156 92 156 128 C156 160 132 180 100 180 C68 180 44 160 44 128 C44 92 62 30 100 30 Z"
          fill={light}
          stroke={dark}
          strokeWidth="3"
        />
        {spots.map(([x, y, r]) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx={r}
            ry={r * 0.85}
            fill={color}
          />
        ))}
        <ellipse
          cx="80"
          cy="66"
          rx="9"
          ry="16"
          fill="#fff"
          opacity="0.55"
          transform="rotate(20 80 66)"
        />
      </g>
    </svg>
  )
}
