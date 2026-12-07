import { useGameStore } from './store'
import type { Species } from './types'

export type SoundName =
  | 'tap'
  | 'done'
  | 'treat'
  | 'chew'
  | 'evolve'
  | 'allDone'
  | 'hit'
  | 'victory'
  | 'chest'
  | 'envelope'
  | 'again'
  | 'solved'

export type PetFeeling = 'happy' | 'hungry' | 'sleepy'

type Ctor = new () => AudioContext

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null

function getCtor(): Ctor | null {
  const g = globalThis as unknown as {
    AudioContext?: Ctor
    webkitAudioContext?: Ctor
  }
  return g.AudioContext ?? g.webkitAudioContext ?? null
}

function enabled(): boolean {
  try {
    return useGameStore.getState().settings.soundOn
  } catch {
    return false
  }
}

function resume(c: AudioContext): void {
  if (c.state === 'running') return
  try {
    const p = c.resume()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  } catch {
    // ignore
  }
}

function getContext(): AudioContext | null {
  if (!ctx) {
    const Ctx = getCtor()
    if (!Ctx) return null
    ctx = new Ctx()
    const comp = ctx.createDynamicsCompressor()
    master = ctx.createGain()
    master.gain.value = 0.25
    master.connect(comp)
    comp.connect(ctx.destination)
  }
  resume(ctx)
  return ctx
}

