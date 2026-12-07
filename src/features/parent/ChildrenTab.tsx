import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import { STAGE_NAMES, getStage } from '../../lib/game/growth'
import { DEFAULT_PUZZLES, normalizePuzzles } from '../../lib/puzzles/daily'
import { useGameStore } from '../../lib/store'
import type { Child } from '../../lib/types'
import { PetArt } from '../pet/art'
import { ChildForm } from './ChildForm'
import './parent.css'

function ChildCard({ child, isLast }: { child: Child; isLast: boolean }) {
  const updateChild = useGameStore((s) => s.updateChild)
  const removeChild = useGameStore((s) => s.removeChild)
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view')
  const [blocked, setBlocked] = useState(false)
  const stage = getStage(child.pet.treatsEaten)
  const currentLevel = normalizePuzzles(child.puzzles).level

  if (mode === 'edit') {
    return (
      <ChildForm
        initial={{
          name: child.name,
          petName: child.pet.name,
          color: child.color,
          species: child.pet.species,
          puzzleLevel: currentLevel,
        }}
        saveLabel="Spara"
        onCancel={() => setMode('view')}
        onSave={(v) => {
          // Only the level may change here, and only if it was changed.
          updateChild(child.id, {
            name: v.name,
            color: v.color,
            species: v.species,
            petName: v.petName,
            ...(v.puzzleLevel !== currentLevel
              ? { puzzles: { level: v.puzzleLevel } }
              : {}),
          })
          setMode('view')
        }}
      />
    )
  }

  return (
    <div className="parent-card parent-childcard">
      <PetArt
        species={child.pet.species}
        stage={stage}
        mood="happy"
        color={child.pet.color}
        size={96}
      />
      <div className="parent-childcard-info">
        <h3 className="parent-childname">
          <span
            className="parent-colordot"
            style={{ background: child.color }}
            aria-hidden="true"
          />
          {child.name}
        </h3>
        <p>Monster: {child.pet.name}</p>
        <p className="parent-eaten">
          {STAGE_NAMES[stage]} · {child.pet.treatsEaten}{' '}
          <Icon name="treat" size={22} title="godis" /> uppätna
        </p>
        {blocked && (
          <p className="parent-warning">
            Du kan inte ta bort det sista barnet – det måste finnas minst ett
            barn.
          </p>
        )}
        {mode === 'confirm' && (
          <p className="parent-warning">
            Är du säker? Allt för {child.name} försvinner.
          </p>
        )}
      </div>
      <div className="parent-row">
        {mode === 'confirm' ? (
          <>
            <BigButton variant="danger" onClick={() => removeChild(child.id)}>
              Ja, ta bort
            </BigButton>
            <BigButton variant="secondary" onClick={() => setMode('view')}>
              Avbryt
            </BigButton>
          </>
        ) : (
          <>
            <BigButton
              variant="secondary"
              aria-label={`Ändra ${child.name}`}
              onClick={() => setMode('edit')}
            >
              Ändra
            </BigButton>
            <BigButton
              variant="danger"
              aria-label={`Ta bort ${child.name}`}
              onClick={() => (isLast ? setBlocked(true) : setMode('confirm'))}
            >
              Ta bort
            </BigButton>
          </>
        )}
      </div>
    </div>
  )
}

export function ChildrenTab() {
  const children = useGameStore((s) => s.children)
  const addChild = useGameStore((s) => s.addChild)
  const [adding, setAdding] = useState(false)

  return (
    <div>
      {children.map((c) => (
        <ChildCard key={c.id} child={c} isLast={children.length <= 1} />
      ))}
      {adding ? (
        <ChildForm
          saveLabel="Lägg till"
          onCancel={() => setAdding(false)}
          onSave={(v) => {
            addChild({
              name: v.name,
              color: v.color,
              species: v.species,
              petName: v.petName,
              puzzles: { ...DEFAULT_PUZZLES, level: v.puzzleLevel },
            })
            setAdding(false)
          }}
        />
      ) : (
        <BigButton
          icon={<Icon name="plus" size={30} />}
          onClick={() => setAdding(true)}
        >
          Lägg till barn
        </BigButton>
      )}
    </div>
  )
}
