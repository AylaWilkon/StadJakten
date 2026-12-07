import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGameStore } from '../../lib/store'
import {
  listSwedishVoices,
  onVoicesChanged,
  previewVoice,
  stopVoice,
  unlockVoice,
} from '../../lib/voice'
import { SettingsTab } from './SettingsTab'

vi.mock('../../lib/sound', () => ({
  playSound: vi.fn(),
  playPetSound: vi.fn(),
  unlockAudio: vi.fn(),
}))
vi.mock('../../lib/voice', () => ({
  listSwedishVoices: vi.fn(() => []),
  onVoicesChanged: vi.fn(() => () => {}),
  previewVoice: vi.fn(),
  stopVoice: vi.fn(),
  unlockVoice: vi.fn(),
}))

const VOICES = [
  { uri: 'uri-anna', name: 'Anna', local: true },
  { uri: 'uri-erik', name: 'Erik online', local: false },
]

const radio = (name: string | RegExp) => screen.getByRole('radio', { name })

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(listSwedishVoices).mockReturnValue([])
  vi.mocked(onVoicesChanged).mockReturnValue(() => {})
  useGameStore.getState().resetAll()
  localStorage.clear()
})

describe('voice settings', () => {
  it('explains the section and tells when no Swedish voice exists', () => {
    render(<SettingsTab />)
    expect(screen.getByText('Röst för egna texter')).toBeInTheDocument()
    expect(
      screen.getByText(/Spelets färdiga repliker har sin egen röst/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Den här enheten har ingen svensk röst. Titta efter röster eller talsyntes i enhetens inställningar.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('lists the automatic choice and each voice with its network need', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    render(<SettingsTab />)
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(radio(/Automatiskt \(rekommenderas\)/)).toBeChecked()
    expect(radio(/Anna/)).not.toBeChecked()
    expect(radio(/Anna/)).toHaveAccessibleName(/fungerar utan internet/)
    expect(radio(/Erik online/)).toHaveAccessibleName(/kräver internet/)
  })

  it('saves the chosen voice, and null for automatic', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    render(<SettingsTab />)
    fireEvent.click(radio(/Erik online/))
    expect(useGameStore.getState().settings.voiceUri).toBe('uri-erik')
    expect(radio(/Erik online/)).toBeChecked()
    fireEvent.click(radio(/Automatiskt/))
    expect(useGameStore.getState().settings.voiceUri).toBeNull()
    expect(radio(/Automatiskt/)).toBeChecked()
  })

  it('previews a voice after unlocking audio', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    render(<SettingsTab />)
    fireEvent.click(screen.getByRole('button', { name: 'Provlyssna Anna' }))
    expect(unlockVoice).toHaveBeenCalled()
    expect(previewVoice).toHaveBeenLastCalledWith('uri-anna')
    fireEvent.click(
      screen.getByRole('button', { name: 'Provlyssna automatiska rösten' }),
    )
    expect(previewVoice).toHaveBeenLastCalledWith(null)
    // Previewing does not change the saved voice.
    expect(useGameStore.getState().settings.voiceUri).toBeNull()
  })

  it('updates when the device finds more voices', () => {
    let notify: () => void = () => {}
    vi.mocked(onVoicesChanged).mockImplementation((cb) => {
      notify = cb
      return () => {}
    })
    render(<SettingsTab />)
    expect(screen.queryByRole('radio')).toBeNull()
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    act(() => notify())
    expect(radio(/Anna/)).toBeInTheDocument()
  })

  it('says the automatic voice is used when the saved one is missing', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    useGameStore.getState().setSettings({ voiceUri: 'uri-borta' })
    render(<SettingsTab />)
    expect(
      screen.getByText(/finns inte på den här enheten/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/automatiska rösten används i stället/),
    ).toBeInTheDocument()
    expect(radio(/Automatiskt/)).toBeChecked()
    // The saved value is left alone until the parent chooses.
    expect(useGameStore.getState().settings.voiceUri).toBe('uri-borta')
  })

  it('does not warn when the saved voice exists', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    useGameStore.getState().setSettings({ voiceUri: 'uri-anna' })
    render(<SettingsTab />)
    expect(screen.queryByText(/finns inte på den här enheten/)).toBeNull()
    expect(radio(/Anna/)).toBeChecked()
  })

  it('is disabled while read-aloud is off', () => {
    vi.mocked(listSwedishVoices).mockReturnValue(VOICES)
    useGameStore.getState().setSettings({ speechOn: false })
    render(<SettingsTab />)
    expect(radio(/Anna/)).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Provlyssna Anna' }),
    ).toBeDisabled()
    expect(screen.getByText(/Uppläsningen är avstängd/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: /Uppläsning/ }))
    expect(radio(/Anna/)).toBeEnabled()
  })

  it('says the voice only reads when someone presses Listen', () => {
    render(<SettingsTab />)
    const sw = screen.getByRole('switch', { name: 'Uppläsning' })
    expect(sw).toHaveAccessibleDescription(
      'Rösten läser bara när någon trycker på Lyssna. Den startar aldrig av sig själv.',
    )
    expect(
      screen.getByText(
        /siffrorna i mattekluringarna och allt som saknar ljudfil/,
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/läser dina egna uppdrag och belöningar/),
    ).toBeInTheDocument()
  })

  it('names the sound switch after both sounds and monster noises', () => {
    render(<SettingsTab />)
    expect(
      screen.getByRole('switch', { name: 'Ljud och monsterläten' }),
    ).toBeInTheDocument()
  })

  it('stops the preview and unsubscribes when leaving the tab', () => {
    const off = vi.fn()
    vi.mocked(onVoicesChanged).mockReturnValue(off)
    const { unmount } = render(<SettingsTab />)
    expect(stopVoice).not.toHaveBeenCalled()
    unmount()
    expect(off).toHaveBeenCalled()
    expect(stopVoice).toHaveBeenCalled()
  })
})