function getNoise(c: AudioContext): AudioBuffer {
  if (!noise) {
    const len = Math.floor(c.sampleRate * 0.5)
    noise = c.createBuffer(1, len, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

function envelope(
  g: GainNode,
  t: number,
  dur: number,
  peak: number,
  attack = 0.01,
): void {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
}

interface Note {
  at: number
  freq: number
  dur: number
  peak?: number
  type?: OscillatorType
  freqEnd?: number
}

function tone(c: AudioContext, t0: number, n: Note): void {
  const t = t0 + n.at
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = n.type ?? 'sine'
  osc.frequency.setValueAtTime(n.freq, t)
  if (n.freqEnd)
    osc.frequency.exponentialRampToValueAtTime(n.freqEnd, t + n.dur)
  envelope(g, t, n.dur, n.peak ?? 0.6)
  osc.connect(g)
  g.connect(master!)
  osc.onended = () => {
    osc.disconnect()
    g.disconnect()
  }
  osc.start(t)
  osc.stop(t + n.dur + 0.02)
}

interface Voice extends Note {
  /** Wobble of the pitch: speed in Hz and size in Hz. */
  vibrato?: { hz: number; depth: number }
  /** A filter that opens or closes while the note plays, like a mouth. */
  filter?: { from: number; to?: number; q?: number; type?: BiquadFilterType }
}

/** A tone with a little life in it: vibrato and a moving filter. */
function voice(c: AudioContext, t0: number, n: Voice): void {
  const t = t0 + n.at
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = n.type ?? 'sine'
  osc.frequency.setValueAtTime(n.freq, t)
  if (n.freqEnd)
    osc.frequency.exponentialRampToValueAtTime(n.freqEnd, t + n.dur)
  envelope(g, t, n.dur, n.peak ?? 0.5, Math.min(0.03, n.dur / 3))
  const nodes: AudioNode[] = [osc, g]
  if (n.filter) {
    const f = c.createBiquadFilter()
    f.type = n.filter.type ?? 'lowpass'
    f.Q.value = n.filter.q ?? 1
    f.frequency.setValueAtTime(n.filter.from, t)
    if (n.filter.to)
      f.frequency.exponentialRampToValueAtTime(n.filter.to, t + n.dur)
    osc.connect(f)
    f.connect(g)
    nodes.push(f)
  } else {
    osc.connect(g)
  }
  g.connect(master!)
  if (n.vibrato) {
    const lfo = c.createOscillator()
    const depth = c.createGain()
    lfo.frequency.value = n.vibrato.hz
    depth.gain.value = n.vibrato.depth
    lfo.connect(depth)
    depth.connect(osc.frequency)
    lfo.start(t)
    lfo.stop(t + n.dur + 0.02)
    lfo.onended = () => {
      lfo.disconnect()
      depth.disconnect()
    }
  }
  osc.onended = () => nodes.forEach((x) => x.disconnect())
  osc.start(t)
  osc.stop(t + n.dur + 0.02)
}

interface Puff {
  at: number
  dur: number
  freq: number
  freqEnd?: number
  q?: number
  peak?: number
}

function puff(c: AudioContext, t0: number, n: Puff): void {
  const t = t0 + n.at
  const src = c.createBufferSource()
  src.buffer = getNoise(c)
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = n.q ?? 1
  f.frequency.setValueAtTime(n.freq, t)
  if (n.freqEnd) f.frequency.exponentialRampToValueAtTime(n.freqEnd, t + n.dur)
  const g = c.createGain()
  envelope(g, t, n.dur, n.peak ?? 0.7, Math.min(0.02, n.dur / 3))
  src.connect(f)
  f.connect(g)
  g.connect(master!)
  src.onended = () => {
    src.disconnect()
    f.disconnect()
    g.disconnect()
  }
  src.start(t)
  src.stop(t + n.dur + 0.02)
}

// Rustling paper, then a small chime (~0.45 s).
const envelopeSound = (c: AudioContext, t: number) => {
  puff(c, t, {
    at: 0,
    dur: 0.12,
    freq: 3000,
    freqEnd: 5200,
    q: 0.9,
    peak: 0.45,
  })
  puff(c, t, {
    at: 0.08,
    dur: 0.1,
    freq: 4800,
    freqEnd: 2600,
    q: 0.9,
    peak: 0.4,
  })
  puff(c, t, {
    at: 0.16,
    dur: 0.1,
    freq: 3200,
    freqEnd: 4600,
    q: 0.9,
    peak: 0.3,
  })
  tone(c, t, { at: 0.22, freq: 1175, dur: 0.22, peak: 0.3 })
  tone(c, t, { at: 0.27, freq: 1568, dur: 0.18, peak: 0.2 })
}

// A soft, friendly tap. Never a failure sound (~0.25 s).
const againSound = (c: AudioContext, t: number) => {
  voice(c, t, { at: 0, freq: 520, dur: 0.1, peak: 0.3, filter: { from: 1800 } })
  voice(c, t, {
    at: 0.11,
    freq: 620,
    freqEnd: 680,
    dur: 0.15,
    peak: 0.3,
    type: 'triangle',
    filter: { from: 2200, to: 1200 },
  })
}

// A warm, rising sparkle (~0.8 s).
const solvedSound = (c: AudioContext, t: number) => {
  const run = [523, 659, 784, 1047]
  run.forEach((freq, i) =>
    voice(c, t, {
      at: i * 0.1,
      freq,
      dur: 0.25,
      peak: 0.45,
      type: 'triangle',
      filter: { from: 3000, to: 1500 },
    }),
  )
  puff(c, t, { at: 0.3, dur: 0.3, freq: 2200, freqEnd: 4200, q: 2, peak: 0.2 })
  voice(c, t, {
    at: 0.45,
    freq: 1047,
    dur: 0.4,
    peak: 0.3,
    vibrato: { hz: 6, depth: 8 },
  })
  tone(c, t, { at: 0.5, freq: 1319, dur: 0.3, peak: 0.25 })
}

const SOUNDS: Record<SoundName, (c: AudioContext, t: number) => void> = {
  tap: (c, t) => tone(c, t, { at: 0, freq: 700, dur: 0.08, peak: 0.4 }),
  done: (c, t) => {
    tone(c, t, { at: 0, freq: 523, dur: 0.16, type: 'triangle' })
    tone(c, t, { at: 0.15, freq: 784, dur: 0.2, type: 'triangle' })
  },
  treat: (c, t) =>
    tone(c, t, { at: 0, freq: 500, freqEnd: 1000, dur: 0.2, type: 'triangle' }),
  chew: (c, t) => {
    for (const at of [0, 0.3, 0.6])
      puff(c, t, { at, dur: 0.2, freq: 1100, freqEnd: 500, q: 1.5, peak: 0.8 })
  },
  evolve: (c, t) => {
    const freqs = [392, 494, 587, 784, 988, 1175, 1568]
    freqs.forEach((freq, i) =>
      tone(c, t, { at: i * 0.15, freq, dur: 0.25, type: 'triangle' }),
    )
    for (const freq of [784, 988, 1175])
      tone(c, t, { at: 1.1, freq, dur: 0.5, peak: 0.35 })
  },
  allDone: (c, t) => {
    const seq: [number, number][] = [
      [0, 587],
      [0.14, 740],
      [0.28, 659],
      [0.46, 880],
      [0.64, 740],
      [0.85, 988],
    ]
    for (const [at, freq] of seq)
      tone(c, t, { at, freq, dur: at > 0.8 ? 0.35 : 0.2, type: 'triangle' })
  },
  // Three soft bubble pops (~0.25 s).
  hit: (c, t) => {
    tone(c, t, { at: 0, freq: 400, freqEnd: 800, dur: 0.09, peak: 0.5 })
    tone(c, t, { at: 0.08, freq: 500, freqEnd: 1000, dur: 0.09, peak: 0.45 })
    tone(c, t, { at: 0.16, freq: 600, freqEnd: 1150, dur: 0.09, peak: 0.4 })
  },
  // Happy tumbling run into a held open chord (~2 s).
  victory: (c, t) => {
    const run: [number, number][] = [
      [0, 440],
      [0.15, 587],
      [0.3, 523],
      [0.45, 698],
      [0.6, 659],
      [0.8, 880],
      [1.0, 784],
      [1.2, 1047],
    ]
    for (const [at, freq] of run)
      tone(c, t, { at, freq, dur: at > 1.1 ? 0.3 : 0.22, type: 'triangle' })
    for (const freq of [587, 880, 1175])
      tone(c, t, { at: 1.5, freq, dur: 0.5, peak: 0.4 })
  },
  // Glittery rising sparkles (~0.8 s).
  envelope: envelopeSound,
  again: againSound,
  solved: solvedSound,
  chest: (c, t) => {
    puff(c, t, { at: 0, dur: 0.25, freq: 900, freqEnd: 1600, q: 2, peak: 0.3 })
    for (const [i, freq] of [800, 1000, 1200, 1500].entries())
      tone(c, t, { at: i * 0.1, freq, dur: 0.15, peak: 0.4 })
    tone(c, t, { at: 0.4, freq: 1319, dur: 0.4, peak: 0.3, type: 'triangle' })
    tone(c, t, { at: 0.45, freq: 1568, dur: 0.35, peak: 0.25 })
  },
}

type PetSound = (c: AudioContext, t: number) => void

/**
 * Monsters do not talk, these sounds are their language. Every species keeps
 * its own character: Dammis is round and bouncy, Bubblis is watery with
 * rising bubbles, Moppis is soft swishes.
 */
const PETS: Record<Species, Record<PetFeeling, PetSound>> = {
  dammis: {
    // Three bouncy hops, the last one with a happy wobble (~0.5 s).
    happy: (c, t) => {
      voice(c, t, { at: 0, freq: 160, freqEnd: 130, dur: 0.1, peak: 0.5 })
      voice(c, t, {
        at: 0,
        freq: 330,
        freqEnd: 520,
        dur: 0.12,
        type: 'triangle',
        filter: { from: 900, to: 2200 },
      })
      voice(c, t, {
        at: 0.15,
        freq: 392,
        freqEnd: 620,
        dur: 0.12,
        type: 'triangle',
        filter: { from: 900, to: 2200 },
      })
      voice(c, t, {
        at: 0.3,
        freq: 494,
        freqEnd: 780,
        dur: 0.22,
        type: 'triangle',
        vibrato: { hz: 9, depth: 14 },
        filter: { from: 900, to: 2600 },
      })
    },
    // A small questioning rumble that ends with a rise (~0.7 s).
    hungry: (c, t) => {
      voice(c, t, {
        at: 0,
        freq: 190,
        freqEnd: 150,
        dur: 0.35,
        peak: 0.5,
        type: 'triangle',
        vibrato: { hz: 14, depth: 14 },
        filter: { from: 500, to: 350 },
      })
      voice(c, t, {
        at: 0.38,
        freq: 240,
        freqEnd: 440,
        dur: 0.3,
        peak: 0.45,
        type: 'triangle',
        filter: { from: 600, to: 1600 },
      })
    },
    // Two slow, soft breaths (~1.1 s).
    sleepy: (c, t) => {
      voice(c, t, {
        at: 0,
        freq: 330,
        freqEnd: 250,
        dur: 0.55,
        peak: 0.2,
        filter: { from: 1200, to: 400 },
      })
      voice(c, t, {
        at: 0.5,
        freq: 280,
        freqEnd: 200,
        dur: 0.6,
        peak: 0.15,
        filter: { from: 900, to: 300 },
      })
    },
  },
  bubblis: {
    // A run of little bubbles that pop upward (~0.45 s).
    happy: (c, t) => {
      const bubbles: [number, number, number][] = [
        [0, 300, 700],
        [0.1, 400, 900],
        [0.2, 520, 1150],
        [0.3, 650, 1450],
      ]
      for (const [at, freq, freqEnd] of bubbles)
        voice(c, t, {
          at,
          freq,
          freqEnd,
          dur: at > 0.25 ? 0.14 : 0.09,
          peak: 0.5,
          vibrato: { hz: 18, depth: 20 },
        })
    },
    // A bubbling rumble with two bubbles, then a rising blub (~0.75 s).
    hungry: (c, t) => {
      voice(c, t, {
        at: 0,
        freq: 210,
        freqEnd: 180,
        dur: 0.4,
        peak: 0.5,
        vibrato: { hz: 24, depth: 40 },
        filter: { from: 700, to: 500 },
      })
      voice(c, t, { at: 0.15, freq: 260, freqEnd: 460, dur: 0.1, peak: 0.35 })
      voice(c, t, { at: 0.28, freq: 280, freqEnd: 500, dur: 0.1, peak: 0.35 })
      voice(c, t, {
        at: 0.45,
        freq: 350,
        freqEnd: 820,
        dur: 0.3,
        peak: 0.5,
        vibrato: { hz: 12, depth: 20 },
      })
    },
    // Bubbles that drift down and fade (~1.3 s).
    sleepy: (c, t) => {
      const drift: [number, number, number, number][] = [
        [0, 700, 420, 0.35],
        [0.45, 600, 350, 0.4],
        [0.9, 450, 250, 0.4],
      ]
      for (const [at, freq, freqEnd, dur] of drift)
        voice(c, t, {
          at,
          freq,
          freqEnd,
          dur,
          peak: 0.18 - at * 0.07,
          filter: { from: 1500, to: 500 },
        })
    },
  },
  moppis: {
    // Two soft swishes and a little hum (~0.5 s).
    happy: (c, t) => {
      puff(c, t, {
        at: 0,
        dur: 0.18,
        freq: 500,
        freqEnd: 1500,
        q: 1,
        peak: 0.5,
      })
      puff(c, t, {
        at: 0.2,
        dur: 0.18,
        freq: 700,
        freqEnd: 1800,
        q: 1,
        peak: 0.45,
      })
      voice(c, t, {
        at: 0.25,
        freq: 440,
        freqEnd: 660,
        dur: 0.25,
        peak: 0.25,
        vibrato: { hz: 7, depth: 10 },
        filter: { from: 1200, to: 700 },
      })
    },
    // A low swishy rumble that ends in a rising swish (~0.8 s).
    hungry: (c, t) => {
      puff(c, t, { at: 0, dur: 0.4, freq: 280, freqEnd: 200, q: 2, peak: 0.6 })
      voice(c, t, {
        at: 0,
        freq: 150,
        freqEnd: 130,
        dur: 0.4,
        peak: 0.3,
        type: 'triangle',
        vibrato: { hz: 10, depth: 8 },
        filter: { from: 400 },
      })
      puff(c, t, {
        at: 0.45,
        dur: 0.32,
        freq: 400,
        freqEnd: 1300,
        q: 1.2,
        peak: 0.5,
      })
    },
    // Two long, soft breaths (~1.2 s).
    sleepy: (c, t) => {
      puff(c, t, {
        at: 0,
        dur: 0.6,
        freq: 900,
        freqEnd: 400,
        q: 0.8,
        peak: 0.22,
      })
      puff(c, t, {
        at: 0.6,
        dur: 0.6,
        freq: 800,
        freqEnd: 350,
        q: 0.8,
        peak: 0.18,
      })
      voice(c, t, {
        at: 0.05,
        freq: 200,
        freqEnd: 160,
        dur: 0.6,
        peak: 0.12,
        filter: { from: 500 },
      })
    },
  },
}

function run(fn: (c: AudioContext, t: number) => void): void {
  try {
    if (!enabled()) return
    const c = getContext()
    if (!c) return
    fn(c, c.currentTime + 0.01)
  } catch {
    // never throw from sound
  }
}

export function playSound(name: SoundName): void {
  run(SOUNDS[name])
}

export function playPetSound(
  species: Species,
  feeling: PetFeeling = 'happy',
): void {
  run(PETS[species][feeling])
}

export function unlockAudio(): void {
  try {
    getContext()
  } catch {
    // ignore
  }
}

export function __resetAudioForTests(): void {
  ctx = null
  master = null
  noise = null
}
