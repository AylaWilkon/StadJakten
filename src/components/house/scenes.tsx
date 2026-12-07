import { Cloud, Deco, Mp, Star } from './art'
import { INK, poly } from './geometry'
import { skyPeriod, SCENE_SKY, type SkyPeriod } from './sky'
import { useSvgId } from './util'

export type WallPattern = 'tufts' | 'bubbles' | 'yarn' | 'plain'

const SOFT = { stroke: INK, strokeOpacity: 0.22 }

function Tile({ pattern }: { pattern: WallPattern }) {
  if (pattern === 'tufts') {
    const tuft = (x: number, y: number) => (
      <path
        key={`${x}-${y}`}
        d={`M${x} ${y} q-2 -9 -9 -13 M${x} ${y} v-15 M${x} ${y} q2 -9 9 -13`}
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        {...SOFT}
      />
    )
    return (
      <>
        {tuft(20, 36)}
        {tuft(60, 76)}
        <circle cx="62" cy="22" r="2.5" fill={INK} fillOpacity={0.18} />
        <circle cx="22" cy="68" r="2.5" fill={INK} fillOpacity={0.18} />
      </>
    )
  }
  if (pattern === 'bubbles') {
    const bub = (cx: number, cy: number, r: number) => (
      <g key={`${cx}-${cy}`}>
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="#fffaf0"
          fillOpacity={0.35}
          strokeWidth={2.5}
          {...SOFT}
        />
        <path
          d={`M${cx - r * 0.55} ${cy - r * 0.1} a${r * 0.55} ${r * 0.55} 0 0 1 ${r * 0.4} -${r * 0.4}`}
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          {...SOFT}
        />
      </g>
    )
    return (
      <>
        {bub(20, 22, 10)}
        {bub(58, 54, 15)}
        {bub(14, 66, 5)}
        {bub(66, 14, 4)}
      </>
    )
  }
  if (pattern === 'yarn') {
    return (
      <>
        <path
          d="M4 28 c8 -22 28 -16 22 -1 c-5 12 -21 5 -13 -8 c6 -9 22 -6 33 6 s24 11 30 -3"
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          {...SOFT}
        />
        <path
          d="M10 72 c6 -14 20 -10 16 0 c-3 8 -14 3 -9 -5 c4 -6 14 -4 22 4"
          fill="none"
          strokeWidth={3}
          strokeLinecap="round"
          {...SOFT}
        />
        <circle cx="64" cy="62" r="7" fill="#fffaf0" fillOpacity={0.35} />
        <path
          d="M58 60 q6 -5 12 1 M58 65 q7 -5 12 0"
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          {...SOFT}
        />
      </>
    )
  }
  return null
}

