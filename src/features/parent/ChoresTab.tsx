import { useMemo, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { ChoreIcon, Icon } from '../../components/icons'
import { CHORE_LIBRARY } from '../../lib/game/choreLibrary'
import { useGameStore } from '../../lib/store'
import type { Chore, ChoreSchedule, ChoreSize } from '../../lib/types'
import { choreIconLabel } from './choreLabels'
import { ChildChips, SchedulePicker, SizePicker } from './ChoreFields'
import './parent.css'

const EMOJIS = [
  '🛏️',
  '🧸',
  '👕',
  '🍽️',
  '🧽',
  '🪥',
  '👟',
  '🪴',
  '🍴',
  '🧹',
  '🧦',
  '🗑️',
  '🧺',
  '🐶',
  '🐱',
  '📚',
  '🎒',
  '🧴',
  '🚿',
  '🪣',
  '🥾',
  '🧤',
  '🪟',
  '🌱',
]

function ChoreCard({ chore }: { chore: Chore }) {
  const children = useGameStore((s) => s.children)
  const updateChore = useGameStore((s) => s.updateChore)
  const archiveChore = useGameStore((s) => s.archiveChore)
  const [title, setTitle] = useState(chore.title)
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="parent-card parent-chorecard">
      <div className="parent-chore-head">
        <span className="parent-chore-icon">
          <ChoreIcon icon={chore.icon} size={48} />
        </span>
        <input
          aria-label="Uppdragets namn"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value)
            if (e.target.value.trim() !== '')
              updateChore(chore.id, { title: e.target.value.trim() })
          }}
          onBlur={() => {
            if (title.trim() === '') setTitle(chore.title)
          }}
        />
        {!confirming && (
          <BigButton
            variant="secondary"
            aria-label={`Arkivera ${chore.title}`}
            icon={<Icon name="archive" size={28} />}
            onClick={() => setConfirming(true)}
          >
            Arkivera
          </BigButton>
        )}
      </div>
      <div className="parent-chore-grid">
        <div className="parent-cell">
          <span className="parent-caption">Storlek</span>
          <SizePicker
            value={chore.size}
            onChange={(size) => updateChore(chore.id, { size })}
          />
        </div>
        <div className="parent-cell">
          <span className="parent-caption">Vem</span>
          <ChildChips
            childList={children}
            selected={chore.childIds}
            onChange={(childIds) => updateChore(chore.id, { childIds })}
          />
        </div>
        <div className="parent-cell">
          <span className="parent-caption">När</span>
          <SchedulePicker
            value={chore.schedule}
            onChange={(schedule) => updateChore(chore.id, { schedule })}
          />
        </div>
      </div>
      {chore.childIds.length === 0 && (
        <p className="parent-warning">Ingen gör det här uppdraget</p>
      )}
      {confirming && (
        <div className="parent-row parent-confirm">
          <span className="parent-warning">Arkivera uppdraget?</span>
          <BigButton variant="danger" onClick={() => archiveChore(chore.id)}>
            Ja, arkivera
          </BigButton>
          <BigButton variant="secondary" onClick={() => setConfirming(false)}>
            Avbryt
          </BigButton>
        </div>
      )}
    </div>
  )
}

function CustomChoreForm({ onDone }: { onDone: () => void }) {
  const children = useGameStore((s) => s.children)
  const addChore = useGameStore((s) => s.addChore)
  const [icon, setIcon] = useState(EMOJIS[0])
  const [title, setTitle] = useState('')
  const [size, setSize] = useState<ChoreSize>(1)
  const [childIds, setChildIds] = useState<string[]>(() =>
    children.map((c) => c.id),
  )
  const [schedule, setSchedule] = useState<ChoreSchedule>({ kind: 'daily' })

  const valid = title.trim() !== '' && childIds.length > 0

  return (
    <div className="parent-card">
      <h3 className="parent-section-title">Eget uppdrag</h3>
      <div className="parent-emoji-grid" role="group" aria-label="Ikon">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            className={`parent-emoji ${e === icon ? 'selected' : ''}`}
            aria-pressed={e === icon}
            aria-label={choreIconLabel(e)}
            onClick={() => setIcon(e)}
          >
            <ChoreIcon icon={e} size={40} />
            <span className="parent-emoji-name" aria-hidden="true">
              {choreIconLabel(e)}
            </span>
          </button>
        ))}
      </div>
      <input
        aria-label="Namn på uppdraget"
        placeholder="Vad ska göras?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="parent-input-full"
      />
      <div className="parent-chore-grid">
        <div className="parent-cell">
          <span className="parent-caption">Storlek</span>
          <SizePicker value={size} onChange={setSize} />
        </div>
        <div className="parent-cell">
          <span className="parent-caption">Vem</span>
          <ChildChips
            childList={children}
            selected={childIds}
            onChange={setChildIds}
          />
        </div>
        <div className="parent-cell">
          <span className="parent-caption">När</span>
          <SchedulePicker value={schedule} onChange={setSchedule} />
        </div>
      </div>
      <div className="parent-row">
        <BigButton
          variant="success"
          disabled={!valid}
          onClick={() => {
            addChore({
              icon,
              title: title.trim(),
              childIds,
              size,
              schedule,
              requiresApproval: false,
            })
            onDone()
          }}
        >
          Lägg till uppdraget
        </BigButton>
        <BigButton variant="secondary" onClick={onDone}>
          Avbryt
        </BigButton>
      </div>
    </div>
  )
}

function AddPanel({
  active,
  onClose,
}: {
  active: Chore[]
  onClose: () => void
}) {
  const children = useGameStore((s) => s.children)
  const addChoresFromLibrary = useGameStore((s) => s.addChoresFromLibrary)
  const [custom, setCustom] = useState(false)

  const available = CHORE_LIBRARY.filter(
    (t) => !active.some((c) => c.title === t.title),
  )

  if (custom) return <CustomChoreForm onDone={onClose} />

  return (
    <div className="parent-card">
      <h3 className="parent-section-title">Från biblioteket</h3>
      {available.length === 0 ? (
        <p className="parent-note">Alla uppdrag i biblioteket används redan.</p>
      ) : (
        <div className="parent-chips">
          {available.map((t) => (
            <button
              key={t.id}
              type="button"
              className="parent-chip parent-chip-row"
              onClick={() =>
                addChoresFromLibrary([
                  { templateId: t.id, childIds: children.map((c) => c.id) },
                ])
              }
            >
              <ChoreIcon icon={t.icon} size={30} />
              <span className="parent-chip-name">{t.title}</span>
            </button>
          ))}
        </div>
      )}
      <div className="parent-row">
        <BigButton
          icon={<Icon name="pencil" size={30} />}
          onClick={() => setCustom(true)}
        >
          Eget uppdrag
        </BigButton>
        <BigButton variant="secondary" onClick={onClose}>
          Stäng
        </BigButton>
      </div>
    </div>
  )
}

export function ChoresTab() {
  const chores = useGameStore((s) => s.chores)
  const active = useMemo(() => chores.filter((c) => !c.archived), [chores])
  const [adding, setAdding] = useState(false)

  return (
    <div>
      {active.length === 0 && <p className="parent-note">Inga uppdrag ännu.</p>}
      {active.map((c) => (
        <ChoreCard key={c.id} chore={c} />
      ))}
      {adding ? (
        <AddPanel active={active} onClose={() => setAdding(false)} />
      ) : (
        <BigButton
          icon={<Icon name="plus" size={30} />}
          onClick={() => setAdding(true)}
        >
          Lägg till uppdrag
        </BigButton>
      )}
    </div>
  )
}
