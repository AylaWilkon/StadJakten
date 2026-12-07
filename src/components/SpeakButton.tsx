import type { MouseEvent } from 'react'
import { useGameStore } from '../lib/store'
import { sayText, unlockVoice } from '../lib/voice'
import { Icon } from './icons'
import './components.css'

interface SpeakButtonProps {
  /** What is read aloud. Also used in the button's accessible name. */
  text: string
  /** Plays a recorded line instead, e.g. () => say('who.prompt'). */
  onSpeak?: () => void
}

/** Reads something aloud in Swedish. Hidden when speech is turned off. */
export function SpeakButton({ text, onSpeak }: SpeakButtonProps) {
  const speechOn = useGameStore((s) => s.settings.speechOn)
  if (!speechOn) return null
  return (
    <button
      type="button"
      className="icon-button speak-button"
      aria-label={`Läs upp: ${text}`}
      onClick={(e: MouseEvent) => {
        // Don't trigger a parent card's onClick.
        e.stopPropagation()
        unlockVoice()
        if (onSpeak) onSpeak()
        else sayText(text)
      }}
    >
      <Icon name="listen" size={40} />
    </button>
  )
}