/** Wallpaper drawn from an SVG pattern, so the tile never stretches. */
function Wallpaper({ pattern }: { pattern: WallPattern }) {
  const id = useSvgId()
  if (pattern === 'plain') return null
  return (
    <svg
      className="house-wallpaper"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id} width="80" height="80" patternUnits="userSpaceOnUse">
          <Tile pattern={pattern} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

function HallPaper() {
  const id = useSvgId()
  return (
    <svg
      className="house-wallpaper house-wallpaper-hall"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse">
          <rect width="30" height="64" fill="#fffaf0" fillOpacity={0.3} />
          <circle cx="15" cy="18" r="3.5" fill="#1f6f63" fillOpacity={0.3} />
          <path
            d="M47 40 l4 5 l-4 5 l-4 -5Z"
            fill="#f2b83b"
            fillOpacity={0.5}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

function CoatHooks() {
  return (
    <Deco viewBox="0 0 160 210" className="house-prop house-prop-hooks">
      <Mp
        d={poly([
          [8, 14],
          [152, 10],
          [153, 28],
          [9, 32],
        ])}
        fill="#d99a5b"
      />
      {[34, 80, 128].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 28 v8 q0 8 8 8`}
            fill="none"
            stroke={INK}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle cx={x} cy="24" r="3" fill="#f2b83b" stroke={INK} />
        </g>
      ))}
      {/* tiny raincoat */}
      <Mp
        d="M62 46 Q80 38 98 46 L108 96 Q110 170 104 188 L56 190 Q50 160 52 96Z"
        fill="#f2b83b"
      />
      <Mp d="M64 46 Q80 70 96 46 Q80 32 64 46Z" fill="#fffaf0" sw={2.5} />
      <path
        d="M80 62 V186"
        stroke={INK}
        strokeWidth={2.5}
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <circle cx="88" cy="104" r="3.5" fill={INK} />
      <circle cx="88" cy="132" r="3.5" fill={INK} />
      {/* a woolly hat on the end hook */}
      <Mp d="M118 52 Q128 34 142 52 Z" fill="#d9472f" sw={2.5} />
      <circle
        cx="130"
        cy="36"
        r="5"
        fill="#fffaf0"
        stroke={INK}
        strokeWidth={2.5}
      />
      <Mp d="M116 52 H144 V60 H116Z" fill="#fffaf0" sw={2.5} dx={2} dy={2} />
    </Deco>
  )
}

function Runner() {
  return (
    <Deco viewBox="0 0 600 70" className="house-prop house-prop-runner">
      <Mp
        d={poly([
          [52, 12],
          [548, 8],
          [590, 58],
          [10, 62],
        ])}
        fill="#d9472f"
        dx={5}
        dy={4}
      />
      <path
        d={poly([
          [70, 22],
          [532, 20],
          [560, 50],
          [40, 52],
        ])}
        fill="none"
        stroke="#f2b83b"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M${90 + i * 50} ${28 + (i % 2)} l10 8 l-10 8 l-10 -8Z`}
          fill="#fffaf0"
          stroke={INK}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
    </Deco>
  )
}

function PictureFrame() {
  return (
    <Deco viewBox="0 0 120 130" className="house-prop house-prop-frame">
      <path
        d="M60 4 L26 28 M60 4 L94 28"
        stroke={INK}
        strokeWidth={2.5}
        fill="none"
      />
      <Mp
        d={poly([
          [16, 28],
          [104, 24],
          [106, 116],
          [14, 120],
        ])}
        fill="#d99a5b"
      />
      <path
        d={poly([
          [26, 38],
          [94, 35],
          [95, 106],
          [25, 109],
        ])}
        fill="#fffaf0"
        stroke={INK}
        strokeWidth={2.5}
      />
      <circle
        cx="46"
        cy="58"
        r="9"
        fill="#f2b83b"
        stroke={INK}
        strokeWidth={2.5}
      />
      <path
        d="M26 106 L50 80 L66 94 L78 82 L95 104Z"
        fill="#1f6f63"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </Deco>
  )
}

function Plant() {
  return (
    <Deco viewBox="0 0 110 150" className="house-prop house-prop-plant">
      <Mp
        d="M30 60 Q44 20 55 62 Q68 14 82 58 Q60 84 30 60Z"
        fill="#1f6f63"
        sw={2.5}
        dx={2}
        dy={2}
      />
      <Mp
        d="M14 76 Q40 66 52 82 Q36 96 14 76Z"
        fill="#1f6f63"
        sw={2.5}
        dx={2}
        dy={2}
      />
      <Mp
        d="M98 78 Q74 64 60 84 Q80 98 98 78Z"
        fill="#1f6f63"
        sw={2.5}
        dx={2}
        dy={2}
      />
      <Mp
        d={poly([
          [24, 84],
          [86, 82],
          [78, 144],
          [32, 146],
        ])}
        fill="#d9472f"
      />
      <path d="M26 98 H84" stroke={INK} strokeWidth={3} strokeLinecap="round" />
    </Deco>
  )
}

function Slippers() {
  return (
    <Deco viewBox="0 0 120 50" className="house-prop house-prop-slippers">
      <Mp d="M6 40 q2 -26 26 -24 q16 2 18 24Z" fill="#f0a3a0" sw={2.5} />
      <Mp d="M62 40 q2 -26 26 -24 q16 2 18 24Z" fill="#f0a3a0" sw={2.5} />
    </Deco>
  )
}

function Boxes() {
  const tape = (x: number, y: number, w: number, h: number) => (
    <path
      d={`M${x + w / 2} ${y} v${h}`}
      stroke="#f2b83b"
      strokeWidth={9}
      fill="none"
      opacity={0.9}
    />
  )
  return (
    <Deco viewBox="0 0 200 170" className="house-prop house-prop-boxes">
      <Mp
        d={poly([
          [8, 84],
          [118, 82],
          [120, 166],
          [6, 168],
        ])}
        fill="#d99a5b"
      />
      {tape(8, 84, 110, 82)}
      <path
        d="M20 106 H40 M20 118 H34"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Mp
        d={poly([
          [110, 100],
          [196, 102],
          [194, 166],
          [112, 166],
        ])}
        fill="#e9b97e"
      />
      {tape(110, 100, 86, 66)}
      <Mp
        d={poly([
          [28, 22],
          [100, 24],
          [102, 82],
          [26, 82],
        ])}
        fill="#e9b97e"
        sw={2.5}
      />
      {tape(26, 22, 76, 60)}
      <path
        d="M34 62 q8 -8 16 0"
        stroke={INK}
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
    </Deco>
  )
}

function Lamp() {
  return (
    <Deco viewBox="0 0 120 260" className="house-prop house-prop-lamp">
      <circle cx="60" cy="52" r="52" fill="#f2b83b" fillOpacity={0.22} />
      <Mp
        d={poly([
          [28, 22],
          [92, 22],
          [106, 80],
          [14, 80],
        ])}
        fill="#f2b83b"
      />
      <path
        d="M60 82 V236"
        stroke={INK}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Mp d="M26 244 Q60 230 94 244 L98 252 H22Z" fill="#d99a5b" />
    </Deco>
  )
}

function Cobweb() {
  return (
    <Deco viewBox="0 0 110 110" className="house-prop house-prop-cobweb">
      <g
        fill="none"
        stroke={INK}
        strokeOpacity={0.45}
        strokeWidth={2}
        strokeLinecap="round"
      >
        <path d="M2 2 L104 20 M2 2 L90 74 M2 2 L22 104" />
        <path d="M30 6 Q34 22 22 32 M54 11 Q58 36 34 52 M78 16 Q80 50 46 70" />
      </g>
    </Deco>
  )
}

function Brace() {
  return (
    <Deco viewBox="0 0 130 130" className="house-prop house-prop-brace">
      <Mp
        d={poly([
          [0, 8],
          [26, 8],
          [128, 126],
          [102, 126],
        ])}
        fill="#b9763a"
      />
    </Deco>
  )
}

function SunMoon({ period }: { period: SkyPeriod }) {
  if (period === 'night') {
    return (
      <Deco viewBox="0 0 120 120" className="house-prop house-prop-sun">
        <Mp d="M70 12 A44 44 0 1 0 108 70 A34 34 0 1 1 70 12Z" fill="#fffaf0" />
        <Star x={24} y={30} r={7} fill="#fffaf0" />
        <Star x={30} y={86} r={5} fill="#fffaf0" />
      </Deco>
    )
  }
  return (
    <Deco viewBox="0 0 120 120" className="house-prop house-prop-sun">
      <g stroke={INK} strokeWidth={3.5} strokeLinecap="round">
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <path
              key={i}
              d={`M${60 + Math.cos(a) * 40} ${60 + Math.sin(a) * 40} L${60 + Math.cos(a) * 54} ${60 + Math.sin(a) * 54}`}
            />
          )
        })}
      </g>
      <Mp
        d="M60 22 A38 38 0 1 1 59.9 22Z"
        fill={period === 'evening' ? '#d9472f' : '#f2b83b'}
        dx={4}
        dy={4}
      />
    </Deco>
  )
}

