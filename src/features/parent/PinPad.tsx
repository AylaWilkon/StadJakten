import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/icons'
import './parent.css'

interface PinPadProps {
  title: string
  onComplete: (pin: string) => void
  error?: string
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'blank']

export function PinPad({ title, onComplete, error }: PinPadProps) {
  const [digits, setDigits] = useState('')
  const digitsRef = useRef('')
  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  })

  const press = useCallback((d: string) => {
    if (digitsRef.current.length >= 4) return
    const next = digitsRef.current + d
    if (next.length === 4) {
      digitsRef.current = ''
      setDigits('')
      onCompleteRef.current(next)
    } else {
      digitsRef.current = next
      setDigits(next)
    }
  }, [])

  const back = useCallback(() => {
    digitsRef.current = digitsRef.current.slice(0, -1)
    setDigits(digitsRef.current)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, back])

  return (
    <div className="parent-pinpad">
      <h2 className="parent-pinpad-title">{title}</h2>
      <div
        className={`parent-pin-dots ${error ? 'parent-shake' : ''}`}
        aria-label={`${digits.length} av 4 siffror`}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`parent-pin-dot ${i < digits.length ? 'filled' : ''}`}
          />
        ))}
      </div>
      <p className="parent-pin-error" role="alert">
        {error ?? ''}
      </p>
      <div className="parent-pin-grid">
        {KEYS.map((k) => {
          if (k === 'blank') return <span key={k} />
          if (k === 'back')
            return (
              <button
                key={k}
                type="button"
                className="parent-pin-key"
                aria-label="Radera"
                onClick={back}
              >
                <Icon name="back" size={36} />
              </button>
            )
          return (
            <button
              key={k}
              type="button"
              className="parent-pin-key"
              onClick={() => press(k)}
            >
              {k}
            </button>
          )
        })}
      </div>
    </div>
  )
}
