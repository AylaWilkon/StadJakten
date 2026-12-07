import { Icon } from '../../components/icons'
import type { Child, ChoreSchedule, ChoreSize } from '../../lib/types'
import './parent.css'

export function SizePicker({
  value,
  onChange,
}: {
  value: ChoreSize
  onChange: (v: ChoreSize) => void
}) {
  return (
    <div className="parent-chips" role="group" aria-label="Storlek">
      {([1, 2, 3] as const).map((s) => (
        <button
          key={s}
          type="button"
          className={`parent-chip ${s === value ? 'selected' : ''}`}
          aria-pressed={s === value}
          aria-label={`${s} godis`}
          onClick={() => onChange(s)}
        >
          {Array.from({ length: s }, (_, i) => (
            <Icon key={i} name="treat" size={26} />
          ))}
        </button>
      ))}
    </div>
  )
}

export function ChildChips({
  childList,
  selected,
  onChange,
}: {
  childList: Child[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  return (
    <div className="parent-chips" role="group" aria-label="Vem gör uppdraget">
      {childList.map((c) => {
        const on = selected.includes(c.id)
        return (
          <button
            key={c.id}
            type="button"
            className="parent-chip"
            aria-pressed={on}
            style={
              on
                ? {
                    background: c.color,
                    color: '#2d2440',
                    borderColor: '#2d2440',
                  }
                : undefined
            }
            onClick={() =>
              onChange(
                on ? selected.filter((id) => id !== c.id) : [...selected, c.id],
              )
            }
          >
            {on && <Icon name="check" size={22} />}
            <span className="parent-chip-name">{c.name}</span>
          </button>
        )
      })}
    </div>
  )
}

const DAY_LABELS = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön']

export function SchedulePicker({
  value,
  onChange,
}: {
  value: ChoreSchedule
  onChange: (v: ChoreSchedule) => void
}) {
  return (
    <div className="parent-schedule">
      <select
        aria-label="Schema"
        value={value.kind}
        onChange={(e) => {
          const kind = e.target.value as ChoreSchedule['kind']
          if (kind === 'weekdays') onChange({ kind, days: [1, 2, 3, 4, 5] })
          else onChange({ kind } as ChoreSchedule)
        }}
      >
        <option value="daily">Varje dag</option>
        <option value="weekdays">Vissa dagar</option>
        <option value="weekly">En gång i veckan</option>
        <option value="once">En gång</option>
      </select>
      {value.kind === 'weekdays' && (
        <div className="parent-chips" role="group" aria-label="Veckodagar">
          {DAY_LABELS.map((label, i) => {
            const day = i + 1
            const on = value.days.includes(day)
            return (
              <button
                key={day}
                type="button"
                className={`parent-chip ${on ? 'selected' : ''}`}
                aria-pressed={on}
                onClick={() => {
                  if (on && value.days.length === 1) return
                  const days = on
                    ? value.days.filter((d) => d !== day)
                    : [...value.days, day].sort((a, b) => a - b)
                  onChange({ kind: 'weekdays', days })
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