function Clouds() {
  return (
    <>
      {(['a', 'b'] as const).map((k) => (
        <div
          key={k}
          className={`house-cloud house-cloud-${k}`}
          aria-hidden="true"
        >
          <Deco viewBox="0 0 110 60" className="house-prop-cloud">
            <Cloud />
          </Deco>
        </div>
      ))}
    </>
  )
}

function GrassEdge() {
  const id = useSvgId()
  return (
    <svg
      className="house-grass-edge"
      width="100%"
      height="28"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id} width="44" height="28" patternUnits="userSpaceOnUse">
          <path
            d="M10 28 q-1 -12 -8 -18 M10 28 q2 -16 2 -24 M10 28 q3 -12 10 -16 M32 28 q-1 -9 -6 -13 M32 28 q2 -11 7 -14"
            fill="none"
            stroke={INK}
            strokeOpacity={0.5}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill={`url(#${id})`} />
    </svg>
  )
}

function Fence() {
  const id = useSvgId()
  return (
    <svg
      className="house-fence"
      width="100%"
      height="78"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id} width="92" height="78" patternUnits="userSpaceOnUse">
          <g strokeLinejoin="round" stroke={INK} strokeWidth={3}>
            <path
              d={poly([
                [6, 78],
                [8, 22],
                [20, 8],
                [32, 22],
                [34, 78],
              ])}
              fill="#fffaf0"
            />
            <path
              d={poly([
                [50, 78],
                [47, 26],
                [60, 14],
                [72, 28],
                [74, 78],
              ])}
              fill="#fffaf0"
            />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="78" fill={`url(#${id})`} />
      <rect
        y="34"
        width="100%"
        height="9"
        fill="#d99a5b"
        stroke={INK}
        strokeWidth={3}
      />
      <rect
        y="58"
        width="100%"
        height="9"
        fill="#d99a5b"
        stroke={INK}
        strokeWidth={3}
      />
    </svg>
  )
}

