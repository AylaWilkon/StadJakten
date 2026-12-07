import { useSyncExternalStore } from 'react'

export type InstallState = 'installed' | 'ready' | 'ios' | 'insecure' | 'manual'

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installedFlag = false
let listening = false
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((l) => l())
}

export function startInstallListener() {
  if (listening || typeof window === 'undefined') return
  listening = true
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    installedFlag = true
    emit()
  })
}

function isStandalone(): boolean {
  if (installedFlag) return true
  if (typeof window === 'undefined') return false
  try {
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches
    ) {
      return true
    }
  } catch {
    // ignore
  }
  return (navigator as unknown as { standalone?: boolean }).standalone === true
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return true
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
}

export function getInstallState(): InstallState {
  if (isStandalone()) return 'installed'
  if (deferred) return 'ready'
  if (isIos()) return 'ios'
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'insecure'
  }
  return 'manual'
}

export function subscribeInstall(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export async function promptInstall(): Promise<InstallOutcome> {
  const event = deferred
  if (!event) return 'unavailable'
  // The event can only be used once.
  deferred = null
  emit()
  try {
    await event.prompt()
    const choice = await event.userChoice
    return choice.outcome
  } catch {
    return 'unavailable'
  }
}

export function useInstall(): InstallState {
  return useSyncExternalStore(
    subscribeInstall,
    getInstallState,
    getInstallState,
  )
}

/** Test helper: forget everything captured so far. */
export function resetInstallForTests() {
  deferred = null
  installedFlag = false
}
