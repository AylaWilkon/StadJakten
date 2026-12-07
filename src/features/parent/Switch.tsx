import { useId } from 'react'
import './parent.css'

/** A big on/off switch. The note, if any, is read as the description. */
export function Switch({
  label,
  note,
  checked,
  disabled,
  onChange,
}: {
  label: string
  note?: string
  checked: boolean
  disabled?: boolean
  onChange: (v: boolean) => void
}) {
  const noteId = useId()
  return (
    <div className="parent-switch-wrap">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={note ? noteId : undefined}
        className="parent-switch"
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span>{label}</span>
        <span className="parent-switch-track" aria-hidden="true" />
      </button>
      {note && (
        <p id={noteId} className="parent-note parent-switch-note">
          {note}
        </p>
      )}
    </div>
  )
}
