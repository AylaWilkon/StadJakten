import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon, type IconName } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { getPendingRewards } from '../../lib/game/boss'
import { useGameStore } from '../../lib/store'
import { useNav } from '../app/navigation'
import { BossTab } from './BossTab'
import { pendingRewardsLabel } from './bossText'
import { ChildrenTab } from './ChildrenTab'
import { ChoresTab } from './ChoresTab'
import { PinPad } from './PinPad'
import { PuzzlesTab } from './PuzzlesTab'
import { SettingsTab } from './SettingsTab'
import './parent.css'

type Tab = 'children' | 'chores' | 'puzzles' | 'attic' | 'settings'

const TABS: { id: Tab; icon: IconName; label: string }[] = [
  { id: 'children', icon: 'child', label: 'Barn' },
  { id: 'chores', icon: 'chores', label: 'Uppdrag' },
  { id: 'puzzles', icon: 'puzzle', label: 'Kluringar' },
  { id: 'attic', icon: 'attic', label: 'Vinden' },
  { id: 'settings', icon: 'settings', label: 'Inställningar' },
]

export function ParentMode() {
  const checkPin = useGameStore((s) => s.checkPin)
  const bosses = useGameStore((s) => s.bosses)
  const home = useNav((s) => s.home)
  const [unlocked, setUnlocked] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const [tab, setTab] = useState<Tab>('children')
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({})
  const pending = useMemo(() => getPendingRewards(bosses).length, [bosses])

  if (!unlocked) {
    return (
      <Screen title="Föräldraläge" showHome>
        <div className="parent-card parent-lock">
          <PinPad
            title="Skriv PIN-koden"
            error={error}
            onComplete={(pin) => {
              if (checkPin(pin)) {
                setError(undefined)
                setUnlocked(true)
              } else {
                setError('Fel PIN, försök igen')
              }
            }}
          />
          <p className="parent-note">
            PIN-koden är ett barnlås så att barnen inte ändrar uppdragen.
          </p>
        </div>
      </Screen>
    )
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((t) => t.id === tab)
    let next = index
    if (e.key === 'ArrowRight') next = (index + 1) % TABS.length
    else if (e.key === 'ArrowLeft')
      next = (index - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    else return
    e.preventDefault()
    const id = TABS[next].id
    setTab(id)
    tabRefs.current[id]?.focus()
  }

  return (
    <Screen
      title="Föräldraläge"
      showHome
      right={
        <BigButton variant="success" className="parent-done" onClick={home}>
          Klar
        </BigButton>
      }
    >
      <div className="parent-binder">
        <div
          className="parent-tabs"
          role="tablist"
          aria-label="Föräldraläge"
          onKeyDown={onKeyDown}
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el
              }}
              type="button"
              role="tab"
              id={`parent-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls="parent-panel"
              tabIndex={tab === t.id ? 0 : -1}
              className={`parent-tab parent-tab-${t.id} ${
                tab === t.id ? 'active' : ''
              }`}
              onClick={() => setTab(t.id)}
            >
              <Icon name={t.icon} size={30} />
              <span>{t.label}</span>
              {t.id === 'attic' && pending > 0 && (
                <span
                  className="parent-tab-dot"
                  role="img"
                  aria-label={pendingRewardsLabel(pending)}
                />
              )}
            </button>
          ))}
        </div>
        <div
          className="parent-panel"
          role="tabpanel"
          id="parent-panel"
          aria-labelledby={`parent-tab-${tab}`}
        >
          {tab === 'children' && <ChildrenTab />}
          {tab === 'chores' && <ChoresTab />}
          {tab === 'puzzles' && <PuzzlesTab />}
          {tab === 'attic' && <BossTab />}
          {tab === 'settings' && <SettingsTab />}
        </div>
      </div>
    </Screen>
  )
}
