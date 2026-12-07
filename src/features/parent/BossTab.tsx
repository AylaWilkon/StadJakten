import { useMemo, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import {
  BOSS_NAMES,
  daysLeftInWeek,
  getCurrentBoss,
  getPendingRewards,
  possibleTreats,
  suggestedHp,
} from '../../lib/game/boss'
import { useGameStore } from '../../lib/store'
import type { WeeklyBoss } from '../../lib/types'
import { useClock } from '../app/useClock'
import { BossArt } from '../boss/art'
import { bossState } from '../boss/bossView'
import { weekLabel } from './bossText'
import './parent.css'

const MAX_HP = 999
const MAX_REWARD = 60

function MinusIcon({ size = 30 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 25 L58 24 L59 39 L7 40Z"
        fill="#f2b83b"
        stroke="#2d2440"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function HeartsCard({
  boss,
  possible,
}: {
  boss: WeeklyBoss
  possible: number
}) {
  const updateBoss = useGameStore((s) => s.updateBoss)
  const resetBossHpToAuto = useGameStore((s) => s.resetBossHpToAuto)
  const [draft, setDraft] = useState<string | null>(null)

  const min = boss.damage + 1
  const left = boss.maxHp - boss.damage
  const hp = suggestedHp(possible)
  const suggestion =
    hp > 0
      ? Math.max(boss.damage + 1, boss.damage + hp)
      : boss.damage > 0
        ? boss.damage + 1
        : null
  // An automatic number stays the same after the first hit. Offering a new
  // suggestion then would only make a boss they have almost beaten harder.
  const locked = boss.hpMode === 'auto' && boss.damage > 0
  const showReset =
    !locked &&
    (boss.hpMode === 'manual' ||
      (suggestion !== null && suggestion !== boss.maxHp))
  const parsed = draft !== null && /^\d{1,4}$/.test(draft) ? Number(draft) : NaN
  const valid = parsed >= min && parsed <= MAX_HP
  const invalid = draft !== null && !valid

  // Saved when the parent is done, not on every key: otherwise erasing "30"
  // would save 3 on the way. Invalid input goes back to the saved number.
  const commit = () => {
    if (valid && parsed !== boss.maxHp) {
      updateBoss(boss.weekStart, { maxHp: parsed })
    }
    setDraft(null)
  }

  const setHp = (n: number) => {
    setDraft(null)
    updateBoss(boss.weekStart, { maxHp: n })
  }

  return (
    <section className="parent-card" aria-labelledby="boss-hearts-title">
      <h3 className="parent-section-title" id="boss-hearts-title">
        Bossens hjärtan
      </h3>
      <p>
        Varje godis ett barn tjänar på ett uppdrag tar bort ett hjärta från
        bossen.
      </p>
      <div className="parent-hearts">
        <BigButton
          variant="secondary"
          aria-label="Ett hjärta mindre"
          icon={<MinusIcon />}
          disabled={boss.maxHp <= min}
          onClick={() => setHp(boss.maxHp - 1)}
        />
        <input
          className="parent-hearts-input"
          aria-label="Antal hjärtan"
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? String(boss.maxHp)}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'boss-hearts-hint' : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        <BigButton
          variant="secondary"
          aria-label="Ett hjärta mer"
          icon={<Icon name="plus" size={30} />}
          disabled={boss.maxHp >= MAX_HP}
          onClick={() => setHp(boss.maxHp + 1)}
        />
      </div>
      {invalid && (
        <p className="parent-warning" id="boss-hearts-hint" role="status">
          Skriv ett helt tal från {min} till {MAX_HP}.
        </p>
      )}
      <p>
        {locked
          ? 'Appen bestämde antalet automatiskt. Nu ligger det fast, eftersom barnen har börjat.'
          : boss.hpMode === 'auto'
            ? 'Antalet bestäms automatiskt av appen.'
            : 'Du har bestämt antalet själv.'}{' '}
        {!locked &&
          (suggestion !== null
            ? `Appens förslag just nu: ${suggestion} hjärtan.`
            : 'Appen har inget förslag nu, eftersom det inte finns fler uppdrag att göra den här veckan.')}
      </p>
      {left > possible && (
        <p className="parent-warning parent-warnrow">
          <Icon name="warning" size={28} />
          <span>
            Det är {left} hjärtan kvar, men bara {possible} godis går att tjäna
            på uppdragen som finns kvar i veckan. Bossen kan gömma sig om du
            inte lägger till fler uppdrag eller sänker antalet.
          </span>
        </p>
      )}
      {showReset && (
        <div className="parent-row">
          <BigButton variant="secondary" onClick={() => resetBossHpToAuto()}>
            Använd appens förslag
          </BigButton>
        </div>
      )}
    </section>
  )
}

function RewardCard({ boss }: { boss: WeeklyBoss }) {
  const updateBoss = useGameStore((s) => s.updateBoss)
  const saved = boss.familyReward ?? ''
  const [draft, setDraft] = useState(saved)
  const dirty = draft.trim() !== saved

  return (
    <section className="parent-card" aria-labelledby="boss-reward-title">
      <h3 className="parent-section-title" id="boss-reward-title">
        Belöning för familjen
      </h3>
      <p>
        Barnen ser texten i spelet. Den ligger kvar här tills du markerat den
        som utdelad.
      </p>
      {boss.rewardGiven ? (
        <p className="parent-ok" role="status">
          <Icon name="check" size={26} /> Belöningen är utdelad.
        </p>
      ) : (
        <>
          <label className="parent-field">
            <span>Vad får familjen om bossen besegras?</span>
            <input
              aria-label="Familjens belöning"
              placeholder="Till exempel glass på lördag"
              maxLength={MAX_REWARD}
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <p className="parent-note" aria-hidden="true">
            {draft.length}/{MAX_REWARD} tecken
          </p>
          <div className="parent-row">
            <BigButton
              variant="success"
              disabled={!dirty}
              onClick={() => {
                updateBoss(boss.weekStart, { familyReward: draft })
                setDraft(draft.trim())
              }}
            >
              Spara
            </BigButton>
            {saved !== '' && (
              <BigButton
                variant="secondary"
                onClick={() => {
                  updateBoss(boss.weekStart, { familyReward: null })
                  setDraft('')
                }}
              >
                Ta bort belöningen
              </BigButton>
            )}
          </div>
          <p role="status" className={dirty ? 'parent-warning' : 'parent-ok'}>
            {dirty ? (
              'Ändringen är inte sparad än.'
            ) : saved !== '' ? (
              <>
                <Icon name="check" size={26} /> Sparad: {saved}
              </>
            ) : (
              'Ingen belöning vald än.'
            )}
          </p>
        </>
      )}
    </section>
  )
}

function PendingRewards({ pending }: { pending: WeeklyBoss[] }) {
  const updateBoss = useGameStore((s) => s.updateBoss)
  return (
    <section className="parent-card" aria-labelledby="boss-pending-title">
      <h3 className="parent-section-title" id="boss-pending-title">
        Vunna belöningar att dela ut
      </h3>
      {pending.length === 0 ? (
        <p className="parent-note">Inga belöningar väntar på att delas ut.</p>
      ) : (
        <ul className="parent-pending">
          {pending.map((b) => (
            <li key={b.weekStart} className="parent-pending-row">
              <div className="parent-pending-info">
                <strong>{BOSS_NAMES[b.bossId]}</strong>
                <span>{weekLabel(b.weekStart)}</span>
                <span className="parent-pending-text">{b.familyReward}</span>
              </div>
              <BigButton
                variant="success"
                aria-label={`Markera som utdelad: ${BOSS_NAMES[b.bossId]}, ${weekLabel(b.weekStart)}`}
                onClick={() => updateBoss(b.weekStart, { rewardGiven: true })}
              >
                Markera som utdelad
              </BigButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function BossTab() {
  const { today } = useClock()
  const bosses = useGameStore((s) => s.bosses)
  const chores = useGameStore((s) => s.chores)
  const completions = useGameStore((s) => s.completions)
  const children = useGameStore((s) => s.children)

  const boss = getCurrentBoss(bosses, today)
  const pending = useMemo(() => getPendingRewards(bosses), [bosses])
  const possible = useMemo(
    () =>
      possibleTreats(
        chores,
        completions,
        children.map((c) => c.id),
        today,
      ),
    [chores, completions, children, today],
  )
  const defeated = boss !== null && boss.defeatedAt !== null
  const daysLeft = daysLeftInWeek(today)

  return (
    <div>
      <section className="parent-card" aria-labelledby="boss-week-title">
        <h3 className="parent-section-title" id="boss-week-title">
          Veckans boss
        </h3>
        {boss === null ? (
          <p>
            Det finns ingen boss den här veckan. En ny kommer på måndag om det
            finns uppdrag att göra.
          </p>
        ) : (
          <div className="parent-boss-head">
            <BossArt bossId={boss.bossId} state={bossState(boss)} size={96} />
            <div>
              <p className="parent-boss-name">{BOSS_NAMES[boss.bossId]}</p>
              {defeated ? (
                <p className="parent-ok">
                  <Icon name="check" size={26} /> Besegrad! Barnen vann den här
                  veckan.
                </p>
              ) : (
                <>
                  <p className="parent-warnrow">
                    <Icon name="heart" size={26} />
                    <span>
                      {boss.maxHp - boss.damage} av {boss.maxHp} hjärtan kvar
                    </span>
                  </p>
                  <p>
                    {daysLeft === 1
                      ? '1 dag kvar (idag är sista dagen)'
                      : `${daysLeft} dagar kvar`}
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </section>
      {boss !== null && !defeated && (
        <HeartsCard
          key={`hearts-${boss.weekStart}`}
          boss={boss}
          possible={possible}
        />
      )}
      {boss !== null && (
        <RewardCard key={`reward-${boss.weekStart}`} boss={boss} />
      )}
      <PendingRewards pending={pending} />
    </div>
  )
}
