import type { ReactNode } from 'react'
import { C, circ } from './palette'
import { Dot, L, P } from './parts'

const MITTEN = 'M2 28 L2 12 Q2 3 10 3 Q18 3 18 12 L18 28Z'
const THUMB = 'M18 15 Q27 12 25 22 L18 24Z'

export const CHORE_ICONS_B: Record<string, () => ReactNode> = {
  basket: () => (
    <>
      <P d="M38 26 L40 8 L50 9 L50 15 Q55 21 48 27Z" fill={C.sky} w={2} />
      <P d="M9 27 L55 27 L50 59 L14 59Z" fill={C.wood} />
      <P d="M5 22 L59 21 L59 29 L5 30Z" fill={C.wood} />
      <L
        d="M12 39 L53 38 M14 49 L51 48 M22 30 L20 58 M32 30 V59 M42 30 L44 58"
        w={2}
      />
    </>
  ),
  dog: () => (
    <>
      <P d="M6 38 L58 38 Q56 56 32 58 Q8 56 6 38Z" fill={C.tomato} />
      <P d="M6 38 Q32 30 58 38 Q32 46 6 38Z" fill={C.wood} w={2.5} />
      <P d={circ(20, 33, 3.6)} fill={C.mustard} w={1.5} />
      <P d={circ(29, 34, 3.6)} fill={C.wood} w={1.5} />
      <P d={circ(38, 34, 3.6)} fill={C.mustard} w={1.5} />
      <P d={circ(46, 33, 3.6)} fill={C.wood} w={1.5} />
      <P d={circ(24, 27, 3.6)} fill={C.wood} w={1.5} />
      <P d={circ(33, 28, 3.6)} fill={C.mustard} w={1.5} />
      <P d={circ(41, 27, 3.6)} fill={C.wood} w={1.5} />
      <P d={circ(29, 21, 3.6)} fill={C.mustard} w={1.5} />
      <P d={circ(37, 21, 3.6)} fill={C.wood} w={1.5} />
      <P d={circ(33, 15, 3.6)} fill={C.mustard} w={1.5} />
      <P
        d="M22 49 Q19 46 22 45 Q25 43 27 47 L37 47 Q39 43 42 45 Q45 46 42 49 Q45 52 42 53 Q39 55 37 51 L27 51 Q25 55 22 53 Q19 52 22 49Z"
        fill={C.paper}
        w={1.8}
      />
    </>
  ),
  cat: () => (
    <>
      <P d="M8 30 L56 30 Q54 54 32 56 Q10 54 8 30Z" fill={C.rose} />
      <P d="M8 30 Q32 21 56 30 Q32 37 8 30Z" fill={C.paper} />
      <P d="M22 29 L26 20 L30 27 L36 27 L40 20 L43 30Z" fill={C.rose} w={2} />
      <P d="M20 46 Q29 37 39 46 Q29 55 20 46Z" fill={C.sky} w={2} />
      <P d="M39 46 L47 40 L47 52Z" fill={C.sky} w={2} />
      <Dot x={25} y={45} r={1.3} />
      <L d="M28 40 q3 6 0 12" w={1.5} />
    </>
  ),
  books: () => (
    <>
      <P d="M7 12 L18 12 L18 52 L7 52Z" fill={C.tomato} />
      <P d="M19 22 L30 21 L30 52 L19 52Z" fill={C.mustard} />
      <P d="M31 9 L41 9 L41 52 L31 52Z" fill={C.sky} />
      <P d="M43 52 L47 19 L58 21 L54 52Z" fill={C.pine} />
      <L
        d="M7 20 L18 20 M7 44 L18 44 M19 30 L30 30 M31 17 L41 17 M31 44 L41 44"
        w={2}
      />
      <L d="M23 38 L27 38" color={C.tomato} w={3} />
      <P d="M3 52 L61 52 L61 59 L3 59Z" fill={C.wood} />
    </>
  ),
  backpack: () => (
    <>
      <L d="M25 10 Q25 2 32 2 Q39 2 39 10" w={3} />
      <P
        d="M14 22 Q14 8 32 8 Q50 8 50 22 L53 56 Q53 59 49 59 L15 59 Q11 59 11 56Z"
        fill={C.tomato}
      />
      <P d="M18 38 L46 38 L47 55 L17 55Z" fill={C.mustard} w={2} />
      <L d="M14 24 Q32 36 50 24" w={2} />
      <L d="M20 46 L44 46" w={2} />
      <P d="M29 42 L35 42 L35 50 L29 50Z" fill={C.paper} w={2} />
    </>
  ),
  soap: () => (
    <>
      <P d="M27 25 L27 16 L37 16 L37 25Z" fill={C.paper} w={2} />
      <P d="M23 9 L43 9 L43 16 L23 16Z" fill={C.pine} w={2} />
      <P d="M43 10 L55 12 L55 17 L43 16Z" fill={C.pine} w={2} />
      <P
        d="M16 31 Q16 25 22 25 L42 25 Q48 25 48 31 L48 56 Q48 60 43 60 L21 60 Q16 60 16 56Z"
        fill={C.mustard}
      />
      <P d="M21 36 L43 36 L43 54 L21 54Z" fill={C.paper} w={2} />
      <P d="M32 39 Q39 47 32 52 Q25 47 32 39Z" fill={C.sky} w={2} />
    </>
  ),
  shower: () => (
    <>
      <P d="M5 58 L5 10 Q5 4 11 4 L32 4 L32 10 L11 10 L11 58Z" fill={C.sky} />
      <P d="M30 7 L50 8 L58 22 L36 22Z" fill={C.mustard} />
      <L d="M40 14 l1 3 M46 13 l1 3" w={2} />
      <P d="M36 31 Q40 37 36 40 Q32 37 36 31Z" fill={C.sky} w={2} />
      <P d="M47 35 Q51 41 47 44 Q43 41 47 35Z" fill={C.sky} w={2} />
      <P d="M38 47 Q42 53 38 56 Q34 53 38 47Z" fill={C.sky} w={2} />
      <P d="M54 47 Q57 52 54 55 Q51 52 54 47Z" fill={C.sky} w={2} />
      <P d="M28 36 Q31 41 28 44 Q25 41 28 36Z" fill={C.sky} w={2} />
    </>
  ),
  bucket: () => (
    <>
      <L d="M12 24 Q32 -4 52 24" w={3} />
      <P d="M12 24 L52 24 L47 58 L17 58Z" fill={C.tomato} />
      <P d="M10 24 Q32 17 54 24 Q32 31 10 24Z" fill={C.sky} />
      <L d="M15 40 L49 40" color={C.paper} w={2} />
      <P d="M58 36 Q61 42 58 45 Q55 42 58 36Z" fill={C.sky} w={2} />
    </>
  ),
  boot: () => (
    <>
      <P
        d="M17 5 L38 5 L38 31 Q42 38 56 40 Q61 42 60 52 L11 52Z"
        fill={C.pine}
      />
      <P d="M17 5 L38 5 L38 12 L17 12Z" fill={C.mustard} w={2} />
      <P d="M10 52 L61 52 L61 59 L10 59Z" fill={C.paper} w={2} />
      <P
        d="M15 40 Q21 35 26 41 Q30 47 22 48 Q13 48 15 40Z"
        fill={C.wood}
        w={2}
      />
      <P d={circ(44, 46, 3)} fill={C.wood} w={1.5} />
      <P d={circ(34, 25, 2.5)} fill={C.wood} w={1.5} />
    </>
  ),
  mittens: () => (
    <>
      <g transform="translate(5 14)">
        <P d={`${MITTEN} ${THUMB}`} fill={C.tomato} />
        <P d="M1 28 L19 28 L19 36 L1 36Z" fill={C.paper} w={2} />
        <L d="M3 32 l3 -2 l3 4 l3 -4 l3 4" w={1.5} />
      </g>
      <g transform="translate(59 14) scale(-1 1)">
        <P d={`${MITTEN} ${THUMB}`} fill={C.sky} />
        <P d="M1 28 L19 28 L19 36 L1 36Z" fill={C.paper} w={2} />
        <L d="M3 32 l3 -2 l3 4 l3 -4 l3 4" w={1.5} />
      </g>
      <L d="M14 50 C14 64 50 64 50 50" w={2.5} />
      <Dot x={14} y={50} r={2.2} />
      <Dot x={50} y={50} r={2.2} />
    </>
  ),
  window: () => (
    <>
      <P d="M9 7 L47 6 L48 54 L10 55Z" fill={C.sky} />
      <L d="M28 6 L29 55 M9 31 L48 30" w={3} color={C.wood} />
      <L d="M9 7 L47 6 L48 54 L10 55Z" w={4} color={C.wood} />
      <L d="M9 7 L47 6 L48 54 L10 55Z" w={1.5} />
      <P d="M32 42 L38 42 L38 28 L32 28Z" fill={C.mustard} w={2} />
      <P d="M18 42 L54 41 L54 48 L18 49Z" fill={C.pine} w={2} />
      <L d="M16 18 L22 12 M16 24 L28 12" color={C.white} w={2} />
    </>
  ),
  seedling: () => (
    <>
      <L d="M32 46 Q30 36 32 24" color={C.pine} w={4} />
      <P d="M32 30 Q17 30 12 15 Q31 13 32 30Z" fill={C.pine} />
      <P d="M32 25 Q35 8 52 7 Q52 25 32 25Z" fill={C.pine} />
      <P d="M6 58 Q8 43 32 43 Q56 43 58 58Z" fill={C.wood} />
      <Dot x={20} y={51} r={1.5} />
      <Dot x={34} y={49} r={1.5} />
      <Dot x={45} y={53} r={1.5} />
    </>
  ),
}
