import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  getInstallState,
  promptInstall,
  resetInstallForTests,
  startInstallListener,
} from './install'

const ORIGINALS = {
  matchMedia: window.matchMedia,
  userAgent: navigator.userAgent,
  platform: navigator.platform,
  maxTouchPoints: navigator.maxTouchPoints,
}

function define(target: object, key: string, value: unknown) {
  Object.defineProperty(target, key, {
    value,
    configurable: true,
    writable: true,
  })
}

function setEnv(opts: {
  standalone?: boolean
  ua?: string
  platform?: string
  touch?: number
  secure?: boolean
}) {
  define(
    window,
    'matchMedia',
    vi.fn(() => ({ matches: opts.standalone ?? false })),
  )
  define(navigator, 'userAgent', opts.ua ?? 'Mozilla/5.0 (X11; Linux x86_64)')
  define(navigator, 'platform', opts.platform ?? 'Linux x86_64')
  define(navigator, 'maxTouchPoints', opts.touch ?? 0)
  define(window, 'isSecureContext', opts.secure ?? true)
}

function fakePromptEvent(outcome: 'accepted' | 'dismissed') {
  const e = new Event('beforeinstallprompt', { cancelable: true })
  const prompt = vi.fn(() => Promise.resolve())
  Object.assign(e, { prompt, userChoice: Promise.resolve({ outcome }) })
  return { e, prompt }
}

beforeAll(() => {
  startInstallListener()
  startInstallListener()
})

beforeEach(() => {
  resetInstallForTests()
  setEnv({})
})

afterEach(() => {
  define(window, 'matchMedia', ORIGINALS.matchMedia)
  define(navigator, 'userAgent', ORIGINALS.userAgent)
  define(navigator, 'platform', ORIGINALS.platform)
  define(navigator, 'maxTouchPoints', ORIGINALS.maxTouchPoints)
  define(window, 'isSecureContext', true)
  define(navigator, 'standalone', undefined)
})

describe('install state', () => {
  it('is manual by default', () => {
    expect(getInstallState()).toBe('manual')
  })

  it('is installed in standalone display mode', () => {
    setEnv({ standalone: true })
    expect(getInstallState()).toBe('installed')
  })

  it('is installed when iOS reports navigator.standalone', () => {
    define(navigator, 'standalone', true)
    expect(getInstallState()).toBe('installed')
  })

  it('survives a missing matchMedia', () => {
    define(window, 'matchMedia', undefined)
    expect(getInstallState()).toBe('manual')
  })

  it('is ios for iPhone and iPad user agents', () => {
    setEnv({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' })
    expect(getInstallState()).toBe('ios')
  })

  it('is ios for iPadOS pretending to be a Mac', () => {
    setEnv({ platform: 'MacIntel', touch: 5 })
    expect(getInstallState()).toBe('ios')
  })

  it('is not ios for a real Mac without touch', () => {
    setEnv({ platform: 'MacIntel', touch: 0 })
    expect(getInstallState()).toBe('manual')
  })

  it('is insecure over plain http', () => {
    setEnv({ secure: false })
    expect(getInstallState()).toBe('insecure')
  })

  it('lets ios win over insecure', () => {
    setEnv({ ua: 'Mozilla/5.0 (iPad; CPU OS 17_0)', secure: false })
    expect(getInstallState()).toBe('ios')
  })

  it('is ready once beforeinstallprompt has been captured', () => {
    const { e } = fakePromptEvent('accepted')
    window.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(true)
    expect(getInstallState()).toBe('ready')
  })

  it('becomes installed on appinstalled', () => {
    window.dispatchEvent(fakePromptEvent('accepted').e)
    window.dispatchEvent(new Event('appinstalled'))
    expect(getInstallState()).toBe('installed')
  })
})

describe('promptInstall', () => {
  it('is unavailable without a captured event', async () => {
    expect(await promptInstall()).toBe('unavailable')
  })

  it('returns the outcome and consumes the event', async () => {
    const { e, prompt } = fakePromptEvent('dismissed')
    window.dispatchEvent(e)
    expect(await promptInstall()).toBe('dismissed')
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(getInstallState()).toBe('manual')
    expect(await promptInstall()).toBe('unavailable')
  })

  it('reports accepted', async () => {
    window.dispatchEvent(fakePromptEvent('accepted').e)
    expect(await promptInstall()).toBe('accepted')
  })
})
