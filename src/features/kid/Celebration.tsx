import { useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PaperConfetti } from '../../components/house'
import './kid.css'

const RAYS = 16
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Paper sun rays that turn slowly behind the stage. */
function SunRays() {
  const step = 360 / RAYS
  return (
    <svg
      className="kid-rays"
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      focusable="false"
    >
      {Array.from({ length: RAYS }, (_, i) => {
        const a0 = ((i * step - step / 4) * Math.PI) / 180
        const a1 = ((i * step + step / 4) * Math.PI) / 180
        const r = 150
        return (
          <polygon
            key={i}
            points={`0,0 ${(Math.cos(a0) * r).toFixed(1)},${(Math.sin(a0) * r).toFixed(1)} ${(Math.cos(a1) * r).toFixed(1)},${(Math.sin(a1) * r).toFixed(1)}`}
            fill={i % 2 === 0 ? '#f2b83b' : '#fffaf0'}
            fillOpacity={i % 2 === 0 ? 0.55 : 0.3}
          />
        )
      })}
    </svg>
  )
}

interface CelebrationProps {
  label: string
  children: ReactNode
  /** Confetti is mounted (and thus bursts) when this turns true. */
  confetti?: boolean
  /** Escape closes the dialog only when it is dismissable. */
  dismissable?: boolean
  onClose?: () => void
}

/**
 * A paper stage over the whole screen. It is a real modal dialog: focus stays
 * inside it, and everything behind it is inert until it closes.
 */
export function Celebration({
  label,
  children,
  confetti = true,
  dismissable = true,
  onClose,
}: CelebrationProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const before = document.activeElement as HTMLElement | null
    // Make the rest of the page unreachable (clicks, keys, screen readers).
    const frozen = Array.from(document.body.children).filter(
      (el) => el !== node && !el.hasAttribute('inert'),
    )
    frozen.forEach((el) => el.setAttribute('inert', ''))
    if (!node.contains(document.activeElement)) node.focus()
    return () => {
      frozen.forEach((el) => el.removeAttribute('inert'))
      if (before && document.contains(before)) before.focus?.()
    }
  }, [])

  useEffect(() => {
    if (!dismissable || !onClose) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dismissable, onClose])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return
    const node = ref.current
    if (!node) return
    const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (items.length === 0) {
      e.preventDefault()
      node.focus()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === node)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    } else if (!node.contains(active)) {
      e.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      ref={ref}
      className="kid-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <SunRays />
      {confetti && <PaperConfetti />}
      <div className="kid-stage">{children}</div>
      <div className="kid-stage-floor" aria-hidden="true" />
    </div>,
    document.body,
  )
}
