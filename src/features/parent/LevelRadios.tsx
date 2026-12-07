import type { ReactNode } from 'react'
import type { PuzzleLevel } from '../../lib/types'
import { LEVELS, LEVEL_TITLES } from './puzzleLevels'
import './parent.css'

/**
 * The three puzzle levels as real radio inputs in a fieldset. `details` adds
 * the description and examples of a level (cards); without it the choices are
 * short and compact.
 */
export function LevelRadios({
  value,
  onChange,
  legend,
  name,
  disabled,
  details,
}: {
  value: PuzzleLevel
  onChange: (level: PuzzleLevel) => void
  legend: string
  /** Unique per group on screen: the radio name and the base of the ids. */
  name: string
  disabled?: boolean
  details?: (level: PuzzleLevel) => ReactNode
}) {
  return (
    <fieldset
      className={`parent-levels ${details ? '' : 'compact'}`}
      disabled={disabled}
    >
      <legend className="parent-levels-legend">{legend}</legend>
      {LEVELS.map((level) => {
        const titleId = `${name}-${level}-title`
        const detailId = `${name}-${level}-detail`
        return (
          <label
            key={level}
            className={`parent-level-card ${value === level ? 'selected' : ''}`}
          >
            <input
              type="radio"
              name={name}
              className="parent-radio"
              checked={value === level}
              aria-labelledby={titleId}
              aria-describedby={details ? detailId : undefined}
              onChange={() => onChange(level)}
            />
            <span className="parent-level-text">
              <span id={titleId} className="parent-level-title">
                {LEVEL_TITLES[level]}
              </span>
              {details && (
                <span id={detailId} className="parent-level-detail">
                  {details(level)}
                </span>
              )}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
