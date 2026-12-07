import type { ReactNode } from 'react'
import { Icon } from '../icons'
import { Cloud, Mp, Star } from './art'
import { INK, poly } from './geometry'
import { SceneLayers, type WallPattern } from './scenes'
import { skyPeriod, WINDOW_SKY } from './sky'
import { cx, hashString, useSvgId, vars } from './util'
import './house.css'

export type { WallPattern }

type SceneKind =
  'hall' | 'room' | 'yard' | 'attic' | 'front' | 'desk' | 'kitchen'

/* ------------------------------------------------------------------ */
/* RoomScene                                                           */
/* ------------------------------------------------------------------ */

export function RoomScene({
  kind,
  color,
  pattern = 'plain',
  hour = 12,
  children,
  className,
}: {
  kind: SceneKind
  color?: string
  pattern?: WallPattern
  hour?: number
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cx('house-scene', `house-scene-${kind}`, className)}
      data-kind={kind}
      style={color ? vars({ '--scene-color': color }) : undefined}
    >
      <div className="house-scene-bg" aria-hidden="true">
        <SceneLayers kind={kind} pattern={pattern} hour={hour} />
      </div>
      <div className="house-scene-content">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* HouseDoor                                                           */
/* ------------------------------------------------------------------ */

export function HouseDoor({
  color,
  name,
  onClick,
  children,
  badge,
  ariaLabel,
}: {
  color: string
  name: string
  onClick: () => void
  children: ReactNode
  badge?: ReactNode
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      className="house-door"
      style={vars({ '--door-color': color })}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      <span className="house-door-frame">
        <span className="house-door-inside" aria-hidden="true" />
        <span className="house-door-leaf">
          <span className="house-door-window">{children}</span>
          <span className="house-door-panels" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="house-door-handle" aria-hidden="true" />
          <span className="house-door-sign">
            <span className="house-door-strings" aria-hidden="true" />
            <span className="house-door-name">{name}</span>
          </span>
        </span>
      </span>
      <span className="house-door-mat" aria-hidden="true" />
      {badge ? <span className="house-door-badge">{badge}</span> : null}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* SkyWindow                                                           */
/* ------------------------------------------------------------------ */

function Sill({ night }: { night: boolean }) {
  return (
    <g>
      <Mp
        d={poly([
          [8, 120],
          [112, 118],
          [114, 134],
          [6, 136],
        ])}
        fill="#d99a5b"
        dx={2}
        dy={3}
      />
      {night ? (
        // a little jar lamp
        <g>
          <circle cx="86" cy="108" r="13" fill="#f2b83b" fillOpacity={0.3} />
          <Mp
            d="M78 118 Q76 100 86 98 Q96 100 94 118Z"
            fill="#f2b83b"
            sw={2.5}
            dx={2}
            dy={2}
          />
          <path
            d="M82 98 h8"
            stroke={INK}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      ) : (
        // a little pot with a sprout
        <g>
          <path
            d="M86 100 q-10 -2 -12 -10 q10 0 12 10Z M86 100 q10 -2 12 -12 q-10 2 -12 12Z"
            fill="#1f6f63"
            stroke={INK}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Mp
            d={poly([
              [76, 100],
              [96, 100],
              [93, 118],
              [79, 118],
            ])}
            fill="#d9472f"
            sw={2.5}
            dx={2}
            dy={2}
          />
        </g>
      )}
    </g>
  )
}

function Curtains() {
  const left = 'M8 12 H36 Q42 48 31 76 Q40 100 36 124 H8Z'
  const right = 'M112 12 H84 Q78 48 89 76 Q80 100 84 124 H112Z'
  return (
    <g>
      <path d="M2 11 H118" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle
        cx="3"
        cy="11"
        r="4"
        fill="#f2b83b"
        stroke={INK}
        strokeWidth={2}
      />
      <circle
        cx="117"
        cy="11"
        r="4"
        fill="#f2b83b"
        stroke={INK}
        strokeWidth={2}
      />
      <Mp d={left} fill="#f0a3a0" sw={2.5} dx={2} dy={2} />
      <Mp d={right} fill="#f0a3a0" sw={2.5} dx={-2} dy={2} />
      <path
        d="M20 22 V110 M27 24 V100 M100 22 V110 M93 24 V100"
        stroke={INK}
        strokeOpacity={0.3}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  )
}

function SkyArt({ hour }: { hour: number }) {
  const period = skyPeriod(hour)
  return (
    <g>
      <rect x="0" y="0" width="120" height="130" fill={WINDOW_SKY[period]} />
      {period === 'night' ? (
        <g>
          <Mp
            d="M70 26 A20 20 0 1 0 88 56 A15 15 0 1 1 70 26Z"
            fill="#fffaf0"
            sw={2.5}
            dx={2}
            dy={2}
          />
          <Star x={38} y={34} r={6} fill="#f2b83b" />
          <Star x={92} y={26} r={4} fill="#f2b83b" />
          <Star x={46} y={70} r={4} fill="#fffaf0" />
          <Star x={84} y={74} r={5} fill="#f2b83b" />
        </g>
      ) : (
        <g>
          <circle
            cx={period === 'day' ? 80 : 60}
            cy={period === 'day' ? 36 : 92}
            r={period === 'day' ? 15 : 20}
            fill={period === 'evening' ? '#d9472f' : '#f2b83b'}
            stroke={INK}
            strokeWidth={2.5}
          />
          <g transform="translate(18 34) scale(0.5)">
            <Cloud fill={period === 'evening' ? '#f0a3a0' : '#fffaf0'} />
          </g>
        </g>
      )}
      <path
        d="M0 108 Q30 90 62 104 Q92 92 120 106 V130 H0Z"
        fill="#1f6f63"
        stroke={INK}
        strokeWidth={2.5}
      />
    </g>
  )
}

export function SkyWindow({
  hour,
  size = 180,
  round = false,
}: {
  hour: number
  size?: number
  round?: boolean
}) {
  const id = useSvgId()
  const period = skyPeriod(hour)
  const clipId = `${id}-pane`
  return (
    <svg
      className="house-skywindow"
      data-period={period}
      data-shape={round ? 'round' : 'square'}
      width={size}
      height={(size * 150) / 120}
      viewBox="0 0 120 150"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          {round ? (
            <circle cx="60" cy="62" r="46" />
          ) : (
            <path
              d={poly([
                [22, 20],
                [98, 19],
                [99, 118],
                [21, 119],
              ])}
            />
          )}
        </clipPath>
      </defs>
      {round ? (
        <g>
          <circle cx="63" cy="65" r="49" fill="#d99a5b" />
        </g>
      ) : null}
      <g clipPath={`url(#${clipId})`}>
        <SkyArt hour={hour} />
      </g>
      {round ? (
        <g>
          <circle
            cx="60"
            cy="62"
            r="47"
            fill="none"
            stroke={INK}
            strokeWidth={4}
          />
          <path d="M60 16 V108 M14 62 H106" stroke={INK} strokeWidth={4} />
        </g>
      ) : (
        <g>
          <path
            d={poly([
              [22, 20],
              [98, 19],
              [99, 118],
              [21, 119],
            ])}
            fill="none"
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
          <path d="M60 19 V119 M21 68 H99" stroke={INK} strokeWidth={4} />
          <Curtains />
        </g>
      )}
      <Sill night={period === 'night'} />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* GrowthRuler                                                         */
/* ------------------------------------------------------------------ */

export function GrowthRuler({
  stageNames,
  stage,
  fraction,
  color,
  label,
}: {
  stageNames: readonly string[]
  stage: number
  fraction: number
  color: string
  label: string
}) {
  const n = stageNames.length
  const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0))
  const pct = Math.round(f * 100)
  const last = n - 1
  const s = Math.min(Math.max(0, Math.floor(stage)), Math.max(0, last))
  const height = last > 0 ? (s >= last ? 1 : (s + f) / last) : 1
  return (
    <div
      className="house-ruler"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      style={vars({ '--ruler-color': color, '--ruler-h': height })}
    >
      <div className="house-ruler-board">
        <div className="house-ruler-track">
          <span className="house-ruler-pencil" />
          <span className="house-ruler-now" />
          {stageNames.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="house-ruler-mark"
              data-state={i < s ? 'past' : i === s ? 'now' : 'next'}
              data-edge={i === 0 ? 'first' : i === last ? 'last' : undefined}
              style={vars({ '--pos': last > 0 ? i / last : 0 })}
            >
              <span className="house-ruler-tick" />
              <span className="house-ruler-name">{name}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* SignBoard                                                           */
/* ------------------------------------------------------------------ */

/** A hanging painted wooden sign: ink text on paper. Use it as a scene title. */
export function SignBoard({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'h1' | 'h2' | 'div'
}) {
  return (
    <Tag className={cx('house-sign', className)}>
      <span className="house-sign-ropes" aria-hidden="true">
        <i />
        <i />
      </span>
      <span className="house-sign-board">
        <span className="house-sign-text">{children}</span>
      </span>
    </Tag>
  )
}

/* ------------------------------------------------------------------ */
/* Rug, TreatBowl                                                      */
/* ------------------------------------------------------------------ */

/** Fringe tassels around the two short ends of the rug oval. */
const FRINGE = [-48, -24, 0, 24, 48].flatMap((deg) => {
  const a = (deg * Math.PI) / 180
  return [-1, 1].map((side) => {
    const x = 150 + side * 128 * Math.cos(a)
    const y = 50 + 38 * Math.sin(a)
    const x2 = x + side * 13
    const y2 = y + deg * 0.18
    return `M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`
  })
})

/**
 * A flat oval rug seen in perspective (about 3:1). The children (the pet)
 * stand on its upper half; the oval is cream so a same-coloured pet never
 * disappears into it.
 */
export function Rug({
  color,
  children,
}: {
  color: string
  children: ReactNode
}) {
  return (
    <div className="house-rug" style={vars({ '--rug-color': color })}>
      <div className="house-rug-inner">{children}</div>
      <svg
        className="house-rug-mat"
        viewBox="0 0 300 100"
        aria-hidden="true"
        focusable="false"
      >
        <g strokeLinecap="round">
          <path d={FRINGE.join(' ')} stroke={INK} strokeWidth={8} fill="none" />
          <path
            d={FRINGE.join(' ')}
            stroke={color}
            strokeWidth={4}
            fill="none"
          />
        </g>
        <Mp
          d="M22 50 A128 38 0 1 0 278 50 A128 38 0 1 0 22 50Z"
          fill="#fffaf0"
          dx={4}
          dy={4}
        />
        <ellipse
          cx="150"
          cy="50"
          rx="110"
          ry="28"
          fill="none"
          stroke={color}
          strokeWidth={6}
        />
        <ellipse
          cx="150"
          cy="50"
          rx="92"
          ry="20"
          fill="none"
          stroke={INK}
          strokeOpacity={0.35}
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      </svg>
    </div>
  )
}

export function TreatBowl({
  children,
  empty = false,
}: {
  children?: ReactNode
  empty?: boolean
}) {
  return (
    <div className="house-bowl" data-empty={empty ? 'true' : 'false'}>
      <svg
        className="house-bowl-back"
        viewBox="0 0 200 100"
        aria-hidden="true"
        focusable="false"
      >
        <ellipse
          cx="100"
          cy="30"
          rx="90"
          ry="14"
          fill="#8a5a36"
          stroke={INK}
          strokeWidth={3}
        />
        {empty ? (
          <g fill="#d99a5b" stroke={INK} strokeWidth={1.5}>
            <circle cx="78" cy="32" r="3" />
            <circle cx="112" cy="29" r="2.5" />
            <circle cx="132" cy="34" r="2" />
          </g>
        ) : null}
      </svg>
      <div className="house-bowl-treats">{empty ? null : children}</div>
      <svg
        className="house-bowl-front"
        viewBox="0 0 200 100"
        aria-hidden="true"
        focusable="false"
      >
        <Mp
          d="M10 30 Q100 56 190 30 Q186 84 100 92 Q14 84 10 30Z"
          fill="#d9472f"
          dx={4}
          dy={3}
        />
        <Mp
          d="M8 28 Q100 54 192 28 L190 38 Q100 64 10 38Z"
          fill="#f2b83b"
          dx={0}
          dy={2}
        />
        <g fill="#fffaf0" stroke={INK} strokeWidth={2}>
          <circle cx="56" cy="64" r="5" />
          <circle cx="100" cy="72" r="5" />
          <circle cx="144" cy="64" r="5" />
        </g>
      </svg>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ClothesLine, ChoreTag                                               */
/* ------------------------------------------------------------------ */

export function ClothesLine({ children }: { children: ReactNode }) {
  return <ul className="house-line">{children}</ul>
}

function Peg() {
  return (
    <svg
      className="house-peg"
      viewBox="0 0 24 56"
      aria-hidden="true"
      focusable="false"
    >
      <Mp
        d={poly([
          [5, 2],
          [19, 2],
          [18, 54],
          [6, 54],
        ])}
        fill="#d99a5b"
        sw={2.5}
        dx={2}
        dy={1}
      />
      <path d="M12 22 V54" stroke={INK} strokeWidth={2.5} />
      <path d="M6 18 H18" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    </svg>
  )
}

function DefaultStamp() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <circle
        cx="30"
        cy="30"
        r="26"
        fill="#fffaf0"
        stroke={INK}
        strokeWidth={4}
      />
      <circle
        cx="30"
        cy="30"
        r="20"
        fill="none"
        stroke={INK}
        strokeWidth={2}
        strokeDasharray="4 4"
      />
      <path
        d="M17 31 L26 40 L44 20"
        fill="none"
        stroke="#1f6f63"
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChoreTag({
  picture,
  title,
  treats,
  done,
  stamp,
  popped = false,
  ariaLabel,
  onClick,
  corner,
  color,
}: {
  picture: ReactNode
  title: string
  treats: ReactNode
  done: boolean
  stamp?: ReactNode
  popped?: boolean
  ariaLabel: string
  onClick: () => void
  corner?: ReactNode
  color: string
}) {
  const h = hashString(title)
  const tilt = ((h % 9) - 4) * 0.6 // -2.4deg .. 2.4deg
  const delay = -((h >> 3) % 40) / 10 // 0 .. -3.9s
  return (
    <li
      className="house-tag"
      data-done={done ? 'true' : 'false'}
      style={vars({
        '--tag-color': color,
        '--tilt': `${tilt}deg`,
        '--sway-delay': `${delay}s`,
      })}
    >
      <Peg />
      <div className="house-tag-swing">
        <button
          type="button"
          className={cx('house-tag-main', popped && 'house-tag-pop')}
          disabled={done}
          aria-disabled={done}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          <span className="house-tag-picture">{picture}</span>
          <span className="house-tag-title">{title}</span>
          <span className="house-tag-treats">{treats}</span>
          {done ? (
            <span className="house-tag-stamp">{stamp ?? <DefaultStamp />}</span>
          ) : null}
        </button>
        {corner ? <span className="house-tag-corner">{corner}</span> : null}
      </div>
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* EnvelopeTag                                                         */
/* ------------------------------------------------------------------ */

/** A wax seal with a hand-cut question mark. */
function EnvelopeSeal() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <Mp
        d="M24 4 C34 3 42 10 41 21 C44 30 38 42 26 43 C16 46 6 38 7 27 C4 16 12 5 24 4Z"
        fill="#d9472f"
        sw={3}
        dx={2}
        dy={2}
      />
      <path
        d="M17.5 19 Q17.5 12.5 24 12.5 Q30.5 12.5 30.5 18.5 Q30.5 22.5 24 26 L24 29.5"
        fill="none"
        stroke="#fffaf0"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="35.5" r="2.6" fill="#fffaf0" />
    </svg>
  )
}

/**
 * A kluring hanging on the clothes line. It is an `<li>` that shares the
 * chore tag's classes (width, rope pieces, knots, peg and sway), so the two
 * kinds can be mixed on one `ClothesLine`.
 */
export function EnvelopeTag({
  state,
  label,
  ariaLabel,
  onClick,
  color,
  arriving = false,
}: {
  state: 'new' | 'solved'
  label: string
  ariaLabel: string
  onClick: () => void
  color: string
  arriving?: boolean
}) {
  const solved = state === 'solved'
  const h = hashString(label)
  const tilt = ((h % 9) - 4) * 0.6
  const delay = -((h >> 3) % 40) / 10
  return (
    <li
      className="house-tag house-envelope"
      data-state={state}
      style={vars({
        '--tag-color': color,
        '--tilt': `${tilt}deg`,
        '--sway-delay': `${delay}s`,
      })}
    >
      <Peg />
      <div className="house-tag-swing">
        <button
          type="button"
          className={cx(
            'house-tag-main',
            'house-envelope-main',
            arriving && !solved && 'house-envelope-arrive',
          )}
          disabled={solved}
          aria-disabled={solved}
          aria-label={ariaLabel}
          onClick={onClick}
        >
          {solved ? null : (
            <span className="house-envelope-flap" aria-hidden="true" />
          )}
          <span className="house-envelope-art" aria-hidden="true">
            {solved ? <Icon name="envelopeOpen" size={64} /> : <EnvelopeSeal />}
          </span>
          <span className="house-tag-title house-envelope-label">{label}</span>
          {solved ? (
            <span className="house-tag-stamp">
              <DefaultStamp />
            </span>
          ) : null}
        </button>
      </div>
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* ThoughtBubble                                                       */
/* ------------------------------------------------------------------ */

function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
}

/**
 * A thought cloud with two small bubbles leading down to the pet. It holds
 * one to three pictures, never text, and is one labelled image.
 */
export function ThoughtBubble({
  children,
  label,
  className,
}: {
  children: ReactNode
  label: string
  className?: string
}) {
  return (
    <div
      className={cx('house-thought', className)}
      role="img"
      aria-label={label}
    >
      <div className="house-thought-inner" aria-hidden="true">
        <svg
          className="house-thought-art"
          viewBox="0 0 220 150"
          focusable="false"
        >
          <Mp
            d="M52 98 Q20 96 24 66 Q24 44 48 44 Q48 16 84 22 Q104 2 132 22 Q164 10 174 40 Q206 44 198 72 Q202 100 166 100 Q132 114 102 102 Q78 114 52 98Z"
            fill="#fffaf0"
            sw={3.5}
            dx={3}
            dy={3}
          />
          <Mp d={circlePath(64, 124, 8)} fill="#fffaf0" sw={3} dx={2} dy={2} />
          <Mp
            d={circlePath(48, 141, 5)}
            fill="#fffaf0"
            sw={3}
            dx={1.5}
            dy={1.5}
          />
        </svg>
        <div className="house-thought-content">{children}</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* HouseFront                                                          */
/* ------------------------------------------------------------------ */

export function HouseFront({
  lit,
  total,
  label,
}: {
  lit: number
  total: number
  label: string
}) {
  const count = Math.max(0, Math.floor(total))
  const cols = count > 6 ? 4 : Math.min(3, Math.max(1, count))
  const rows = Math.max(1, Math.ceil(count / cols))
  const areaW = 190
  const areaH = 78
  const cell = Math.min(areaW / cols, areaH / rows)
  const win = Math.min(cell * 0.74, 42)
  const x0 = 160 - (cols * cell) / 2
  const y0 = 140
  return (
    <svg
      className="house-front"
      viewBox="0 0 320 330"
      role="img"
      aria-label={label}
    >
      <ellipse cx="160" cy="284" rx="152" ry="14" fill="#a9d49a" />
      <Mp
        d={poly([
          [140, 280],
          [180, 280],
          [222, 346],
          [98, 346],
        ])}
        fill="#f1d9b5"
        dx={3}
        dy={2}
      />
      <path
        d="M133 296 H187 M124 312 H196 M113 330 H207"
        stroke={INK}
        strokeOpacity={0.35}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Mp
        d={poly([
          [226, 100],
          [226, 40],
          [262, 42],
          [262, 112],
        ])}
        fill="#f2b83b"
      />
      <Mp
        d={poly([
          [48, 128],
          [272, 122],
          [278, 274],
          [42, 280],
        ])}
        fill="#fffaf0"
        dx={6}
        dy={5}
        sw={4}
      />
      <Mp
        d={poly([
          [26, 138],
          [160, 36],
          [296, 132],
        ])}
        fill="#d9472f"
        dx={6}
        dy={5}
        sw={4}
      />
      {Array.from({ length: count }, (_, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        const cxw = x0 + col * cell + cell / 2
        const cyw = y0 + row * cell + cell / 2
        const on = i < lit
        const tilt = ((i * 7) % 5) - 2
        return (
          <g
            key={i}
            transform={`translate(${cxw} ${cyw}) rotate(${tilt})`}
            data-lit={on ? 'true' : 'false'}
          >
            {on ? (
              <>
                <circle r={win * 0.95} fill="#f2b83b" fillOpacity={0.28} />
                <g stroke={INK} strokeWidth={2.5} strokeLinecap="round">
                  <path
                    d={`M0 ${-win * 0.78} V${-win * 0.98} M${win * 0.78} 0 H${win * 0.98} M${-win * 0.78} 0 H${-win * 0.98}`}
                  />
                </g>
              </>
            ) : null}
            <Mp
              d={`M${-win / 2} ${-win / 2} H${win / 2} V${win / 2} H${-win / 2}Z`}
              fill={on ? '#f2b83b' : '#8aa6ad'}
              dx={2}
              dy={2}
              sw={3}
            />
            <path
              d={`M0 ${-win / 2} V${win / 2} M${-win / 2} 0 H${win / 2}`}
              stroke={INK}
              strokeWidth={2.5}
            />
            {on ? null : (
              <path
                d={`M${-win / 2 + 3} ${-win / 4} H${win / 2 - 3} M${-win / 2 + 3} ${win / 4} H${win / 2 - 3}`}
                stroke={INK}
                strokeOpacity={0.5}
                strokeWidth={2}
              />
            )}
          </g>
        )
      })}
      <Mp
        d="M138 280 V246 Q138 226 160 226 Q182 226 182 246 V278Z"
        fill="#1f6f63"
        dx={3}
        dy={2}
        sw={3.5}
      />
      <circle cx="173" cy="256" r="3.5" fill="#f2b83b" stroke={INK} />
    </svg>
  )
}

/**
 * Use inside `<RoomScene kind="front">`. The house stands on the grass with a
 * garden path from its door; `title` goes in the sky above it and `below`
 * (a button, say) goes on the grass under it. Keep `below` shorter than
 * about the grass height minus 40px so the house stays anchored.
 */
export function HouseFrontStage({
  title,
  below,
  children,
}: {
  title?: ReactNode
  below?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="house-front-stage">
      {title ? <div className="house-front-title">{title}</div> : null}
      <div className="house-front-yard">{children}</div>
      <div className="house-front-below">{below}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* PaperConfetti                                                       */
/* ------------------------------------------------------------------ */

const CONFETTI_COLORS = [
  '#f2b83b',
  '#d9472f',
  '#8cc4dd',
  '#f0a3a0',
  '#1f6f63',
  '#fffaf0',
]

function ConfettiShape({ kind, fill }: { kind: number; fill: string }) {
  const stroke = {
    stroke: INK,
    strokeWidth: 2.5,
    strokeLinejoin: 'round' as const,
  }
  switch (kind % 4) {
    case 0:
      return (
        <rect
          x="2"
          y="8"
          width="8"
          height="26"
          rx="2"
          fill={fill}
          {...stroke}
        />
      )
    case 1:
      return <path d="M4 30 Q4 6 30 4 Q30 28 4 30Z" fill={fill} {...stroke} />
    case 2:
      return <circle cx="12" cy="12" r="7" fill={fill} {...stroke} />
    default:
      return (
        <path
          d="M16 2 L20 12 L30 13 L22 20 L25 30 L16 24 L7 30 L10 20 L2 13 L12 12Z"
          fill={fill}
          {...stroke}
        />
      )
  }
}

export function PaperConfetti({ pieces = 28 }: { pieces?: number }) {
  const count = Math.max(0, Math.min(80, Math.floor(pieces)))
  return (
    <div className="house-confetti" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const angle = i * 2.399963 // golden angle: even spread, no randomness
        const dist = 16 + ((i * 37) % 34)
        return (
          <span key={i} className="house-confetti-spot">
            <span
              className="house-confetti-piece"
              style={vars({
                '--dx': `${(Math.cos(angle) * dist).toFixed(1)}vmin`,
                '--dy': `${(Math.sin(angle) * dist * 0.8 - 8).toFixed(1)}vmin`,
                '--rot': `${((i * 83) % 720) - 360}deg`,
                '--delay': `${((i % 7) * 0.035).toFixed(3)}s`,
              })}
            >
              <svg viewBox="0 0 32 32" width="26" height="26" focusable="false">
                <ConfettiShape
                  kind={i}
                  fill={CONFETTI_COLORS[i % CONFETTI_COLORS.length]!}
                />
              </svg>
            </span>
          </span>
        )
      })}
    </div>
  )
}
