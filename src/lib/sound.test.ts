import {
  __resetAudioForTests,
  playPetSound,
  playSound,
  unlockAudio,
  type PetFeeling,
  type SoundName,
} from './sound'
import { useGameStore } from './store'
import type { Species } from './types'

const created: FakeContext[] = []
let sources = 0
const log: string[] = []
const freqs: number[] = []
const stops: number[] = []
let resumeImpl: () => Promise<void> = () => Promise.resolve()

const param = (name = 'p', track = false) => ({
  value: 0,
  setValueAtTime: vi.fn((v: number, t: number) => {
    log.push(`${name}:${v}@${t.toFixed(3)}`)
    if (track) freqs.push(v)
  }),
  linearRampToValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn((v: number, t: number) => {
    log.push(`${name}>${v}@${t.toFixed(3)}`)
    if (track) freqs.push(v)
  }),
})
const node = () => ({ connect: vi.fn(), disconnect: vi.fn() })

class FakeContext {
  state = 'suspended'
  currentTime = 0
  sampleRate = 8000
  destination = node()
  resume = vi.fn(() => resumeImpl())
  constructor() {
    created.push(this)
  }
  createDynamicsCompressor = () => node()
  createGain = () => ({ ...node(), gain: param() })
  createOscillator = () => {
    sources++
    return {
      ...node(),
      type: 'sine',
      frequency: param('osc', true),
      start: vi.fn(),
      stop: vi.fn((t: number) => stops.push(t)),
      onended: null,
    }
  }
  createBufferSource = () => {
    sources++
    return {
      ...node(),
      buffer: null,
      start: vi.fn(),
      stop: vi.fn((t: number) => stops.push(t)),
      onended: null,
    }
  }
  createBiquadFilter = () => ({
    ...node(),
    type: 'bandpass',
    Q: { value: 0 },
    frequency: param('filter'),
  })
  createBuffer = (_ch: number, len: number) => ({
    getChannelData: () => new Float32Array(len),
  })
}

const SOUNDS: SoundName[] = [
  'tap',
  'done',
  'treat',
  'chew',
  'evolve',
  'allDone',
  'hit',
  'victory',
  'chest',
  'envelope',
  'again',
  'solved',
]
const SPECIES: Species[] = ['dammis', 'bubblis', 'moppis']
const FEELINGS: PetFeeling[] = ['happy', 'hungry', 'sleepy']

beforeEach(() => {
  created.length = 0
  sources = 0
  log.length = 0
  freqs.length = 0
  stops.length = 0
  resumeImpl = () => Promise.resolve()
  __resetAudioForTests()
  useGameStore.getState().resetAll()
  vi.stubGlobal('AudioContext', FakeContext)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sound', () => {
  it('is a no-op when sound is off', () => {
    useGameStore.getState().setSettings({ soundOn: false })
    playSound('tap')
    playPetSound('dammis')
    expect(created).toHaveLength(0)
  })

  it('is a no-op without AudioContext', () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', undefined)
    expect(() => playSound('done')).not.toThrow()
    expect(() => unlockAudio()).not.toThrow()
    expect(created).toHaveLength(0)
  })

  it('falls back to webkitAudioContext', () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', FakeContext)
    playSound('tap')
    expect(created).toHaveLength(1)
  })

  it('shares one context and resumes it when not running', () => {
    unlockAudio()
    playSound('tap')
    playPetSound('moppis')
    expect(created).toHaveLength(1)
    expect(created[0].resume).toHaveBeenCalled()
    created[0].state = 'running'
    created[0].resume.mockClear()
    playSound('tap')
    expect(created[0].resume).not.toHaveBeenCalled()
    created[0].state = 'interrupted'
    playSound('tap')
    expect(created[0].resume).toHaveBeenCalledTimes(1)
  })

  it.each(SOUNDS)('%s schedules a source', (name) => {
    expect(() => playSound(name)).not.toThrow()
    expect(sources).toBeGreaterThan(0)
  })

  it.each(SPECIES)('%s pet sound schedules a source', (sp) => {
    expect(() => playPetSound(sp)).not.toThrow()
    expect(sources).toBeGreaterThan(0)
  })

  describe.each(SPECIES)('%s', (sp) => {
    it.each(FEELINGS)(
      '%s sound schedules sources and respects soundOn',
      (f) => {
        playPetSound(sp, f)
        expect(sources).toBeGreaterThan(0)
        sources = 0
        useGameStore.getState().setSettings({ soundOn: false })
        playPetSound(sp, f)
        expect(sources).toBe(0)
      },
    )
  })

  it('plays the happy sound by default', () => {
    playPetSound('dammis')
    const a = [...log]
    log.length = 0
    __resetAudioForTests()
    playPetSound('dammis', 'happy')
    expect(log).toEqual(a)
  })

  function capture(play: () => void) {
    log.length = 0
    freqs.length = 0
    stops.length = 0
    __resetAudioForTests()
    play()
    return {
      log: [...log],
      freqs: [...freqs],
      length: Math.max(...stops) - 0.01,
    }
  }

  it('gives all nine pet sounds their own sound', () => {
    const seen = new Set<string>()
    for (const sp of SPECIES)
      for (const f of FEELINGS)
        seen.add(capture(() => playPetSound(sp, f)).log.join('|'))
    expect(seen.size).toBe(9)
  })

  it('keeps pet pitches in 120-1600 Hz', () => {
    for (const sp of SPECIES)
      for (const f of FEELINGS)
        for (const hz of capture(() => playPetSound(sp, f)).freqs) {
          expect(hz).toBeGreaterThanOrEqual(120)
          expect(hz).toBeLessThanOrEqual(1600)
        }
  })

  it('gives each feeling its own length', () => {
    for (const sp of SPECIES) {
      const len = (f: PetFeeling) => capture(() => playPetSound(sp, f)).length
      expect(len('happy')).toBeGreaterThanOrEqual(0.3)
      expect(len('happy')).toBeLessThanOrEqual(0.72)
      expect(len('hungry')).toBeGreaterThanOrEqual(0.5)
      expect(len('hungry')).toBeLessThanOrEqual(0.92)
      expect(len('sleepy')).toBeGreaterThanOrEqual(0.8)
      expect(len('sleepy')).toBeLessThanOrEqual(1.42)
    }
  })

  it('keeps the new sounds the right length and pitch', () => {
    const env = capture(() => playSound('envelope'))
    expect(env.length).toBeGreaterThan(0.3)
    expect(env.length).toBeLessThan(0.55)
    const again = capture(() => playSound('again'))
    expect(again.length).toBeGreaterThan(0.2)
    expect(again.length).toBeLessThan(0.32)
    const solved = capture(() => playSound('solved'))
    expect(solved.length).toBeGreaterThan(0.6)
    expect(solved.length).toBeLessThan(1.0)
    // "again" never falls in pitch, so it can't sound like a failure.
    const f = again.freqs
    for (let i = 1; i < f.length; i++) expect(f[i]).toBeGreaterThanOrEqual(f[0])
    for (const s of [env, again, solved])
      for (const hz of s.freqs) {
        expect(hz).toBeGreaterThanOrEqual(120)
        expect(hz).toBeLessThanOrEqual(1600)
      }
  })

  it('swallows a rejected resume()', async () => {
    resumeImpl = () => Promise.reject(new Error('nope'))
    expect(() => playSound('done')).not.toThrow()
    expect(sources).toBeGreaterThan(0)
    await new Promise((r) => setTimeout(r, 10))
  })
})
