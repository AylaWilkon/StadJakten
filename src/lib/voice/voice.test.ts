import { CHORE_LIBRARY } from '../game/choreLibrary'
import type { Mood, Stage } from '../types'
import { QUIZ_BANK } from '../puzzles/bank'
import { LINES, type LineId } from './lines'

// Fresh module state (audio element, unlock flag, voice cache) per test.
type Voice = typeof import('.')
type Store = typeof import('../store')
let m: Voice
let store: Store['useGameStore']

// ---------------------------------------------------------------- fakes

class FakeAudio {
  static instances: FakeAudio[] = []
  static rejectAll = false
  src = ''
  muted = false
  paused = true
  currentTime = 0
  preload = ''
  error: unknown = null
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  playCalls: string[] = []
  pause = vi.fn(() => {
    this.paused = true
  })
  pending: { resolve: () => void; reject: (e: unknown) => void }[] = []
  autoResolve = true
  constructor() {
    FakeAudio.instances.push(this)
  }
  play() {
    this.paused = false
    this.playCalls.push(this.src)
    return new Promise<void>((resolve, reject) => {
      if (FakeAudio.rejectAll) {
        this.paused = true
        reject(new Error('blocked'))
      } else if (this.autoResolve) resolve()
      else this.pending.push({ resolve, reject })
    })
  }
}

