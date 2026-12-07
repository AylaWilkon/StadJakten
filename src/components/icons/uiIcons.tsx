import type { ReactNode } from 'react'
import { C, INK, circ, oval } from './palette'
import { Dot, L, P, Tube } from './parts'
import type { IconName } from './types'

const FLAG_COLORS = [C.tomato, C.mustard, C.sky, C.pine, C.rose]
const FLAG_X = [10, 22, 32, 42, 54]
const FLAG_Y = [17.5, 21, 22, 21, 17.5]

export const UI_ICONS: Record<IconName, () => ReactNode> = {
  home: () => (
    <>
      <P d="M40 20 L40 10 L47 10 L47 25Z" fill={C.wood} />
      <P d="M14 33 L32 18 L51 33 L50 55 L15 54Z" fill={C.paper} />
      <P d="M7 34 L32 9 L58 32 L53 36 L32 18 L12 38Z" fill={C.tomato} />
      <P d="M27 55 L27 43 Q32 38 37 43 L37 55" fill={C.wood} w={2} />
      <P d="M42 39 L48 38 L48 45 L42 45Z" fill={C.sky} w={2} />
      <Dot x={35} y={48} r={1.2} />
    </>
  ),
  listen: () => (
    <>
      <g strokeLinecap="round">
        <g transform="rotate(-16 22 40)">
          <L d="M7 39 Q1 41 3 47 Q4 51 8 52" w={2.5} />
          <P d="M10 25 L32 25 Q37 39 32 53 L10 53 Q5 39 10 25Z" fill={C.sky} />
          <L d="M16 27 L16 51 M23 26 L23 52" w={2} />
          <P d={oval(32, 39, 5, 14)} fill={C.paper} w={2.5} />
          <L d="M42 31 Q47 39 42 47" w={4} />
          <L d="M48 24 Q56 39 48 54" w={4} />
          <L d="M54 17 Q65 39 54 61" w={4} />
        </g>
      </g>
    </>
  ),
  key: () => (
    <>
      <L d="M18 16 Q2 14 6 4 Q16 0 22 12" w={2} />
      <P
        d="M27 27 L55 55 L50 59 L46 55 L42 59 L35 52 L22 39Z"
        fill={C.mustard}
      />
      <P
        d={`${circ(20, 22, 12)} ${circ(20, 22, 4.5)}`}
        fill={C.mustard}
        evenOdd
      />
    </>
  ),
  treat: () => (
    <>
      <P
        d="M32 58 C14 48 7 35 11 27 C15 20 26 22 32 25 C38 22 49 20 53 27 C57 35 50 48 32 58Z"
        fill={C.tomato}
      />
      <P
        d="M32 26 L22 18 L28 20 L30 10 L34 18 L40 12 L40 21 L47 19Z"
        fill={C.pine}
        w={2}
      />
      <L d="M32 24 Q33 14 38 8" w={3} />
      <L
        d="M21 33 l0 4 M30 36 l0 4 M39 33 l0 4 M26 45 l0 4 M36 45 l0 4 M44 40 l0 3 M16 40 l0 3"
        color={C.mustard}
        w={2.5}
      />
    </>
  ),
  line: () => (
    <>
      <P d="M3 10 L9 10 L8 58 L3 58Z" fill={C.wood} />
      <P d="M55 10 L61 11 L60 58 L55 58Z" fill={C.wood} />
      <L d="M8 15 Q32 31 56 16" w={2} />
      <P
        d="M23 28 L28 26 Q32 31 36 26 L41 28 L48 36 L42 40 L39 36 L39 54 L25 54 L25 36 L22 40 L16 36Z"
        fill={C.sky}
      />
      <P d="M23 21 L28 21 L28 30 L23 30Z" fill={C.mustard} w={2} />
    </>
  ),
  check: () => (
    <>
      <P
        d="M32 6 C48 5 59 16 58 33 C57 50 46 59 31 58 C15 57 6 46 7 30 C8 15 18 7 32 6Z"
        fill={C.mustard}
      />
      <P d="M17 33 L22 28 L28 34 L43 18 L48 23 L28 45Z" fill={INK} w={2} />
    </>
  ),
  heart: () => (
    <>
      <P
        d="M32 57 C10 43 5 28 13 20 C20 14 29 18 32 25 C35 18 44 14 51 20 C59 28 54 43 32 57Z"
        fill={C.tomato}
      />
      <P d="M25 29 L37 28 L38 40 L26 41Z" fill={C.paper} w={2} />
      <path
        d="M28 31.5 L35 31 L35.5 37.5 L28.5 38Z"
        fill="none"
        stroke={INK}
        strokeWidth={1.2}
        strokeDasharray="2 1.6"
      />
    </>
  ),
  crown: () => (
    <>
      <P d="M8 51 L7 22 L20 35 L32 14 L44 35 L57 22 L56 51Z" fill={C.mustard} />
      <L d="M8 42 L56 42" w={2} />
      <L d="M32 16 L33 42 M20 36 L22 42 M44 36 L42 42" w={2} />
      <P d={circ(7, 20, 3)} fill={C.tomato} w={2} />
      <P d={circ(32, 12, 3)} fill={C.tomato} w={2} />
      <P d={circ(57, 20, 3)} fill={C.tomato} w={2} />
    </>
  ),
  plus: () => (
    <P
      d="M26 7 L38 8 L37 26 L57 25 L56 38 L38 38 L38 58 L26 57 L26 39 L7 40 L8 26 L26 26Z"
      fill={C.mustard}
    />
  ),
  pencil: () => (
    <>
      <P d="M9 56 L13 42 L44 11 L54 21 L23 52Z" fill={C.mustard} />
      <P d="M44 11 L50 5 L59 14 L54 21Z" fill={C.rose} />
      <P d="M9 56 L13 42 L23 52Z" fill={C.wood} w={2} />
      <path d="M9 56 L11 49 L16 54Z" fill={INK} />
      <L d="M38 17 L48 27 M27 28 L37 38" w={2} />
    </>
  ),
  trash: () => (
    <>
      <L d="M24 15 Q32 4 40 15" w={3} />
      <P d="M14 22 L50 22 L47 57 L18 57Z" fill={C.sky} />
      <P d="M9 15 L55 14 L55 22 L9 23Z" fill={C.pine} />
      <L d="M25 29 L26 50 M33 29 L33 50 M41 29 L40 50" w={2} />
    </>
  ),
  back: () => (
    <P d="M5 32 L26 11 L26 24 L57 25 L58 40 L26 40 L26 53Z" fill={C.mustard} />
  ),
  child: () => (
    <>
      <P d="M9 59 Q9 41 32 41 Q55 41 55 59Z" fill={C.pine} />
      <P d={circ(32, 25, 14)} fill={C.paper} />
      <P
        d="M18 23 Q18 8 33 9 Q47 10 46 23 Q38 16 30 17 Q23 18 18 23Z"
        fill={C.mustard}
      />
      <Dot x={26} y={28} />
      <Dot x={38} y={28} />
      <L d="M28 34 Q32 38 36 34" />
      <P d={circ(22, 33, 2.5)} fill={C.rose} w={0} />
      <P d={circ(43, 33, 2.5)} fill={C.rose} w={0} />
    </>
  ),
  chores: () => (
    <>
      <P d="M12 8 L50 7 L52 58 L11 57Z" fill={C.paper} />
      <P d="M25 3 L39 3 L39 12 L25 12Z" fill={C.mustard} w={2} />
      <L d="M17 20 L22 20 L22 25 L17 25Z M28 22 L45 22" w={2} />
      <L d="M17 32 L22 32 L22 37 L17 37Z M28 34 L45 34" w={2} />
      <L d="M17 44 L22 44 L22 49 L17 49Z M28 47 L40 47" w={2} />
      <L
        d="M17 22 L19 25 L24 18 M17 34 L19 37 L24 30"
        color={C.tomato}
        w={2.5}
      />
    </>
  ),
  settings: () => (
    <>
      <L d="M22 28 L22 18 Q22 13 27 13 L37 13 Q42 13 42 18 L42 28" w={3} />
      <P d="M5 28 L59 27 L58 56 L6 57Z" fill={C.tomato} />
      <L d="M5 39 L59 38" />
      <P d="M27 34 L37 34 L37 44 L27 44Z" fill={C.mustard} w={2} />
      <Dot x={32} y={39} r={1.3} />
    </>
  ),
  warning: () => (
    <>
      <P d="M32 6 L59 54 L5 53Z" fill={C.mustard} />
      <P d="M29 21 L35 21 L34 38 L30 38Z" fill={INK} w={2} />
      <P d={circ(32, 45, 3)} fill={INK} w={2} />
    </>
  ),
  attic: () => (
    <>
      <P d="M43 24 L43 8 L52 8 L52 32Z" fill={C.wood} w={2.5} />
      <P d="M13 40 L32 18 L51 40 L51 58 L13 58Z" fill={C.paper} />
      <P d="M3 41 L32 11 L61 41 L56 45 L32 21 L8 45Z" fill={C.tomato} />
      <P d={circ(32, 42, 7)} fill={C.sky} w={2.5} />
      <L d="M32 35 L32 49 M25 42 L39 42" w={2} />
    </>
  ),
  chest: () => (
    <>
      <P d="M6 30 L58 29 L57 57 L7 58Z" fill={C.wood} />
      <P d="M6 30 Q7 9 32 9 Q57 9 58 29Z" fill={C.rose} />
      <L d="M19 12 L20 57 M45 11 L44 57" color={C.pine} w={4} />
      <P d="M28 34 L36 34 L36 44 L28 44Z" fill={C.mustard} w={2} />
      <P d="M10 17 L17 16 L17 23 L10 24Z" fill={C.paper} w={2} />
    </>
  ),
  chestOpen: () => (
    <>
      <P d="M9 27 L15 3 L49 3 L55 27Z" fill={C.rose} />
      <P d="M17 23 L20 8 L44 8 L47 23Z" fill={C.sky} w={2} />
      <P d="M8 36 L56 36 L52 25 L12 25Z" fill={C.paper} w={2.5} />
      <g transform="translate(21 28)">
        <P
          d="M-5 -3 Q0 -6 5 -3 Q4 5 0 9 Q-4 5 -5 -3Z"
          fill={C.tomato}
          w={1.8}
        />
        <P d="M-3 -4 L0 -9 L3 -4Z" fill={C.pine} w={1.5} />
      </g>
      <g transform="translate(32 25)">
        <P
          d="M-5 -3 Q0 -6 5 -3 Q4 5 0 9 Q-4 5 -5 -3Z"
          fill={C.tomato}
          w={1.8}
        />
        <P d="M-3 -4 L0 -9 L3 -4Z" fill={C.pine} w={1.5} />
      </g>
      <g transform="translate(43 28)">
        <P
          d="M-5 -3 Q0 -6 5 -3 Q4 5 0 9 Q-4 5 -5 -3Z"
          fill={C.tomato}
          w={1.8}
        />
        <P d="M-3 -4 L0 -9 L3 -4Z" fill={C.pine} w={1.5} />
      </g>
      <P d="M6 36 L58 35 L57 58 L7 59Z" fill={C.wood} />
      <L d="M19 36 L20 58 M45 35 L44 58" color={C.pine} w={4} />
      <P d="M28 40 L36 40 L36 50 L28 50Z" fill={C.mustard} w={2} />
    </>
  ),
  reward: () => (
    <>
      <P d="M9 27 L55 26 L56 57 L8 58Z" fill={C.wood} />
      <L d="M32 26 L32 58 M8 42 L56 42" color={C.tomato} w={4} />
      <L d="M32 26 L32 58 M8 42 L56 42" w={1} />
      <P
        d="M32 26 Q18 6 12 16 Q12 25 32 26 Q50 6 53 15 Q52 25 32 26Z"
        fill={C.mustard}
      />
      <P d="M40 44 L52 44 L52 53 L40 53Z" fill={C.paper} w={2} />
    </>
  ),
  bubble: () => (
    <>
      <P d={circ(29, 33, 22)} fill={C.wall} />
      <L d="M16 26 Q19 18 27 15" color={C.white} w={3} />
      <P d={circ(53, 13, 6)} fill={C.sky} w={2} />
      <P d={circ(55, 50, 4)} fill={C.rose} w={2} />
    </>
  ),
  moon: () => (
    <>
      <P
        d="M42 6 C22 7 9 22 11 39 C13 53 28 60 44 56 C31 50 27 37 31 26 C33 17 37 11 42 6Z"
        fill={C.mustard}
      />
      <L d="M21 36 Q24 39 27 36" w={2} />
      <P d={circ(23, 49, 2.5)} fill={C.wood} w={1.5} />
    </>
  ),
  party: () => (
    <>
      <L d="M3 14 Q32 30 61 14" w={3} />
      {FLAG_X.map((x, i) => (
        <P
          key={x}
          d={`M${x - 6} ${FLAG_Y[i] - 1} L${x + 6} ${FLAG_Y[i] + 1} L${x + 1} ${FLAG_Y[i] + 20}Z`}
          fill={FLAG_COLORS[i]}
        />
      ))}
      <P d="M28 46 L36 46 L35 58 L29 58Z" fill={C.paper} w={2} />
    </>
  ),
  door: () => (
    <>
      <P d="M10 5 L52 5 L52 58 L10 58Z" fill={C.mustard} />
      <P d="M10 6 L34 11 L34 54 L10 58Z" fill={C.tomato} />
      <L d="M16 18 L28 20 L28 32 L16 32Z" w={2} />
      <P d={circ(30, 36, 2.8)} fill={C.mustard} w={2} />
    </>
  ),
  close: () => (
    <P
      d="M9 17 L17 9 L32 25 L47 9 L55 17 L39 32 L55 47 L47 55 L32 39 L17 55 L9 47 L25 32Z"
      fill={C.tomato}
    />
  ),
  archive: () => (
    <>
      <P d="M9 26 L55 26 L53 58 L11 58Z" fill={C.wood} />
      <P d="M4 13 L60 13 L60 27 L4 27Z" fill={C.wood} />
      <P d="M25 34 L39 34 L39 40 L25 40Z" fill={INK} w={2} />
      <P d="M40 44 L51 44 L51 53 L40 53Z" fill={C.paper} w={2} />
    </>
  ),
  envelope: () => (
    <>
      <P d="M6 20 L58 18 L57 54 L7 55Z" fill={C.paper} />
      <L d="M7 54 L25 36 M57 53 L39 35" w={2} />
      <P d="M6 20 L58 18 L32 41Z" fill={C.mustard} />
      <P
        d="M32 31 C39 30 43 36 41 42 C40 48 34 51 29 49 C23 48 22 40 25 35 C27 32 29 31 32 31Z"
        fill={C.tomato}
        w={2.5}
      />
      <L
        d="M28.5 38 Q28.5 34 32 34 Q35.5 34 35.5 37.5 Q35.5 40 32 41.5 L32 43"
        color={C.paper}
        w={2.2}
      />
      <circle cx={32} cy={46.2} r={1.4} fill={C.paper} stroke="none" />
    </>
  ),
  envelopeOpen: () => (
    <>
      <P d="M7 29 L32 7 L57 28Z" fill={C.mustard} />
      <P d="M15 33 L16 15 L48 14 L49 33Z" fill={C.white} w={2.5} />
      <P d="M6 28 L32 43 L58 27 L57 56 L7 57Z" fill={C.paper} />
      <L d="M7 56 L27 40 M57 55 L37 40" w={2} />
    </>
  ),
  hint: () => (
    <g transform="rotate(-12 32 44)">
      <path
        d="M45 35 L62 24 L62 64 L45 53Z"
        fill={C.mustard}
        fillOpacity={0.5}
        stroke="none"
      />
      <L
        d="M47 37 L61 28 M47 44 L62 44 M47 51 L61 60"
        color={C.mustard}
        w={2.5}
      />
      <P d="M4 38 L27 36 L28 52 L5 54Z" fill={C.pine} />
      <P d="M27 32 L41 27 L41 61 L27 56Z" fill={C.tomato} />
      <P d={oval(42, 44, 3.2, 14)} fill={C.paper} w={2.5} />
      <P d="M12 41 L19 40.5 L19 44 L12 44.5Z" fill={C.mustard} w={1.8} />
    </g>
  ),
  kitchen: () => (
    <>
      <L d="M22 14 Q17 9 22 4 M42 14 Q37 9 42 4" w={2.5} />
      <P d="M52 36 L63 35 L63 43 L52 44Z" fill={C.wood} w={2.5} />
      <P
        d="M11 32 L53 31 L51 55 Q50 58 46 58 L18 58 Q14 58 13 55Z"
        fill={C.sky}
      />
      <L d="M12 42 L52 41" w={2} />
      <P d="M9 32 Q11 21 32 21 Q53 21 55 31Z" fill={C.tomato} />
      <P d={circ(32, 18, 3.2)} fill={C.mustard} w={2.2} />
    </>
  ),
  minus: () => <P d="M6 26 L58 25 L59 38 L7 39Z" fill={C.mustard} />,
  puzzle: () => (
    <>
      <P d="M13 10 L52 8 L54 58 L11 59Z" fill={C.paper} />
      <P d="M13 9 L52 7 L52 17 L13 19Z" fill={C.pine} w={2.5} />
      <L d="M20 6 L20 14 M32 5 L32 13 M44 5 L44 13" w={2.5} />
      <Tube
        d="M23 31 Q22 22 32 22 Q42 22 41 30 Q41 36 32 40 L32 44"
        color={C.mustard}
        w={8}
      />
      <P d={circ(32, 51, 3.6)} fill={C.mustard} w={2.5} />
    </>
  ),
}
