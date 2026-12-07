import { isSpeechAvailable, speak } from './speech'
import { useGameStore } from './store'
import { stopVoice } from './voice'

class FakeUtterance {
  lang = ''
  rate = 1
  pitch = 1
  voice: unknown = null
  text: string
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

const svVoice = {
  lang: 'sv-SE',
  name: 'Alva',
  voiceURI: 'alva',
  localService: true,
}
const synth = {
  cancel: vi.fn(),
  speak: vi.fn(),
  getVoices: vi.fn(() => [
    { lang: 'en-US', name: 'Zira', voiceURI: 'zira', localService: true },
    svVoice,
  ]),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}

beforeEach(() => {
  useGameStore.getState().resetAll()
  synth.cancel.mockClear()
  synth.speak.mockClear()
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  vi.stubGlobal('speechSynthesis', synth)
})

afterEach(() => {
  stopVoice()
  vi.unstubAllGlobals()
})

describe('speech', () => {
  it('speaks Swedish with the Swedish voice, cancelling first', () => {
    expect(isSpeechAvailable()).toBe(true)
    speak('Hej')
    expect(synth.cancel).toHaveBeenCalled()
    const u = synth.speak.mock.calls[0][0] as FakeUtterance
    expect(u.text).toBe('Hej')
    expect(u.lang).toBe('sv-SE')
    expect(u.rate).toBeCloseTo(0.92)
    expect(u.pitch).toBeCloseTo(1.05)
    expect(u.voice).toBe(svVoice)
  })

  it('no-ops when speech is turned off', () => {
    useGameStore.getState().setSettings({ speechOn: false })
    speak('Hej')
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('no-ops without throwing when unavailable', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', undefined)
    Reflect.deleteProperty(window, 'speechSynthesis')
    expect(isSpeechAvailable()).toBe(false)
    expect(() => speak('Hej')).not.toThrow()
  })
})
