import { useGameStore } from '../store'
import { CHORE_LIBRARY } from '../game/choreLibrary'
import type { Mood, Stage } from '../types'
import { clipKeyFor } from './clips'
import { LINES, type LineId } from './lines'
import { VOICE_CLIPS } from './manifest'

/**
 * The one voice of the game.
 * - Texts with an audio file play that clip; everything else (and any failing
 *   or slow clip) is read by the best Swedish device voice.
 * - Only one thing is heard at a time: every call cancels what came before,
 *   and a request token stops late callbacks of older requests.
 */

export type LineGroup = 'praise' | 'puzzle.again' | 'puzzle.solved'

const RATE = 0.92
const PITCH = 1.05
const SENTENCE_PAUSE_MS = 280
const VOICES_WAIT_MS = 1000
const CLIP_WAIT_MS = 3000
const PREVIEW_TEXT = 'Hej! Så här låter jag. Ska vi städa tillsammans?'

// ---------------------------------------------------------------- state

let token = 0
let audio: HTMLAudioElement | null = null
let clipActive = false
let unlocked = false
let unlockPending = false
let currentUtterance: SpeechSynthesisUtterance | null = null
let cancelPending: (() => void) | null = null
let voicesSettled = false
const lastInGroup = new Map<string, LineId>()
/** Clips heard since the app started, as object URLs. */
const clipUrls = new Map<string, string>()

// ---------------------------------------------------------------- helpers

export function isSpeechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

function errorName(err: unknown): string {
  return typeof err === 'object' && err !== null && 'name' in err
    ? String((err as { name: unknown }).name)
    : ''
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

function speechOn(): boolean {
  return useGameStore.getState().settings.speechOn
}

function getAudio(): HTMLAudioElement | null {
  if (audio) return audio
  try {
    if (typeof Audio === 'undefined') return null
    audio = new Audio()
    audio.preload = 'auto'
    return audio
  } catch {
    return null
  }
}

function clearAudioHandlers(a: HTMLAudioElement): void {
  a.onended = null
  a.onerror = null
}

/** Stops everything and returns a fresh token for the next request. */
function begin(): number {
  token += 1
  clipActive = false
  try {
    cancelPending?.()
  } catch {
    // ignore
  }
  cancelPending = null
  currentUtterance = null
  if (audio) {
    clearAudioHandlers(audio)
    try {
      audio.pause()
    } catch {
      // ignore
    }
  }
  if (isSpeechAvailable()) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      // ignore
    }
  }
  return token
}

/** True while a clip or a device-voice sentence is being played. */
export function isSpeaking(): boolean {
  return clipActive || currentUtterance !== null
}

export function stopVoice(): void {
  begin()
}

// ---------------------------------------------------------------- voices

function isSwedish(lang: string | undefined): boolean {
  const l = (lang ?? '').toLowerCase()
  return l === 'sv' || l.startsWith('sv-') || l.startsWith('sv_')
}

function qualityTier(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase()
  if (name.includes('bengt') || name.includes('espeak')) return 3
  if (/natural|neural|premium|enhanced|förbättrad/.test(name)) return 0
  if (name.includes('google') || name.includes('siri')) return 1
  return 2
}

export function rankSwedishVoices(
  voices: readonly SpeechSynthesisVoice[],
  opts: { online: boolean; chosenUri?: string | null },
): SpeechSynthesisVoice[] {
  const swedish = voices.filter((v) => isSwedish(v.lang))
  const keyed = swedish.map((v, index) => ({
    v,
    index,
    chosen: opts.chosenUri != null && v.voiceURI === opts.chosenUri ? 0 : 1,
    tier: qualityTier(v),
    local: v.localService ? 0 : 1,
  }))
  keyed.sort((a, b) => {
    if (!opts.online && a.local !== b.local) return a.local - b.local
    if (a.chosen !== b.chosen) return a.chosen - b.chosen
    if (a.tier !== b.tier) return a.tier - b.tier
    if (a.local !== b.local) return a.local - b.local
    return a.index - b.index
  })
  return keyed.map((k) => k.v)
}

function readVoices(): SpeechSynthesisVoice[] {
  try {
    return window.speechSynthesis.getVoices()
  } catch {
    return []
  }
}

export function listSwedishVoices(): {
  uri: string
  name: string
  local: boolean
}[] {
  if (!isSpeechAvailable()) return []
  return rankSwedishVoices(readVoices(), { online: isOnline() }).map((v) => ({
    uri: v.voiceURI,
    name: v.name,
    local: v.localService,
  }))
}

export function onVoicesChanged(cb: () => void): () => void {
  if (!isSpeechAvailable()) return () => {}
  const synth = window.speechSynthesis
  try {
    synth.addEventListener('voiceschanged', cb)
  } catch {
    return () => {}
  }
  return () => {
    try {
      synth.removeEventListener('voiceschanged', cb)
    } catch {
      // ignore
    }
  }
}

