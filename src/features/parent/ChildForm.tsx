import { useId, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { PET_COLORS } from '../../lib/store'
import type { PuzzleLevel, Species } from '../../lib/types'
import { PetArt } from '../pet/art'
import { LevelRadios } from './LevelRadios'
import './parent.css'

export interface ChildFormValues {
  name: string
  color: string
  species: Species
  petName: string
  /** The level of the puzzles, 1 to 3. */
  puzzleLevel: PuzzleLevel
}

interface ChildFormProps {
  initial?: Partial<ChildFormValues>
  onSave: (values: ChildFormValues) => void
  onCancel?: () => void
  saveLabel: string
}

const SPECIES: { id: Species; label: string }[] = [
  { id: 'dammis', label: 'Dammis' },
  { id: 'bubblis', label: 'Bubblis' },
  { id: 'moppis', label: 'Moppis' },
]

export function ChildForm({
  initial,
  onSave,
  onCancel,
  saveLabel,
}: ChildFormProps) {
  const [name, setName] = useState(initial?.name ?? '')
  const [petName, setPetName] = useState(initial?.petName ?? '')
  const [color, setColor] = useState(initial?.color ?? PET_COLORS[0])
  const [species, setSpecies] = useState<Species>(initial?.species ?? 'dammis')
  const [puzzleLevel, setPuzzleLevel] = useState<PuzzleLevel>(
    initial?.puzzleLevel ?? 1,
  )
  const levelName = useId()

  const valid = name.trim() !== '' && petName.trim() !== ''

  return (
    <form
      className="parent-card parent-childform"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        onSave({
          name: name.trim(),
          petName: petName.trim(),
          color,
          species,
          puzzleLevel,
        })
      }}
    >
      <div className="parent-childform-preview">
        <PetArt
          species={species}
          stage={3}
          mood="happy"
          color={color}
          size={140}
        />
      </div>
      <label className="parent-field">
        <span>Barnets namn</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
        />
      </label>
      <label className="parent-field">
        <span>Monstrets namn</span>
        <input
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          maxLength={20}
        />
      </label>
      <div className="parent-field">
        <span>Färg</span>
        <div className="parent-swatches">
          {PET_COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              className={`parent-swatch ${c === color ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Färg ${i + 1}`}
              aria-pressed={c === color}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </div>
      <div className="parent-field">
        <span>Sort</span>
        <div className="parent-species">
          {SPECIES.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`parent-species-card ${s.id === species ? 'selected' : ''}`}
              aria-pressed={s.id === species}
              onClick={() => setSpecies(s.id)}
            >
              <span aria-hidden="true">
                <PetArt
                  species={s.id}
                  stage={2}
                  mood="happy"
                  color={color}
                  size={84}
                />
              </span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="parent-field">
        <LevelRadios
          value={puzzleLevel}
          onChange={setPuzzleLevel}
          legend="Kluringar: ungefärlig nivå"
          name={levelName}
        />
        <span className="parent-note">
          Du kan ändra nivån och välja matte eller quiz senare.
        </span>
      </div>
      <div className="parent-row">
        <BigButton type="submit" variant="success" disabled={!valid}>
          {saveLabel}
        </BigButton>
        {onCancel && (
          <BigButton variant="secondary" onClick={onCancel}>
            Avbryt
          </BigButton>
        )}
      </div>
    </form>
  )
}
