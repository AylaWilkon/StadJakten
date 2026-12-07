import type { ReactNode } from 'react'
import { C, circ, oval } from './palette'
import { Dot, L, P, Tube } from './parts'

const SOCK = 'M3 2 L17 2 L17 26 L29 32 Q34 42 25 47 Q15 50 9 43 L3 33Z'

export const CHORE_ICONS_A: Record<string, () => ReactNode> = {
  bed: () => (
    <>
      <P d="M5 14 L12 13 L13 56 L5 56Z" fill={C.wood} />
      <P d="M53 37 L60 37 L60 56 L53 56Z" fill={C.wood} />
      <P d="M12 32 L58 31 L58 47 L12 48Z" fill={C.sky} />
      <L d="M26 32 L26 47 M40 31 L40 47 M12 40 L58 39" color={C.paper} w={2} />
      <P d="M13 27 Q14 21 25 22 Q32 24 29 32 L13 33Z" fill={C.paper} w={2} />
    </>
  ),
  teddy: () => (
    <>
      <P d={circ(21, 9, 5.5)} fill={C.wood} w={2} />
      <P d={circ(43, 9, 5.5)} fill={C.wood} w={2} />
      <P d="M20 31 Q16 55 32 56 Q48 55 44 31Z" fill={C.wood} />
      <P d="M19 33 L8 39 L11 46 L21 42Z" fill={C.wood} w={2} />
      <P d="M45 33 L56 39 L53 46 L43 42Z" fill={C.wood} w={2} />
      <P d={circ(23, 56, 6)} fill={C.wood} w={2} />
      <P d={circ(41, 56, 6)} fill={C.wood} w={2} />
      <P d="M17 48 L26 47 L27 55 L18 55Z" fill={C.sky} w={2} />
      <L d="M18 51 l8 -1" w={1} color={C.paper} />
      <P d={circ(32, 21, 12)} fill={C.wood} />
      <P d={oval(32, 25, 5.5, 4.5)} fill={C.paper} w={2} />
      <Dot x={32} y={23.5} r={1.7} />
      <Dot x={26} y={18} />
      <Dot x={38} y={18} />
    </>
  ),
  shirt: () => (
    <>
      <P
        d="M16 12 L26 8 Q32 14 38 8 L48 12 L56 22 L48 27 L44 22 L44 40 L20 40 L20 22 L16 27 L8 22Z"
        fill={C.tomato}
      />
      <P d={circ(31, 24, 3.5)} fill={C.mustard} w={2} />
      <P d="M7 40 L57 39 L52 59 L12 59Z" fill={C.wood} />
      <L d="M6 40 L58 39" w={4} />
      <L d="M10 48 L54 47 M20 41 L18 58 M32 40 L32 59 M44 40 L46 58" w={2} />
    </>
  ),
  table: () => (
    <>
      <P d="M3 8 L13 8 L13 22 Q8 28 3 22Z" fill={C.sky} w={2} />
      <P d="M6 26 L10 26 L10 54 L6 54Z" fill={C.sky} w={2} />
      <P d="M49 24 L49 12 Q54 4 60 12 L60 24 L55 24Z" fill={C.sky} w={2} />
      <P d="M52 24 L57 24 L57 54 L52 54Z" fill={C.sky} w={2} />
      <P
        d="M40.3 19.7 L41.5 23.8 L43.1 22.8 A16 16 0 1 1 40.3 19.7Z"
        fill={C.paper}
      />
      <L d={circ(30, 32, 9)} w={2} />
    </>
  ),
  sponge: () => (
    <>
      <P
        d="M6 36 L56 36 L56 46 Q56 51 51 51 L11 51 Q6 51 6 46Z"
        fill={C.pine}
      />
      <L
        d="M13 44 l5 0 M24 45 l5 0 M36 44 l5 0 M46 45 l5 0"
        color={C.paper}
        w={1.5}
      />
      <P
        d="M6 26 Q6 16 14 16 L48 16 Q56 16 56 26 L56 36 L6 36Z"
        fill={C.rose}
      />
      <Dot x={16} y={24} r={2.6} />
      <Dot x={30} y={28} r={2} />
      <Dot x={41} y={23} r={3} />
      <Dot x={48} y={31} r={1.8} />
      <Dot x={22} y={31} r={1.6} />
      <P d={circ(44, 8, 4.5)} fill={C.wall} w={2} />
      <P d={circ(54, 6, 3)} fill={C.wall} w={1.8} />
      <P d={circ(13, 57, 3.5)} fill={C.wall} w={2} />
      <P d={circ(53, 57, 2.5)} fill={C.wall} w={1.8} />
    </>
  ),
  toothbrush: () => (
    <g transform="rotate(-18 32 32)">
      <P d="M3 36 L38 34 L38 41 L3 43Z" fill={C.rose} />
      <P d="M38 33 L60 32 L60 42 L38 41Z" fill={C.rose} />
      <P d="M40 32 L58 31 L58 23 L40 24Z" fill={C.paper} w={2} />
      <L d="M44 31 V24 M49 31 V23 M54 31 V23" w={1.5} />
      <P d="M42 24 Q50 15 58 23Z" fill={C.pine} w={2} />
    </g>
  ),
  shoes: () => (
    <>
      <g transform="translate(5 6)">
        <P
          d="M3 22 L3 4 L14 4 Q16 12 26 13 Q42 13 49 19 L49 22Z"
          fill={C.tomato}
        />
        <P d="M2 22 L50 22 L50 27 L2 27Z" fill={C.paper} w={2} />
        <L d="M17 8 l5 3 M21 6 l5 3" w={2} />
      </g>
      <g transform="translate(6 31)">
        <P
          d="M3 22 L3 4 L14 4 Q16 12 26 13 Q42 13 49 19 L49 22Z"
          fill={C.tomato}
        />
        <P d="M2 22 L50 22 L50 27 L2 27Z" fill={C.paper} w={2} />
        <L d="M17 8 l5 3 M21 6 l5 3" w={2} />
      </g>
    </>
  ),
  plant: () => (
    <>
      <P d="M32 33 Q26 14 13 11 Q13 27 32 33Z" fill={C.pine} />
      <P d="M32 33 Q39 12 53 9 Q53 27 32 33Z" fill={C.pine} />
      <P d="M32 33 Q27 15 33 4 Q41 17 32 33Z" fill={C.pine} />
      <P d="M12 32 L52 32 L51 40 L13 40Z" fill={C.tomato} />
      <P d="M15 40 L49 40 L45 59 L19 59Z" fill={C.tomato} />
      <L d="M38 41 L36 49 L40 53" w={1.5} />
    </>
  ),
  cutlery: () => (
    <>
      <P
        d="M9 5 L9 14 Q14 20 19 14 L19 5 L16 5 L16 12 L12 12 L12 5Z"
        fill={C.sky}
        w={2}
      />
      <P d="M12 18 L16 18 L16 36 L12 36Z" fill={C.sky} w={2} />
      <P
        d="M26 6 Q37 6 37 15 Q37 24 31.5 24 Q26 24 26 15Z"
        fill={C.sky}
        w={2}
      />
      <P d="M30 24 L33 24 L33 36 L30 36Z" fill={C.sky} w={2} />
      <P d="M45 5 Q54 9 51 24 L45 24Z" fill={C.sky} w={2} />
      <P d="M45 24 L51 24 L51 36 L45 36Z" fill={C.sky} w={2} />
      <P d="M7 31 L57 31 L52 58 L12 58Z" fill={C.paper} />
      <L
        d="M9 39 L55 39 M11 48 L53 48 M18 31 L20 58 M30 31 V58 M42 31 L40 58"
        w={2}
      />
    </>
  ),
  vacuum: () => (
    <>
      <Tube d="M30 26 Q30 6 46 10 Q58 14 57 46" color={C.mustard} w={7} />
      <P d="M49 52 L63 52 L63 58 L47 58Z" fill={C.mustard} w={2} />
      <P
        d="M9 36 Q9 26 21 26 L39 26 Q51 26 51 36 L51 44 Q51 52 41 52 L19 52 Q9 52 9 44Z"
        fill={C.pine}
      />
      <P d={circ(30, 37, 4.5)} fill={C.mustard} w={2} />
      <P d={circ(17, 55, 5)} fill={C.wood} w={2} />
      <P d={circ(43, 55, 5)} fill={C.wood} w={2} />
    </>
  ),
  socks: () => (
    <>
      <g transform="translate(1 10) rotate(-4 10 20)">
        <P d={SOCK} fill={C.tomato} />
        <P d="M2 2 L18 2 L18 9 L2 9Z" fill={C.paper} w={2} />
        <L d="M3 16 L17 16" color={C.mustard} w={3} />
      </g>
      <g transform="translate(31 9) rotate(4 10 20)">
        <P d={SOCK} fill={C.tomato} />
        <P d="M2 2 L18 2 L18 9 L2 9Z" fill={C.paper} w={2} />
        <L d="M3 16 L17 16" color={C.mustard} w={3} />
      </g>
    </>
  ),
  recycling: () => (
    <>
      <P d="M12 6 L31 10 L29 27 L10 24Z" fill={C.paper} w={2} />
      <P d="M30 4 L49 8 L47 27 L30 27Z" fill={C.paper} w={2} />
      <L d="M15 12 L26 14 M14 17 L25 19 M34 11 L44 13 M34 16 L44 18" w={1.5} />
      <P d="M10 26 L54 26 L49 59 L15 59Z" fill={C.sky} />
      <L d="M12 36 L52 36" color={C.pine} w={3} />
      <P d="M27 40 L37 40 L32 50Z" fill={C.pine} w={2} />
    </>
  ),
}
