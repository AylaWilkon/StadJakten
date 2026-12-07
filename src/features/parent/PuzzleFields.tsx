import { useId, type KeyboardEvent } from 'react'
import { Icon } from '../../components/icons'
import type { PuzzleSettings } from '../../lib/types'
import { LevelRadios } from './LevelRadios'
import { LEVEL_DESCRIPTIONS, mathExample, quizExample } from './puzzleLevels'
import { Switch } from './Switch'
import './parent.css'

const MIN_PER_DAY = 1
const MAX_PER_DAY = 5

/** Settings for a child's puzzles. Used by the Kluringar tab. */
export function PuzzleFields({
  value,
  onChange,
  idPrefix,
}: {
  value: PuzzleSettings
  onChange: (next: PuzzleSettings) => void
  idPrefix: string
}) {
  const labelId = useId()
  const none = !value.math && !value.quiz
  const set = (patch: Partial<PuzzleSettings>) =>
    onChange({ ...value, ...patch })
  const setPerDay = (n: number) =>
    set({ perDay: Math.min(MAX_PER_DAY, Math.max(MIN_PER_DAY, n)) })

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (none) return
    let next = value.perDay
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next += 1
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next -= 1
    else if (e.key === 'Home') next = MIN_PER_DAY
    else if (e.key === 'End') next = MAX_PER_DAY
    else return
    e.preventDefault()
    setPerDay(next)
  }

  return (
    <div className="parent-puzzlefields">
      <Switch
        label="Matte"
        checked={value.math}
        onChange={(math) => set({ math })}
      />
      <Switch
        label="Quiz"
        checked={value.quiz}
        onChange={(quiz) => set({ quiz })}
      />
      {none && (
        <p className="parent-note" role="status">
          Barnet får inga kluringar.
        </p>
      )}

      <LevelRadios
        value={value.level}
        onChange={(level) => set({ level })}
        legend="Nivå"
        name={`${idPrefix}-level`}
        disabled={none}
        details={(level) => (
          <>
            <span className="parent-level-line">
              {LEVEL_DESCRIPTIONS[level]}
            </span>
            {(value.math || value.quiz) && (
              <ul className="parent-level-examples">
                {value.math && (
                  <li>
                    <span className="parent-level-kind">Matte</span>
                    <span>Till exempel: {mathExample(level)}</span>
                  </li>
                )}
                {value.quiz && (
                  <li>
                    <span className="parent-level-kind">Quiz</span>
                    <span>Till exempel: {quizExample(level)}</span>
                  </li>
                )}
              </ul>
            )}
          </>
        )}
      />
      <p className="parent-note">
        Välj efter vad barnet klarar, inte bara efter ålder. Du kan ändra när
        som helst.
      </p>

      <div className="parent-perday">
        <span id={labelId} className="parent-perday-label">
          Kluringar per dag
        </span>
        <div className="parent-stepper">
          <button
            type="button"
            className="parent-stepper-button"
            aria-label="Färre kluringar per dag"
            disabled={none}
            aria-disabled={value.perDay <= MIN_PER_DAY}
            onClick={() => setPerDay(value.perDay - 1)}
          >
            <Icon name="minus" size={30} />
          </button>
          <div
            className="parent-stepper-value"
            role="spinbutton"
            aria-labelledby={labelId}
            aria-valuemin={MIN_PER_DAY}
            aria-valuemax={MAX_PER_DAY}
            aria-valuenow={value.perDay}
            aria-valuetext={`${value.perDay} per dag`}
            aria-disabled={none}
            tabIndex={none ? -1 : 0}
            onKeyDown={onKeyDown}
          >
            {value.perDay}
          </div>
          <button
            type="button"
            className="parent-stepper-button"
            aria-label="Fler kluringar per dag"
            disabled={none}
            aria-disabled={value.perDay >= MAX_PER_DAY}
            onClick={() => setPerDay(value.perDay + 1)}
          >
            <Icon name="plus" size={30} />
          </button>
        </div>
      </div>
      <p className="parent-note">
        Ett kuvert kommer för varje uppdrag som görs, högst så här många om
        dagen. När det inte finns några uppdrag kvar kommer resten.
      </p>
    </div>
  )
}