/** Calls cb with the voice list, waiting up to ~1s if it is still empty. */
function whenVoicesReady(
  t: number,
  cb: (voices: SpeechSynthesisVoice[]) => void,
): void {
  const first = readVoices()
  if (first.length > 0 || voicesSettled) {
    cb(first)
    return
  }
  const synth = window.speechSynthesis
  let done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const finish = () => {
    if (done) return
    done = true
    clearTimeout(timer)
    try {
      synth.removeEventListener('voiceschanged', finish)
    } catch {
      // ignore
    }
    if (cancelPending === cancel) cancelPending = null
    if (t !== token) return
    const voices = readVoices()
    voicesSettled = true
    cb(voices)
  }
  const cancel = () => {
    if (done) return
    done = true
    clearTimeout(timer)
    try {
      synth.removeEventListener('voiceschanged', finish)
    } catch {
      // ignore
    }
  }
  cancelPending = cancel
  try {
    synth.addEventListener('voiceschanged', finish)
  } catch {
    // ignore
  }
  timer = setTimeout(finish, VOICES_WAIT_MS)
}

// ---------------------------------------------------------------- device speech

export function splitSentences(text: string): string[] {
  const parts = text.match(/[^]+?(?:[.!?…]+(?=\s|$)|$)/g) ?? []
  return parts.map((p) => p.trim()).filter((p) => p.length > 0)
}

function speakOnDevice(
  text: string,
  t: number,
  // undefined = the voice from settings, null = automatic
  overrideUri?: string | null,
): void {
  if (t !== token || !isSpeechAvailable()) return
  const chunks = splitSentences(text)
  if (chunks.length === 0) return
  whenVoicesReady(t, (voices) => {
    if (t !== token) return
    const chosenUri =
      overrideUri === undefined
        ? useGameStore.getState().settings.voiceUri
        : overrideUri
    const ranked = rankSwedishVoices(voices, { online: isOnline(), chosenUri })
    let voice: SpeechSynthesisVoice | null = null
    if (voices.length > 0) {
      // Never read Swedish with a non-Swedish voice.
      if (ranked.length === 0) return
      voice = ranked[0]
    }
    const localFallback = ranked.find((v) => v.localService) ?? null
    speakChunk(chunks, 0, t, voice, localFallback)
  })
}

function speakChunk(
  chunks: string[],
  i: number,
  t: number,
  voice: SpeechSynthesisVoice | null,
  retryVoice: SpeechSynthesisVoice | null,
): void {
  if (t !== token) return
  if (i >= chunks.length) {
    currentUtterance = null
    return
  }
  try {
    const u = new SpeechSynthesisUtterance(chunks[i])
    u.lang = voice?.lang || 'sv-SE'
    u.rate = RATE
    u.pitch = PITCH
    if (voice) u.voice = voice
    u.onend = () => {
      if (t !== token) return
      if (i + 1 >= chunks.length) {
        currentUtterance = null
        return
      }
      const timer = setTimeout(() => {
        if (cancelPending === cancelTimer) cancelPending = null
        speakChunk(chunks, i + 1, t, voice, retryVoice)
      }, SENTENCE_PAUSE_MS)
      const cancelTimer = () => clearTimeout(timer)
      cancelPending = cancelTimer
    }
    u.onerror = (e) => {
      if (t !== token) return
      const reason = (e as { error?: string } | undefined)?.error
      if (reason === 'interrupted' || reason === 'canceled') return
      currentUtterance = null
      if (voice && !voice.localService && retryVoice && retryVoice !== voice) {
        speakChunk(chunks, i, t, retryVoice, null)
      }
    }
    currentUtterance = u
    window.speechSynthesis.speak(u)
  } catch {
    // speech is a nicety; never throw
  }
}

// ---------------------------------------------------------------- clips

