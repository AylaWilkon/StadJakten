import {
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { PICTURE_IDS, type PictureId } from '../../lib/puzzles/pictures'
import { ChoreIcon, Icon, type IconName } from '../icons'
import { INK } from '../icons/palette'
import {
  RING_FIXED,
  RING_GAP,
  OP_WIDTH,
  ROW_GAP,
  groupsNeedStack,
  patternPerRow,
} from './layout'
import './puzzle.css'

/* Picture ids are the only thing the puzzle logic knows; this is where each
   one gets its illustration. A Record, so a missing id is a compile error. */

type Art = { chore: string } | { icon: IconName }

const ART: Record<PictureId, Art> = {
  backpack: { chore: '\u{1F392}' },
  bed: { chore: '\u{1F6CF}' },
  books: { chore: '\u{1F4DA}' },
  boot: { chore: '\u{1F97E}' },
  bucket: { chore: '\u{1FAA3}' },
  crown: { icon: 'crown' },
  cutlery: { chore: '\u{1F374}' },
  dogBowl: { chore: '\u{1F436}' },
  heart: { icon: 'heart' },
  key: { icon: 'key' },
  laundryBasket: { chore: '\u{1F9FA}' },
  mittens: { chore: '\u{1F9E4}' },
  moon: { icon: 'moon' },
  plant: { chore: '\u{1FAB4}' },
  plate: { chore: '\u{1F37D}' },
  seedling: { chore: '\u{1F331}' },
  shoes: { chore: '\u{1F45F}' },
  soap: { chore: '\u{1F9F4}' },
  socks: { chore: '\u{1F9E6}' },
  sponge: { chore: '\u{1F9FD}' },
  strawberry: { icon: 'treat' },
  teddy: { chore: '\u{1F9F8}' },
  toothbrush: { chore: '\u{1FAA5}' },
  vacuum: { chore: '\u{1F9F9}' },
  window: { chore: '\u{1FA9F}' },
}

/** Every picture a puzzle can show, in one place for galleries and tests. */
export const ALL_PICTURES: readonly PictureId[] = PICTURE_IDS

/** A puzzle picture as our own illustration. Always decorative. */
export function PuzzlePicture({
  id,
  size = 48,
  className,
}: {
  id: PictureId
  size?: number
  className?: string
}) {
  const art = ART[id]
  return 'chore' in art ? (
    <ChoreIcon icon={art.chore} size={size} className={className} />
  ) : (
    <Icon name={art.icon} size={size} className={className} />
  )
}

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

/** Typed helper for passing CSS custom properties through `style`. */
function vars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties
}

function whole(n: number, max = Infinity): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.floor(n))) : 0
}

/** The frame every visual shares: one labelled image, children hidden. */
function Visual({
  label,
  className,
  style,
  children,
}: {
  label: string
  className: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div role="img" aria-label={label} className={cx('puz', className)}>
      <div className="puz-inner" aria-hidden="true" style={style}>
        {children}
      </div>
    </div>
  )
}

/** Picture size bucket: big pictures for small amounts, smaller for ten. */
function bucket(n: number): 'big' | 'mid' | 'small' {
  return n <= 3 ? 'big' : n <= 5 ? 'mid' : 'small'
}