class FakeUtterance {
  lang = ''
  rate = 1
  pitch = 1
  voice: unknown = null
  text: string
  onend: (() => void) | null = null
  onerror: ((e: { error: string }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

interface V {
  lang: string
  name: string
  voiceURI: string
  localService: boolean
}
const voice = (name: string, local = true, lang = 'sv-SE'): V => ({
  lang,
  name,
  voiceURI: `uri:${name}`,
  localService: local,
})

let voices: V[]
let listeners: Record<string, (() => void)[]>
const synth = {
  cancel: vi.fn(),
  speak: vi.fn(),
  getVoices: vi.fn(() => voices),
  addEventListener: vi.fn((type: string, cb: () => void) => {
    ;(listeners[type] ??= []).push(cb)
  }),
  removeEventListener: vi.fn((type: string, cb: () => void) => {
    listeners[type] = (listeners[type] ?? []).filter((x) => x !== cb)
  }),
}
const fire = (type: string) => [...(listeners[type] ?? [])].forEach((f) => f())
const spoken = () =>
  synth.speak.mock.calls.map((c) => (c[0] as FakeUtterance).text)
const lastUtter = () => synth.speak.mock.calls.at(-1)![0] as FakeUtterance
const audioEl = () => FakeAudio.instances[0]
const flush = () => vi.advanceTimersByTimeAsync(0)
const rejection = (name: string) => Object.assign(new Error(name), { name })

const CLIP_ID: LineId = 'who.prompt'
const OTHER_ID: LineId = 'chores.prompt'
let clips: Set<string>
const firstSentence = (id: LineId) => LINES[id].split(/(?<=[.!?])\s/)[0]

interface FakeResponse {
  ok: boolean
  status: number
  blob: () => Promise<{ url: string }>
}
const fetchClip = vi.fn<(url: string) => Promise<FakeResponse>>()

function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
}

beforeEach(async () => {
  vi.useFakeTimers()
  FakeAudio.instances = []
  FakeAudio.rejectAll = false
  listeners = {}
  voices = [voice('Alva')]
  synth.cancel.mockClear()
  synth.speak.mockClear()
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('Audio', FakeAudio)
  fetchClip.mockReset()
  fetchClip.mockImplementation(async (url) => ({
    ok: true,
    status: 200,
    blob: async () => ({ url }),
  }))
  vi.stubGlobal('fetch', fetchClip)
  // The object URL of a fake file is just the file's own address.
  URL.createObjectURL = (b) => (b as unknown as { url: string }).url
  setOnline(true)
  vi.resetModules()
  m = await import('.')
  store = (await import('../store')).useGameStore
  clips = (await import('./manifest')).VOICE_CLIPS as Set<string>
  store.getState().resetAll()
  clips.clear()
})

afterEach(() => {
  m.stopVoice()
  clips.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

// ---------------------------------------------------------------- tests

describe('clip vs device', () => {
  it('plays a clip when the id has a file', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    await flush()
    expect(audioEl().playCalls).toEqual([`/voice/${CLIP_ID}.mp3`])
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('uses the device voice with the line text when there is no file', () => {
    m.say(OTHER_ID)
    expect(FakeAudio.instances).toHaveLength(0)
    expect(spoken()).toEqual([firstSentence(OTHER_ID)])
  })

  it('reuses one audio element', async () => {
    clips.add(CLIP_ID)
    clips.add(OTHER_ID)
    m.say(CLIP_ID)
    await flush()
    m.say(OTHER_ID)
    await flush()
    expect(FakeAudio.instances).toHaveLength(1)
    expect(audioEl().playCalls).toHaveLength(2)
  })

  it('plays quiz texts and lines given as plain text', async () => {
    const q = QUIZ_BANK[0]
    clips.add(`quiz.${q.id}.hint`)
    clips.add(CLIP_ID)
    m.sayText(q.hint)
    await flush()
    m.sayText(LINES[CLIP_ID])
    await flush()
    expect(audioEl().playCalls).toEqual([
      `/voice/quiz.${q.id}.hint.mp3`,
      `/voice/${CLIP_ID}.mp3`,
    ])
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('reads other plain text with the device voice', () => {
    clips.add(CLIP_ID)
    m.sayText('3 + 4')
    expect(fetchClip).not.toHaveBeenCalled()
    expect(synth.speak).toHaveBeenCalled()
  })

  it('fetches each file once, then plays it at once', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    await flush()
    m.say(CLIP_ID)
    expect(audioEl().playCalls).toHaveLength(2)
    expect(fetchClip).toHaveBeenCalledTimes(1)
  })

  it('reads the text when the file is missing or cannot be fetched', async () => {
    clips.add(CLIP_ID)
    fetchClip.mockResolvedValueOnce({
      ok: false,
      status: 404,
      blob: async () => ({ url: '' }),
    })
    m.say(CLIP_ID)
    expect(m.isSpeaking()).toBe(true)
    await flush()
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
    synth.speak.mockClear()
    fetchClip.mockRejectedValueOnce(new TypeError('offline'))
    m.say(CLIP_ID)
    await flush()
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
  })

  it('reads the text once when the file is too slow', async () => {
    clips.add(CLIP_ID)
    let arrive!: (r: FakeResponse) => void
    fetchClip.mockReturnValueOnce(new Promise((r) => (arrive = r)))
    m.say(CLIP_ID)
    await vi.advanceTimersByTimeAsync(3000)
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
    arrive({ ok: true, status: 200, blob: async () => ({ url: 'late' }) })
    await flush()
    expect(audioEl().playCalls).toEqual([])
  })

  it('never starts a clip that was stopped while loading', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    m.stopVoice()
    await vi.advanceTimersByTimeAsync(5000)
    expect(audioEl().playCalls).toEqual([])
    expect(synth.speak).not.toHaveBeenCalled()
    expect(m.isSpeaking()).toBe(false)
  })

  it('lineText returns the line', () => {
    expect(m.lineText('boss.half')).toBe(LINES['boss.half'])
  })
})

describe('clip fallback', () => {
  beforeEach(() => {
    clips.add(CLIP_ID)
  })

  async function startPending() {
    m.say(CLIP_ID)
    await flush()
    const a = audioEl()
    a.autoResolve = false
    m.say(CLIP_ID)
    return a
  }

  it('falls back to device speech when play() rejects', async () => {
    const a = await startPending()
    a.pending[0].reject(new Error('boom'))
    await flush()
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
  })

  it('falls back on a media error event', async () => {
    m.say(CLIP_ID)
    await flush()
    audioEl().onerror?.()
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
  })

  it('falls back on NotAllowedError', async () => {
    const a = await startPending()
    a.pending[0].reject(rejection('NotAllowedError'))
    await flush()
    expect(spoken()).toEqual([firstSentence(CLIP_ID)])
  })

  it('does not fall back on AbortError', async () => {
    const a = await startPending()
    a.pending[0].reject(rejection('AbortError'))
    await flush()
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('clip and fallback are never both heard', async () => {
    m.say(CLIP_ID)
    await flush()
    const a = audioEl()
    const onerror = a.onerror
    onerror?.()
    onerror?.()
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(a.pause).toHaveBeenCalled()
  })

  it('a late failure from an interrupted line does not speak', async () => {
    const a = await startPending()
    const first = a.pending[0]
    m.say(OTHER_ID) // newer line, device speech
    synth.speak.mockClear()
    first.reject(new Error('late'))
    await flush()
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('a late error event from an old clip is ignored', async () => {
    m.say(CLIP_ID)
    await flush()
    const oldOnError = audioEl().onerror
    m.say(OTHER_ID)
    synth.speak.mockClear()
    oldOnError?.()
    expect(synth.speak).not.toHaveBeenCalled()
  })
})

describe('one voice at a time', () => {
  it('a device line stops a playing clip', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    await flush()
    synth.cancel.mockClear()
    m.say(OTHER_ID)
    expect(audioEl().pause).toHaveBeenCalled()
    expect(synth.cancel).toHaveBeenCalled()
  })

  it('a clip stops device speech', () => {
    clips.add(CLIP_ID)
    m.say(OTHER_ID)
    synth.cancel.mockClear()
    m.say(CLIP_ID)
    expect(synth.cancel).toHaveBeenCalled()
  })

  it('sayText cancels earlier speech', () => {
    m.sayText('Ett')
    synth.cancel.mockClear()
    m.sayText('Två')
    expect(synth.cancel).toHaveBeenCalled()
  })

  it('stopVoice stops everything, including later sentences', () => {
    m.sayText('Första. Andra.')
    m.stopVoice()
    lastUtter().onend?.()
    vi.advanceTimersByTime(2000)
    expect(spoken()).toEqual(['Första.'])
  })

  it('a line still waiting for voices is cancelled by a newer one', () => {
    voices = []
    m.say(OTHER_ID) // waits for voices
    expect(synth.speak).not.toHaveBeenCalled()
    m.sayText('Nyare') // waits too, replacing the first
    voices = [voice('Alva')]
    fire('voiceschanged')
    vi.advanceTimersByTime(2000)
    expect(spoken()).toEqual(['Nyare'])
  })

  it('a waiting line is also cancelled by stopVoice', () => {
    voices = []
    m.sayText('Hej')
    m.stopVoice()
    voices = [voice('Alva')]
    fire('voiceschanged')
    vi.advanceTimersByTime(2000)
    expect(synth.speak).not.toHaveBeenCalled()
  })
})

describe('settings', () => {
  it('plays nothing when speech is off', () => {
    clips.add(CLIP_ID)
    store.getState().setSettings({ speechOn: false })
    m.say(CLIP_ID)
    m.say(OTHER_ID)
    m.sayText('Hej')
    m.sayOneOf('praise')
    m.previewVoice(null)
    expect(synth.speak).not.toHaveBeenCalled()
    expect(FakeAudio.instances.every((a) => a.playCalls.length === 0)).toBe(
      true,
    )
  })

  it('turning speech off stops what is playing', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    await flush()
    synth.cancel.mockClear()
    store.getState().setSettings({ speechOn: false })
    expect(audioEl().pause).toHaveBeenCalled()
    expect(synth.cancel).toHaveBeenCalled()
  })

  it('turning speech off stops pending sentences', () => {
    m.sayText('Ett. Två.')
    store.getState().setSettings({ speechOn: false })
    lastUtter().onend?.()
    vi.advanceTimersByTime(2000)
    expect(spoken()).toEqual(['Ett.'])
  })
})

describe('sayOneOf', () => {
  it('never repeats the same line twice in a row', () => {
    for (const group of ['praise', 'puzzle.again', 'puzzle.solved'] as const) {
      let prev = ''
      for (let i = 0; i < 40; i++) {
        synth.speak.mockClear()
        m.sayOneOf(group)
        const text = spoken().join(' ')
        expect(text).not.toBe(prev)
        expect(
          Object.keys(LINES).map((k) => firstSentence(k as LineId)),
        ).toContain(text)
        prev = text
      }
    }
  })

  it('stays within its group', () => {
    const again = (Object.keys(LINES) as LineId[])
      .filter((k) => k.startsWith('puzzle.again.'))
      .map((k) => firstSentence(k))
    for (let i = 0; i < 20; i++) {
      synth.speak.mockClear()
      m.sayOneOf('puzzle.again')
      expect(again).toContain(spoken().join(' '))
    }
  })
})

describe('pickLine', () => {
  it('plays nothing', () => {
    for (const group of ['praise', 'puzzle.again', 'puzzle.solved'] as const)
      m.pickLine(group)
    expect(synth.speak).not.toHaveBeenCalled()
    expect(FakeAudio.instances.every((a) => a.playCalls.length === 0)).toBe(
      true,
    )
  })

  it('returns a line of the group and never the same one twice in a row', () => {
    for (const group of ['praise', 'puzzle.again', 'puzzle.solved'] as const) {
      let prev: string | null = null
      const seen = new Set<string>()
      for (let i = 0; i < 60; i++) {
        const id = m.pickLine(group)
        expect(id.startsWith(`${group}.`)).toBe(true)
        expect(id in LINES).toBe(true)
        expect(id).not.toBe(prev)
        seen.add(id)
        prev = id
      }
      expect(seen.size).toBeGreaterThan(1)
    }
  })
})

describe('device voice ranking', () => {
  const rank = (
    vs: V[],
    o: { online: boolean; chosenUri?: string | null } = { online: true },
  ) =>
    m
      .rankSwedishVoices(vs as unknown as SpeechSynthesisVoice[], o)
      .map((v) => v.name)

  it('keeps only Swedish voices', () => {
    expect(
      rank([
        voice('A', true, 'en-US'),
        voice('B', true, 'sv'),
        voice('C', true, 'sv_SE'),
        voice('D', true, 'sv-FI'),
        voice('E', true, 'svx'),
        voice('F', true, 'nb-NO'),
      ]),
    ).toEqual(['B', 'C', 'D'])
  })

  it('prefers natural/neural/premium/enhanced, then google/siri, then others', () => {
    expect(
      rank([
        voice('Plain'),
        voice('Google svenska'),
        voice('Alva (Förbättrad)'),
        voice('Siri'),
        voice('Microsoft Sofie Online (Natural)'),
        voice('X Premium'),
        voice('Y Neural'),
        voice('Z Enhanced'),
      ]),
    ).toEqual([
      'Alva (Förbättrad)',
      'Microsoft Sofie Online (Natural)',
      'X Premium',
      'Y Neural',
      'Z Enhanced',
      'Google svenska',
      'Siri',
      'Plain',
    ])
  })

  it('puts Microsoft Bengt and eSpeak last', () => {
    expect(
      rank([voice('Microsoft Bengt'), voice('eSpeak Swedish'), voice('Plain')]),
    ).toEqual(['Plain', 'Microsoft Bengt', 'eSpeak Swedish'])
  })

  it('a chosen voice wins when available', () => {
    const vs = [voice('Alva (Premium)'), voice('Plain')]
    expect(rank(vs, { online: true, chosenUri: 'uri:Plain' })[0]).toBe('Plain')
  })

  it('a missing chosen voice falls back to the automatic order', () => {
    const vs = [voice('Plain'), voice('Alva (Premium)')]
    expect(rank(vs, { online: true, chosenUri: 'uri:gone' })[0]).toBe(
      'Alva (Premium)',
    )
  })

  it('offline: local voices always come before online ones', () => {
    const vs = [
      voice('Sofie (Natural)', false),
      voice('Plain', true),
      voice('Bengt', true),
    ]
    expect(rank(vs, { online: false })).toEqual([
      'Plain',
      'Bengt',
      'Sofie (Natural)',
    ])
    expect(
      rank(vs, { online: false, chosenUri: 'uri:Sofie (Natural)' })[0],
    ).toBe('Plain')
  })

  it('online: equally good voices prefer the local one', () => {
    expect(rank([voice('A', false), voice('B', true)])).toEqual(['B', 'A'])
    expect(rank([voice('A Natural', false), voice('B', true)])).toEqual([
      'A Natural',
      'B',
    ])
  })

  it('listSwedishVoices lists best first with local flag', () => {
    voices = [
      voice('Plain', false),
      voice('Alva (Premium)', true),
      voice('E', true, 'en-US'),
    ]
    expect(m.listSwedishVoices()).toEqual([
      { uri: 'uri:Alva (Premium)', name: 'Alva (Premium)', local: true },
      { uri: 'uri:Plain', name: 'Plain', local: false },
    ])
  })

  it('speech uses the chosen voice from settings', () => {
    voices = [voice('Alva (Premium)'), voice('Plain')]
    store.getState().setSettings({ voiceUri: 'uri:Plain' })
    m.sayText('Hej')
    expect((lastUtter().voice as V).name).toBe('Plain')
  })

  it('offline speech picks a local voice over an online one', () => {
    setOnline(false)
    voices = [voice('Sofie (Natural)', false), voice('Plain', true)]
    m.sayText('Hej')
    expect((lastUtter().voice as V).name).toBe('Plain')
  })

  it('stays silent with only non-Swedish voices', () => {
    voices = [voice('Zira', true, 'en-US')]
    m.sayText('Hej')
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('with an empty list (after waiting) uses sv-SE without a voice', async () => {
    voices = []
    m.sayText('Hej')
    expect(synth.speak).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1100)
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(lastUtter().lang).toBe('sv-SE')
    expect(lastUtter().voice).toBeNull()
  })

  it('waits for voiceschanged and then speaks with the loaded voice', () => {
    voices = []
    m.sayText('Hej')
    voices = [voice('Alva')]
    fire('voiceschanged')
    expect(spoken()).toEqual(['Hej'])
    expect((lastUtter().voice as V).name).toBe('Alva')
  })

  it('uses rate 0.92 and pitch 1.05', () => {
    m.sayText('Hej')
    expect(lastUtter().rate).toBeCloseTo(0.92)
    expect(lastUtter().pitch).toBeCloseTo(1.05)
  })

  it('previewVoice speaks a sample with the given voice', () => {
    voices = [voice('Alva (Premium)'), voice('Plain')]
    m.previewVoice('uri:Plain')
    expect((lastUtter().voice as V).name).toBe('Plain')
    m.previewVoice(null)
    expect((lastUtter().voice as V).name).toBe('Alva (Premium)')
  })

  it('previewVoice(null) ignores the voice chosen in settings', () => {
    voices = [voice('Alva (Premium)'), voice('Plain')]
    store.getState().setSettings({ voiceUri: 'uri:Plain' })
    m.previewVoice(null)
    expect((lastUtter().voice as V).name).toBe('Alva (Premium)')
    m.sayText('Hej')
    expect((lastUtter().voice as V).name).toBe('Plain')
  })

  it('onVoicesChanged subscribes and unsubscribes', () => {
    const cb = vi.fn()
    const off = m.onVoicesChanged(cb)
    fire('voiceschanged')
    expect(cb).toHaveBeenCalledTimes(1)
    off()
    fire('voiceschanged')
    expect(cb).toHaveBeenCalledTimes(1)
  })
})

describe('online to local retry', () => {
  it('retries once with the best local voice when an online voice fails', () => {
    voices = [voice('Sofie (Natural)', false), voice('Plain', true)]
    m.sayText('Hej')
    const first = lastUtter()
    expect((first.voice as V).name).toBe('Sofie (Natural)')
    first.onerror?.({ error: 'network' })
    expect(synth.speak).toHaveBeenCalledTimes(2)
    expect((lastUtter().voice as V).name).toBe('Plain')
    lastUtter().onerror?.({ error: 'network' })
    expect(synth.speak).toHaveBeenCalledTimes(2)
  })

  it('does not retry on interruption', () => {
    voices = [voice('Sofie (Natural)', false), voice('Plain', true)]
    m.sayText('Hej')
    lastUtter().onerror?.({ error: 'interrupted' })
    expect(synth.speak).toHaveBeenCalledTimes(1)
  })

  it('does not retry when the failing voice is local', () => {
    voices = [voice('Plain', true)]
    m.sayText('Hej')
    lastUtter().onerror?.({ error: 'synthesis-failed' })
    expect(synth.speak).toHaveBeenCalledTimes(1)
  })

  it('does not retry for an older, replaced request', () => {
    voices = [voice('Sofie (Natural)', false), voice('Plain', true)]
    m.sayText('Hej')
    const first = lastUtter()
    m.sayText('Nytt')
    first.onerror?.({ error: 'network' })
    expect(spoken()).toEqual(['Hej', 'Nytt'])
  })
})

describe('sentences', () => {
  it('splits into sentences', () => {
    expect(m.splitSentences('Hej! Vem är det? Jag heter Alva.')).toEqual([
      'Hej!',
      'Vem är det?',
      'Jag heter Alva.',
    ])
    expect(m.splitSentences('Ingen punkt')).toEqual(['Ingen punkt'])
    expect(m.splitSentences('  ')).toEqual([])
    expect(m.splitSentences('Pi är 3.14 ungefär. Klart.')).toEqual([
      'Pi är 3.14 ungefär.',
      'Klart.',
    ])
  })

  it('speaks sentences in order with a pause, within one request', () => {
    m.sayText('Ett. Två. Tre.')
    expect(spoken()).toEqual(['Ett.'])
    lastUtter().onend?.()
    expect(spoken()).toEqual(['Ett.'])
    vi.advanceTimersByTime(500)
    expect(spoken()).toEqual(['Ett.', 'Två.'])
    lastUtter().onend?.()
    vi.advanceTimersByTime(500)
    expect(spoken()).toEqual(['Ett.', 'Två.', 'Tre.'])
  })

  it('a newer request stops the older one from continuing', () => {
    m.sayText('Ett. Två.')
    const first = lastUtter()
    m.sayText('Nytt.')
    first.onend?.()
    vi.advanceTimersByTime(1000)
    expect(spoken()).toEqual(['Ett.', 'Nytt.'])
  })
})

describe('unlockVoice', () => {
  it('plays a muted silent clip on the shared element, once', async () => {
    m.unlockVoice()
    const a = audioEl()
    expect(a.muted).toBe(true)
    expect(a.src.startsWith('data:audio/')).toBe(true)
    await flush()
    expect(a.muted).toBe(false)
    m.unlockVoice()
    expect(a.playCalls).toHaveLength(1)
  })

  it('does not interrupt a line that is playing', async () => {
    clips.add(CLIP_ID)
    m.say(CLIP_ID)
    await flush()
    const a = audioEl()
    m.unlockVoice()
    expect(a.src).toBe(`/voice/${CLIP_ID}.mp3`)
    expect(a.muted).toBe(false)
    expect(a.playCalls).toHaveLength(1)
  })

  it('can be retried after a failed attempt', async () => {
    FakeAudio.rejectAll = true
    m.unlockVoice()
    await flush()
    FakeAudio.rejectAll = false
    m.unlockVoice()
    await flush()
    expect(audioEl().playCalls).toHaveLength(2)
    m.unlockVoice()
    expect(audioEl().playCalls).toHaveLength(2)
  })
})

describe('choreLineId', () => {
  it('maps every library title to both lines', () => {
    for (const c of CHORE_LIBRARY) {
      expect(m.choreLineId(c.title, 'how')).toBe(`chore.${c.id}.how`)
      expect(m.choreLineId(`  ${c.title} `, 'done')).toBe(`chore.${c.id}.done`)
    }
  })

  it('returns null for a renamed or unknown chore', () => {
    expect(m.choreLineId('Bädda sängen ordentligt', 'how')).toBeNull()
    expect(m.choreLineId('', 'done')).toBeNull()
  })

  it('every library chore has both lines in LINES', () => {
    for (const c of CHORE_LIBRARY) {
      expect(LINES).toHaveProperty([`chore.${c.id}.how`])
      expect(LINES).toHaveProperty([`chore.${c.id}.done`])
    }
  })
})

describe('petLineId', () => {
  const stages: Stage[] = [0, 1, 2, 3, 4]
  const moods: Mood[] = ['happy', 'hungry', 'sleeping']
  it('covers every stage x mood x hasTreats with a real line', () => {
    for (const stage of stages)
      for (const mood of moods)
        for (const hasTreats of [true, false]) {
          const id = m.petLineId({ stage, mood, hasTreats })
          if (stage === 0) {
            expect(id).toBe(hasTreats ? 'pet.egg.treats' : 'pet.egg.empty')
          } else if (mood === 'happy') {
            expect(id).toBe('pet.happy')
          } else {
            const suffix = hasTreats ? 'treats' : 'empty'
            expect(id).toBe(`pet.${mood}.${suffix}`)
          }
          expect(Object.keys(LINES)).toContain(id)
        }
  })
})

describe('the script', () => {
  it('no line contains digits', () => {
    for (const text of Object.values(LINES)) expect(text).not.toMatch(/\d/)
  })

  it('has no duplicate texts', () => {
    const texts = Object.values(LINES)
    expect(new Set(texts).size).toBe(texts.length)
  })
})