function silentClipUri(): string {
  // A tiny 8-bit mono WAV with a few silent samples.
  const bytes: number[] = []
  const str = (s: string) => {
    for (const c of s) bytes.push(c.charCodeAt(0))
  }
  const u32 = (n: number) =>
    bytes.push(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255)
  const u16 = (n: number) => bytes.push(n & 255, (n >> 8) & 255)
  const samples = 800
  str('RIFF')
  u32(36 + samples)
  str('WAVEfmt ')
  u32(16)
  u16(1)
  u16(1)
  u32(8000)
  u32(8000)
  u16(1)
  u16(8)
  str('data')
  u32(samples)
  for (let i = 0; i < samples; i++) bytes.push(128)
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`
}

export function unlockVoice(): void {
  try {
    if (unlocked || unlockPending || clipActive) return
    const a = getAudio()
    if (!a || !a.paused) return
    unlockPending = true
    a.muted = true
    a.src = silentClipUri()
    const done = (ok: boolean) => {
      unlockPending = false
      if (ok) unlocked = true
      if (!clipActive) a.muted = false
    }
    const p = a.play()
    if (p && typeof p.then === 'function') {
      p.then(
        () => done(true),
        () => done(false),
      )
    } else {
      done(true)
    }
  } catch {
    unlockPending = false
  }
}

/**
 * Fetches the whole file. Safari asks for media in pieces, and the offline
 * cache can't answer that, so the audio element can't load the file itself.
 */
async function loadClip(key: string): Promise<string> {
  const res = await fetch(`${import.meta.env.BASE_URL}voice/${key}.mp3`)
  if (!res.ok) throw new Error(`clip ${res.status}`)
  const url = URL.createObjectURL(await res.blob())
  clipUrls.set(key, url)
  return url
}

function playClip(key: string, text: string, t: number): void {
  const a = getAudio()
  if (!a) {
    speakOnDevice(text, t)
    return
  }
  let settled = false
  let waiting: number | undefined
  const fail = (err: unknown) => {
    if (settled || t !== token) return
    settled = true
    clipActive = false
    window.clearTimeout(waiting)
    clearAudioHandlers(a)
    if (errorName(err) === 'AbortError') return
    try {
      a.pause()
    } catch {
      // ignore
    }
    speakOnDevice(text, t)
  }
  const start = (url: string) => {
    if (settled || t !== token) return
    window.clearTimeout(waiting)
    try {
      a.muted = false
      a.onended = () => {
        if (t !== token) return
        settled = true
        clipActive = false
      }
      a.onerror = () => fail(a.error ?? new Error('clip error'))
      a.src = url
      try {
        a.currentTime = 0
      } catch {
        // ignore
      }
      const p = a.play()
      if (p && typeof p.catch === 'function') p.catch(fail)
    } catch (err) {
      fail(err)
    }
  }
  clipActive = true
  const known = clipUrls.get(key)
  if (known) {
    start(known)
    return
  }
  waiting = window.setTimeout(() => fail(new Error('slow clip')), CLIP_WAIT_MS)
  cancelPending = () => window.clearTimeout(waiting)
  loadClip(key).then(start, () => fail(new Error('clip not loaded')))
}

/** The clip for this key if it has one, otherwise the device voice. */
function speak(key: string, text: string, t: number): void {
  if (VOICE_CLIPS.has(key)) playClip(key, text, t)
  else speakOnDevice(text, t)
}

// ---------------------------------------------------------------- public API

export function say(id: LineId): void {
  try {
    const t = begin()
    if (!speechOn() || !(id in LINES)) return
    speak(id, LINES[id], t)
  } catch {
    // never throw
  }
}

/**
 * Picks a line of the group at random, never the same one twice in a row.
 * Plays nothing: the caller decides when (and if) it is spoken.
 */
export function pickLine(group: LineGroup): LineId {
  const ids = (Object.keys(LINES) as LineId[]).filter((k) =>
    k.startsWith(`${group}.`),
  )
  const last = lastInGroup.get(group)
  const options = ids.length > 1 ? ids.filter((x) => x !== last) : ids
  const id = options[Math.floor(Math.random() * options.length)]
  lastInGroup.set(group, id)
  return id
}

export function sayOneOf(group: LineGroup): void {
  try {
    say(pickLine(group))
  } catch {
    // never throw
  }
}

export function sayText(text: string): void {
  try {
    const t = begin()
    if (!speechOn()) return
    speak(clipKeyFor(text), text, t)
  } catch {
    // never throw
  }
}

export function previewVoice(uri: string | null): void {
  try {
    const t = begin()
    if (!speechOn()) return
    speakOnDevice(PREVIEW_TEXT, t, uri)
  } catch {
    // never throw
  }
}

export function lineText(id: LineId): string {
  return LINES[id]
}

export function choreLineId(
  title: string,
  kind: 'how' | 'done',
): LineId | null {
  const wanted = title.trim()
  const template = CHORE_LIBRARY.find((c) => c.title === wanted)
  if (!template) return null
  const id = `chore.${template.id}.${kind}`
  return id in LINES ? (id as LineId) : null
}

export function petLineId(a: {
  stage: Stage
  mood: Mood
  hasTreats: boolean
}): LineId {
  if (a.stage === 0) return a.hasTreats ? 'pet.egg.treats' : 'pet.egg.empty'
  if (a.mood === 'happy') return 'pet.happy'
  const suffix = a.hasTreats ? 'treats' : 'empty'
  return a.mood === 'hungry' ? `pet.hungry.${suffix}` : `pet.sleeping.${suffix}`
}

// Turning speech off stops whatever is playing.
useGameStore.subscribe((state, prev) => {
  if (prev.settings.speechOn && !state.settings.speechOn) stopVoice()
})