function Cross() {
  return (
    <svg
      className="puz-cross"
      viewBox="0 0 64 64"
      focusable="false"
      aria-hidden="true"
    >
      <path
        d="M8 10 L56 54 M56 10 L8 54"
        stroke="#fffaf0"
        strokeWidth={13}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M8 10 L56 54 M56 10 L8 54"
        stroke={INK}
        strokeWidth={7}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

function Item({
  picture,
  kind = 'plain',
}: {
  picture: PictureId
  kind?: 'plain' | 'removed'
}) {
  return (
    <span className="puz-item" data-puz-item={kind}>
      <PuzzlePicture id={picture} size={64} />
      {kind === 'removed' ? <Cross /> : null}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* PictureGroups                                                       */
/* ------------------------------------------------------------------ */

/** Width of an element, kept up to date. 0 when it cannot be measured. */
function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width))
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

export function PictureGroups({
  groups,
  picture,
  labels,
  op,
  label,
}: {
  groups: readonly number[]
  picture: PictureId
  labels?: readonly string[]
  op?: '+'
  label: string
}) {
  const counts = groups.map((g) => whole(g))
  const size = bucket(Math.max(1, ...counts))
  const rowRef = useRef<HTMLDivElement>(null)
  const width = useWidth(rowRef)
  const piles = Boolean(labels) && counts.length > 1
  const stack = !piles && groupsNeedStack(counts, Boolean(op), width)
  const cols = counts.map((n) => Math.min(5, Math.max(1, n)))
  const totalCols = cols.reduce((a, b) => a + b, 0)
  const ops = op ? counts.length - 1 : 0
  // Everything in a row that is not a picture: ring edges, plus signs, gaps.
  const fixed =
    cols.reduce((a, c) => a + RING_FIXED + (c - 1) * RING_GAP, 0) +
    ops * OP_WIDTH +
    (counts.length - 1) * ROW_GAP
  return (
    <Visual label={label} className="puz-groups">
      <div
        ref={rowRef}
        className="puz-groups-row"
        data-size={size}
        data-kind={piles ? 'piles' : counts.length > 1 ? 'sum' : 'one'}
        data-stack={stack ? '' : undefined}
        style={vars({ '--cols-total': totalCols, '--fixed': `${fixed}px` })}
      >
        {counts.map((n, g) => (
          <Fragment key={g}>
            {op && g > 0 ? (
              <span className="puz-op" data-puz-op={op}>
                <Icon name="plus" size={36} />
              </span>
            ) : null}
            <div className="puz-cell">
              <div className="puz-group-wrap">
                <div
                  className="puz-ring"
                  data-puz-group={g}
                  style={vars({
                    '--cols': cols[g]!,
                    '--n': Math.min(10, Math.max(1, n)),
                  })}
                >
                  {Array.from({ length: n }, (_, i) => (
                    <Item key={i} picture={picture} />
                  ))}
                </div>
                {labels?.[g] ? (
                  <span className="puz-group-label">{labels[g]}</span>
                ) : null}
              </div>
            </div>
          </Fragment>
        ))}
      </div>
    </Visual>
  )
}

/* ------------------------------------------------------------------ */
/* TakeAway                                                            */
/* ------------------------------------------------------------------ */

export function TakeAway({
  total,
  removed,
  picture,
  label,
}: {
  total: number
  removed: number
  picture: PictureId
  label: string
}) {
  const n = whole(total)
  const gone = whole(removed, n)
  const size = bucket(n)
  return (
    <Visual label={label} className="puz-groups">
      <div className="puz-groups-row" data-size={size} data-kind="one">
        <div className="puz-cell">
          <div className="puz-group-wrap">
            <div
              className="puz-ring"
              data-puz-group={0}
              style={vars({
                '--cols': Math.min(5, Math.max(1, n)),
                '--n': Math.min(10, Math.max(1, n)),
              })}
            >
              {Array.from({ length: n }, (_, i) => (
                <Item
                  key={i}
                  picture={picture}
                  kind={i >= n - gone ? 'removed' : 'plain'}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </Visual>
  )
}

/* ------------------------------------------------------------------ */
/* TenFrame                                                            */
/* ------------------------------------------------------------------ */

function Counter({ kind }: { kind: 'filled' | 'added' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className="puz-counter"
      data-puz-item={kind}
      focusable="false"
      aria-hidden="true"
    >
      {kind === 'filled' ? (
        <>
          <circle cx="22" cy="22" r="15" fill="#f2b83b" />
          <circle
            cx="20"
            cy="20"
            r="15"
            fill="none"
            stroke={INK}
            strokeWidth={3}
          />
        </>
      ) : (
        <>
          <path
            d="M9 8 L34 7 L35 33 L10 34Z"
            fill="#8cc4dd"
            transform="translate(3 3)"
          />
          <path
            d="M9 8 L34 7 L35 33 L10 34Z"
            fill="none"
            stroke={INK}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path
            d="M22 14 L22 28 M15 21 L29 21"
            stroke={INK}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}

export function TenFrame({
  filled,
  added = 0,
  label,
}: {
  filled: number
  added?: number
  label: string
}) {
  const f = whole(filled, 20)
  const a = whole(added, 20 - f)
  const total = f + a
  const frames = total > 10 ? 2 : 1
  return (
    <Visual label={label} className="puz-tenframe">
      <div className="puz-frames">
        {Array.from({ length: frames }, (_, fr) => (
          <div className="puz-frame" key={fr} data-puz-frame={fr}>
            {Array.from({ length: 10 }, (_, c) => {
              const idx = fr * 10 + c
              const kind = idx < f ? 'filled' : idx < total ? 'added' : 'empty'
              return (
                <span
                  className="puz-cell-box"
                  key={c}
                  data-puz-empty={kind === 'empty' ? '' : undefined}
                >
                  {kind === 'empty' ? null : <Counter kind={kind} />}
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </Visual>
  )
}

/* ------------------------------------------------------------------ */
/* NumberLine                                                          */
/* ------------------------------------------------------------------ */

const NL_W = 360
const NL_X0 = 24
const NL_X1 = 336
const NL_LINE_Y = 76

export function NumberLine({
  from,
  to,
  marks,
  jumps = [],
  label,
}: {
  from: number
  to: number
  marks: readonly number[]
  jumps?: readonly { from: number; to: number }[]
  label: string
}) {
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  const span = Math.max(1, hi - lo)
  const x = (n: number) =>
    NL_X0 + ((Math.min(hi, Math.max(lo, n)) - lo) / span) * (NL_X1 - NL_X0)
  const shown = [...new Set(marks)]
    .filter((m) => m >= lo && m <= hi)
    .sort((p, q) => p - q)
  let tight = false
  for (let i = 1; i < shown.length; i++) {
    if (x(shown[i]!) - x(shown[i - 1]!) < 26) tight = true
  }
  const tickStep = span <= 30 ? 1 : span <= 60 ? 5 : 10
  const ticks: number[] = []
  for (let n = Math.ceil(lo / tickStep) * tickStep; n <= hi; n += tickStep)
    ticks.push(n)
  const height = tight ? 152 : 128
  return (
    <div role="img" aria-label={label} className="puz puz-numberline">
      <svg
        className="puz-inner"
        viewBox={`0 0 ${NL_W} ${height}`}
        aria-hidden="true"
        focusable="false"
      >
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* the two posts and the rope */}
          <path
            d="M8 36 L16 35 L17 98 L9 99Z"
            fill="#d99a5b"
            stroke={INK}
            strokeWidth={2.5}
          />
          <path
            d="M344 35 L352 36 L351 99 L343 98Z"
            fill="#d99a5b"
            stroke={INK}
            strokeWidth={2.5}
          />
          <path
            d={`M16 ${NL_LINE_Y} L344 ${NL_LINE_Y - 1}`}
            fill="none"
            stroke={INK}
            strokeWidth={3.5}
          />
          {ticks.map((n) => (
            <path
              key={n}
              d={`M${x(n)} ${NL_LINE_Y + 2} L${x(n)} ${NL_LINE_Y + 8}`}
              stroke={INK}
              strokeOpacity={0.55}
              strokeWidth={2}
            />
          ))}
          {/* jumps as arcs above the rope */}
          {jumps.map((j, i) => {
            const a = x(j.from)
            const b = x(j.to)
            const h = Math.min(40, 12 + Math.abs(b - a) * 0.3)
            return (
              <g key={i} data-puz-jump={i}>
                <path
                  d={`M${a} ${NL_LINE_Y - 8} Q${(a + b) / 2} ${NL_LINE_Y - 8 - 2 * h} ${b} ${NL_LINE_Y - 17}`}
                  fill="none"
                  stroke="#d9472f"
                  strokeWidth={4}
                />
                <path
                  d={`M${b} ${NL_LINE_Y - 6} L${b - 7} ${NL_LINE_Y - 19} L${b + 7} ${NL_LINE_Y - 19}Z`}
                  fill="#d9472f"
                  stroke={INK}
                  strokeWidth={2}
                />
                <circle
                  cx={a}
                  cy={NL_LINE_Y - 8}
                  r={3.2}
                  fill={INK}
                  stroke="none"
                />
              </g>
            )
          })}
          {/* pegs with number cards, only for the marks */}
          {shown.map((m, i) => {
            const px = x(m)
            const row = tight && i % 2 === 1 ? 1 : 0
            const w = String(m).length * 10 + 12
            const top = 100 + row * 24
            return (
              <g key={m} data-puz-mark={m}>
                <path
                  d={`M${px - 3.5} ${NL_LINE_Y - 7} L${px + 3.5} ${NL_LINE_Y - 7} L${px + 3} ${NL_LINE_Y + 14} L${px - 3} ${NL_LINE_Y + 14}Z`}
                  fill="#d99a5b"
                  stroke={INK}
                  strokeWidth={2}
                />
                <path
                  d={`M${px} ${NL_LINE_Y + 14} L${px} ${top}`}
                  stroke={INK}
                  strokeWidth={1.8}
                />
                <path
                  d={`M${px - w / 2} ${top} L${px + w / 2} ${top - 1} L${px + w / 2 + 0.5} ${top + 22} L${px - w / 2} ${top + 22}Z`}
                  fill="#fffaf0"
                  stroke={INK}
                  strokeWidth={2.2}
                />
                <text
                  x={px}
                  y={top + 17}
                  textAnchor="middle"
                  fontFamily="Andika, 'Trebuchet MS', system-ui, sans-serif"
                  fontSize={16}
                  fontWeight={700}
                  fill={INK}
                >
                  {m}
                </text>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* PicturePattern                                                      */
/* ------------------------------------------------------------------ */

export function PicturePattern({
  items,
  label,
}: {
  items: readonly PictureId[]
  label: string
}) {
  const rowRef = useRef<HTMLDivElement>(null)
  const width = useWidth(rowRef)
  const tiles = items.length + 1
  const per = patternPerRow(tiles, width)
  return (
    <Visual label={label} className="puz-pattern">
      <div
        ref={rowRef}
        className="puz-pattern-row"
        data-rows={Math.ceil(tiles / per)}
        style={vars({ '--per': per })}
      >
        {items.map((id, i) => (
          <span className="puz-tile" key={i} data-puz-item="plain">
            <PuzzlePicture id={id} size={64} />
          </span>
        ))}
        <span className="puz-tile puz-slot" data-puz-slot="" />
      </div>
    </Visual>
  )
}

/* ------------------------------------------------------------------ */
/* PictureRows                                                         */
/* ------------------------------------------------------------------ */

export function PictureRows({
  rows,
  perRow,
  picture,
  label,
}: {
  rows: number
  perRow: number
  picture: PictureId
  label: string
}) {
  const r = whole(rows, 10)
  const p = whole(perRow, 10)
  return (
    <Visual
      label={label}
      className="puz-rows"
      style={vars({ '--per': Math.max(1, p) })}
    >
      <div className="puz-tray" data-wide={p > 5 ? '' : undefined}>
        {Array.from({ length: r }, (_, row) => (
          <div className="puz-row" key={row} data-puz-row={row}>
            {Array.from({ length: p }, (_, i) => (
              <Item key={i} picture={picture} />
            ))}
          </div>
        ))}
      </div>
    </Visual>
  )
}

/* ------------------------------------------------------------------ */
/* AnswerCard                                                          */
/* ------------------------------------------------------------------ */

function CheckStamp() {
  return (
    <svg
      className="puz-stamp"
      viewBox="0 0 60 60"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="30"
        cy="30"
        r="26"
        fill="#fffaf0"
        stroke={INK}
        strokeWidth={4}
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

export function AnswerCard({
  text,
  picture,
  state,
  disabled = false,
  onClick,
  listen,
}: {
  text: string
  picture?: PictureId
  state: 'idle' | 'wrong' | 'right'
  disabled?: boolean
  onClick: () => void
  listen?: ReactNode
}) {
  return (
    <div className="puz-answer" data-state={state}>
      <button
        type="button"
        className="puz-answer-main"
        disabled={disabled || state === 'wrong'}
        onClick={onClick}
      >
        {picture ? (
          <PuzzlePicture
            id={picture}
            size={88}
            className="puz-answer-picture"
          />
        ) : null}
        <span className="puz-answer-text">{text}</span>
        {state === 'wrong' ? (
          <span className="puz-sr">Prova ett annat svar</span>
        ) : null}
        {state === 'right' ? (
          <>
            <span className="puz-sr">Rätt svar</span>
            <CheckStamp />
          </>
        ) : null}
      </button>
      {listen ? <div className="puz-answer-listen">{listen}</div> : null}
    </div>
  )
}