function Tree() {
  return (
    <Deco viewBox="0 0 220 340" className="house-prop house-prop-tree">
      <Mp
        d={poly([
          [88, 336],
          [96, 170],
          [124, 168],
          [136, 336],
        ])}
        fill="#b9763a"
      />
      <path
        d="M104 220 L74 186 M112 250 L146 214"
        stroke={INK}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Mp
        d="M30 150 Q4 100 40 70 Q36 24 86 28 Q120 -2 156 30 Q208 36 190 88 Q226 130 180 158 Q130 190 76 170 Q48 172 30 150Z"
        fill="#1f6f63"
        dx={5}
        dy={5}
      />
      {[
        [82, 70],
        [148, 96],
        [104, 130],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="9"
          fill="#d9472f"
          stroke={INK}
          strokeWidth={2.5}
        />
      ))}
    </Deco>
  )
}

function Flowers() {
  const id = useSvgId()
  const cols = ['#d9472f', '#f2b83b', '#f0a3a0']
  return (
    <svg
      className="house-flowers"
      width="100%"
      height="70"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={id} width="150" height="70" patternUnits="userSpaceOnUse">
          {[18, 66, 112].map((x, i) => (
            <g key={x}>
              <path
                d={`M${x} 70 q${i - 1} -22 0 -36`}
                stroke={INK}
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={`M${x} 56 q-14 -4 -16 -14 q12 0 16 14Z`}
                fill="#1f6f63"
                stroke={INK}
                strokeWidth={2}
              />
              {[0, 1, 2, 3, 4].map((k) => {
                const a = (k / 5) * Math.PI * 2
                return (
                  <circle
                    key={k}
                    cx={x + Math.cos(a) * 9}
                    cy={30 + Math.sin(a) * 9}
                    r="7"
                    fill={cols[i]}
                    stroke={INK}
                    strokeWidth={2}
                  />
                )
              })}
              <circle
                cx={x}
                cy="30"
                r="5"
                fill="#fffaf0"
                stroke={INK}
                strokeWidth={2}
              />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="70" fill={`url(#${id})`} />
    </svg>
  )
}

function Bush({ side }: { side: 'left' | 'right' }) {
  return (
    <Deco
      viewBox="0 0 150 110"
      className={`house-prop house-prop-bush house-prop-bush-${side}`}
    >
      <Mp
        d="M4 108 Q-4 62 34 58 Q34 20 74 26 Q110 6 128 46 Q158 64 140 108Z"
        fill="#1f6f63"
        dx={4}
        dy={4}
      />
      <circle
        cx="50"
        cy="80"
        r="6"
        fill="#f0a3a0"
        stroke={INK}
        strokeWidth={2.5}
      />
      <circle
        cx="100"
        cy="66"
        r="6"
        fill="#f0a3a0"
        stroke={INK}
        strokeWidth={2.5}
      />
    </Deco>
  )
}

function DeskHoles() {
  return (
    <Deco viewBox="0 0 40 400" className="house-prop house-desk-holes">
      {[50, 200, 350].map((y) => (
        <circle
          key={y}
          cx="18"
          cy={y}
          r="11"
          fill="#bfe0d8"
          stroke={INK}
          strokeOpacity={0.4}
          strokeWidth={2.5}
        />
      ))}
    </Deco>
  )
}

const JAR_FILL = [
  { x: 20, w: 38, h: 38, glass: '#fffaf0', stuff: '#f2b83b', lid: '#d9472f' },
  { x: 66, w: 34, h: 30, glass: '#fffaf0', stuff: '#f0a3a0', lid: '#1f6f63' },
  { x: 108, w: 28, h: 44, glass: '#fffaf0', stuff: '#8cc4dd', lid: '#f2b83b' },
] as const

/** A wooden shelf with three jars and two mugs. */
function KitchenShelf() {
  return (
    <Deco viewBox="0 0 220 130" className="house-prop house-prop-shelf">
      {JAR_FILL.map((j) => (
        <g key={j.x}>
          <Mp
            d={`M${j.x} 54 L${j.x} ${54 - j.h} L${j.x + j.w} ${54 - j.h} L${j.x + j.w} 54Z`}
            fill={j.glass}
            sw={2.5}
            dx={2}
            dy={2}
          />
          <path
            d={`M${j.x + 4} 52 L${j.x + 4} ${54 - j.h * 0.55} L${j.x + j.w - 4} ${54 - j.h * 0.55} L${j.x + j.w - 4} 52Z`}
            fill={j.stuff}
            stroke={INK}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <Mp
            d={`M${j.x - 2} ${54 - j.h - 9} L${j.x + j.w + 2} ${54 - j.h - 9} L${j.x + j.w + 2} ${54 - j.h} L${j.x - 2} ${54 - j.h}Z`}
            fill={j.lid}
            sw={2.5}
            dx={2}
            dy={1}
          />
        </g>
      ))}
      {[
        { x: 146, fill: '#8cc4dd' },
        { x: 184, fill: '#f0a3a0' },
      ].map((m) => (
        <g key={m.x}>
          <path
            d={`M${m.x + 24} 34 Q${m.x + 36} 34 ${m.x + 34} 42 Q${m.x + 32} 50 ${m.x + 23} 47`}
            fill="none"
            stroke={INK}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Mp
            d={`M${m.x} 28 L${m.x + 25} 28 L${m.x + 23} 51 Q${m.x + 12} 56 ${m.x + 2} 51Z`}
            fill={m.fill}
            sw={2.5}
            dx={2}
            dy={2}
          />
        </g>
      ))}
      <Mp
        d="M34 64 L34 92 L58 64Z M186 64 L186 92 L162 64Z"
        fill="#b9763a"
        sw={2.5}
        dx={2}
        dy={1}
      />
      <Mp
        d={poly([
          [6, 54],
          [214, 51],
          [216, 66],
          [8, 70],
        ])}
        fill="#d99a5b"
        dx={2}
        dy={3}
      />
    </Deco>
  )
}

/** A rail on the wall with a saucepan and a checked tea towel hanging from it. */
function KitchenRail() {
  const band = '#d9472f'
  return (
    <Deco viewBox="0 0 200 200" className="house-prop house-prop-rail">
      <Mp
        d={poly([
          [6, 8],
          [194, 6],
          [194, 17],
          [6, 19],
        ])}
        fill="#d99a5b"
        sw={2.5}
        dx={2}
        dy={2}
      />
      <Mp
        d={poly([
          [116, 12],
          [178, 11],
          [180, 156],
          [114, 158],
        ])}
        fill="#fffaf0"
        sw={2.5}
        dx={3}
        dy={3}
      />
      {[124, 144, 164].map((x) => (
        <rect
          key={x}
          x={x}
          y="16"
          width="8"
          height="138"
          fill={band}
          fillOpacity={0.55}
        />
      ))}
      {[42, 82, 122].map((y) => (
        <rect
          key={y}
          x="119"
          y={y}
          width="58"
          height="8"
          fill={band}
          fillOpacity={0.55}
        />
      ))}
      <path
        d={poly([
          [116, 12],
          [178, 11],
          [180, 156],
          [114, 158],
        ])}
        fill="none"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Mp
        d="M38 19 L50 19 L50 78 L38 78Z"
        fill="#d99a5b"
        sw={2.5}
        dx={2}
        dy={1}
      />
      <circle
        cx="44"
        cy="30"
        r="3.5"
        fill="#fffaf0"
        stroke={INK}
        strokeWidth={2}
      />
      <Mp
        d="M14 78 L74 78 L72 134 Q72 146 60 146 L28 146 Q16 146 16 134Z"
        fill="#8cc4dd"
        dx={3}
        dy={3}
      />
      <path
        d="M16 96 H72"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </Deco>
  )
}

/** A bowl of fruit that stands on the table. */
function FruitBowl() {
  return (
    <Deco viewBox="0 0 160 110" className="house-prop house-prop-bowl">
      {[
        { cx: 48, cy: 42, r: 17, fill: '#d9472f' },
        { cx: 82, cy: 34, r: 17, fill: '#f2b83b' },
        { cx: 114, cy: 44, r: 15, fill: '#1f6f63' },
      ].map((f) => (
        <g key={f.cx}>
          <circle cx={f.cx + 2} cy={f.cy + 2} r={f.r} fill={f.fill} />
          <circle
            cx={f.cx}
            cy={f.cy}
            r={f.r}
            fill="none"
            stroke={INK}
            strokeWidth={3}
          />
          <path
            d={`M${f.cx} ${f.cy - f.r} q1 -7 6 -9`}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </g>
      ))}
      <Mp
        d="M10 56 Q80 70 150 56 Q146 100 80 104 Q14 100 10 56Z"
        fill="#d99a5b"
        dx={3}
        dy={3}
      />
      <path
        d="M24 74 Q80 86 136 74"
        fill="none"
        stroke={INK}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeOpacity={0.5}
      />
    </Deco>
  )
}

export type SceneKind =
  'hall' | 'room' | 'yard' | 'attic' | 'front' | 'desk' | 'kitchen'

export function SceneLayers({
  kind,
  pattern,
  hour,
}: {
  kind: SceneKind
  pattern: WallPattern
  hour: number
}) {
  const period = skyPeriod(hour)
  switch (kind) {
    case 'hall':
      return (
        <>
          <div className="house-wall" />
          <HallPaper />
          <div className="house-wainscot" />
          <div className="house-skirting" />
          <div className="house-floor house-floor-hall" />
          <CoatHooks />
          <Runner />
        </>
      )
    case 'room':
      return (
        <>
          <div className="house-wall" />
          <Wallpaper pattern={pattern} />
          <div className="house-skirting" />
          <div className="house-floor" />
          <PictureFrame />
          <Plant />
          <Slippers />
        </>
      )
    case 'yard':
    case 'front':
      return (
        <>
          <div
            className="house-sky"
            style={{ background: SCENE_SKY[period] }}
          />
          <SunMoon period={period} />
          <Clouds />
          <div className="house-grass" />
          <GrassEdge />
          {kind === 'yard' ? (
            <>
              <Fence />
              <Tree />
            </>
          ) : (
            <>
              <Bush side="left" />
              <Bush side="right" />
              <Flowers />
            </>
          )}
        </>
      )
    case 'attic':
      return (
        <>
          <div className="house-wall house-wall-attic" />
          <div className="house-beam" />
          <div className="house-skirting house-skirting-attic" />
          <div className="house-floor house-floor-attic" />
          <Brace />
          <Cobweb />
          <Boxes />
          <Lamp />
        </>
      )
    case 'kitchen':
      return (
        <>
          <div className="house-wall house-wall-kitchen" />
          <KitchenShelf />
          <KitchenRail />
          <div className="house-table" />
          <FruitBowl />
        </>
      )
    case 'desk':
      return (
        <>
          <div className="house-desk-rules" />
          <div className="house-desk-margin" />
          <DeskHoles />
        </>
      )
  }
}
