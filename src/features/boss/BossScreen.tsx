import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { SpeakButton } from '../../components/SpeakButton'
import {
  BOSS_NAMES,
  chargesFor,
  getCurrentBoss,
  getPendingRewards,
  getPreviousBoss,
  getUnopenedChests,
} from '../../lib/game/boss'
import { weekStart } from '../../lib/game/dates'
import { getStage } from '../../lib/game/growth'
import { getMood } from '../../lib/game/mood'
import { playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import type { BossId, Child, ISODate, WeeklyBoss } from '../../lib/types'
import { lineText, say, stopVoice } from '../../lib/voice'
import { LINES, type LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { Celebration } from '../kid/Celebration'
import { useClock } from '../app/useClock'
import { PetArt } from '../pet/art'
import { BossArt } from './art'
import {
  bossArtSize,
  bossState,
  chooseLines,
  daysLabel,
  hasChestThisWeek,
  heartFraction,
  heartsLeft,
  heartsText,
  isDefeated,
  isWideLayout,
  petSizeFor,
  weekDays,
} from './bossView'
import { useViewport } from './useViewport'
import './boss.css'

const HIT_MS = 600
const FLY_MS = 500
const WIGGLE_MS = 500

export function BossScreen({ childId }: { childId: string }) {
  const child = useGameStore((s) => s.children.find((c) => c.id === childId))
  if (!child) return null
  return <BossView child={child} />
}

function Hearts({ boss }: { boss: WeeklyBoss }) {
  const left = heartsLeft(boss)
  return (
    <div
      className="bossview-hearts"
      role="progressbar"
      aria-label="Hjärtan kvar"
      aria-valuemin={0}
      aria-valuemax={boss.maxHp}
      aria-valuenow={left}
      aria-valuetext={heartsText(boss)}
    >
      <Icon name="heart" size={32} />
      <span className="bossview-hearts-count" aria-hidden="true">
        {left}
      </span>
      <span className="bossview-bar" aria-hidden="true">
        <span
          className="bossview-bar-fill"
          style={{ width: `${Math.round(heartFraction(boss) * 100)}%` }}
        />
      </span>
    </div>
  )
}

function Days({ today }: { today: ISODate }) {
  return (
    <div className="bossview-days" role="img" aria-label={daysLabel(today)}>
      {weekDays(today).map((d, i) => (
        <span
          key={i}
          className={`bossview-day bossview-day-${d.status}`}
          aria-hidden="true"
        >
          <Icon name="moon" size={22} />
          <span className="bossview-day-letter">{d.letter}</span>
        </span>
      ))}
    </div>
  )
}

function Parcel({ heading, text }: { heading: string; text: string }) {
  return (
    <div className="bossview-parcel">
      <Icon name="reward" size={40} />
      <div className="bossview-parcel-text">
        <p className="bossview-parcel-heading">{heading}</p>
        <p className="bossview-parcel-reward">{text}</p>
      </div>
      <SpeakButton text={text} />
    </div>
  )
}

function Family({
  kids,
  today,
  size,
  celebrate,
  activeId,
  bossId,
  charges,
  flying,
  wiggle,
  fly,
  onTap,
}: {
  kids: Child[]
  today: ISODate
  size: number
  /** After the win everyone is happy. */
  celebrate: boolean
  /** The child whose monster can be tapped. */
  activeId: string
  /** null: there is nothing to tap (no boss, or it is gone). */
  bossId: BossId | null
  charges: number
  flying: number[]
  wiggle: boolean
  fly: { x: number; y: number }
  onTap: () => void
}) {
  return (
    <div className="bossview-family">
      {kids.map((c) => {
        const art = (
          <>
            <span className="bossview-bubbles" aria-hidden="true">
              <span className="bossview-bubble" />
              <span className="bossview-bubble" />
              <span className="bossview-bubble" />
              <span className="bossview-bubble" />
            </span>
            <PetArt
              species={c.pet.species}
              stage={getStage(c.pet.treatsEaten)}
              mood={celebrate ? 'happy' : getMood(c.pet.lastFedOn, today)}
              color={c.pet.color}
              size={size}
            />
          </>
        )
        if (c.id !== activeId || !bossId) {
          return (
            <div key={c.id} className="bossview-pet">
              {art}
            </div>
          )
        }
        return (
          <div
            key={c.id}
            className="bossview-pet"
            style={
              { '--fx': `${fly.x}px`, '--fy': `${fly.y}px` } as CSSProperties
            }
          >
            <button
              type="button"
              className={`bossview-pet-button${wiggle ? ' bossview-pet-wiggle' : ''}${charges > 0 ? ' bossview-pet-ready' : ''}`}
              aria-label={`Blås en bubbla på ${BOSS_NAMES[bossId]}`}
              onClick={onTap}
            >
              {art}
              <span className="bossview-charge" aria-hidden="true">
                <Icon name="bubble" size={24} />
                <span>{charges}</span>
              </span>
            </button>
            {flying.map((id) => (
              <span key={id} className="bossview-shot" aria-hidden="true" />
            ))}
          </div>
        )
      })}
    </div>
  )
}

function BossView({ child }: { child: Child }) {
  const { today } = useClock()
  const allChildren = useGameStore((s) => s.children)
  const bosses = useGameStore((s) => s.bosses)
  const go = useNav((s) => s.go)
  const attackBoss = useGameStore((s) => s.attackBoss)
  const { width, height } = useViewport()

  const boss = getCurrentBoss(bosses, today)
  const previous = getPreviousBoss(bosses, today)
  const chestThisWeek = hasChestThisWeek(bosses, boss, child.id)
  const chestWaiting = getUnopenedChests(bosses, child.id).length > 0
  const charges = chargesFor(boss, child.id)
  const lines = chooseLines({ boss, previous, chestThisWeek, charges })
  const defeated = boss ? isDefeated(boss) : false
  const currentWeek = weekStart(today)
  const oldRewards = getPendingRewards(bosses).filter(
    (b) => b.weekStart !== currentWeek,
  )

  // Tapping the boss is only a joke: it never touches the hearts. Hearts only
  // go when a child taps their own monster.
  const [hit, setHit] = useState(false)
  const hitTimer = useRef<number | null>(null)
  const onHit = () => {
    playSound('hit')
    if (hitTimer.current !== null) window.clearTimeout(hitTimer.current)
    setHit(true)
    hitTimer.current = window.setTimeout(() => {
      hitTimer.current = null
      setHit(false)
    }, HIT_MS)
  }
  const [flying, setFlying] = useState<number[]>([])
  const [wiggle, setWiggle] = useState(false)
  const [won, setWon] = useState<string | null | undefined>(undefined)
  const shotSeq = useRef(0)
  const timers = useRef<number[]>([])
  const wiggleTimer = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (hitTimer.current !== null) window.clearTimeout(hitTimer.current)
      if (wiggleTimer.current !== null) window.clearTimeout(wiggleTimer.current)
      timers.current.forEach((t) => window.clearTimeout(t))
    },
    [],
  )

  const onPetTap = () => {
    unlockAudio()
    if (charges <= 0) {
      if (wiggleTimer.current !== null) window.clearTimeout(wiggleTimer.current)
      setWiggle(false)
      // Restart the animation on a quick second tap.
      window.requestAnimationFrame(() => setWiggle(true))
      wiggleTimer.current = window.setTimeout(() => {
        wiggleTimer.current = null
        setWiggle(false)
      }, WIGGLE_MS)
      return
    }
    const res = attackBoss(child.id)
    if (!res.hit) return
    const reward = boss?.familyReward ?? null
    onHit()
    shotSeq.current += 1
    const id = shotSeq.current
    setFlying((f) => [...f, id])
    timers.current.push(
      window.setTimeout(
        () => setFlying((f) => f.filter((x) => x !== id)),
        FLY_MS,
      ),
    )
    navigator.vibrate?.(30)
    if (res.defeated) {
      setWon(reward)
      playSound('victory')
    }
  }

  const closeWon = () => {
    stopVoice()
    setWon(undefined)
  }
  const goToRoom = () => {
    stopVoice()
    setWon(undefined)
    go({ name: 'pet', childId: child.id })
  }

  // Nothing is said by itself. Leaving the attic stops a line that is being
  // listened to.
  useEffect(() => () => stopVoice(), [])

  const speak = (id: LineId) => () => say(id)
  const artSize = bossArtSize(width, height, defeated)
  const wide = isWideLayout(width, height)
  const fly = wide
    ? { x: -Math.round(width * 0.28), y: -Math.round(height * 0.08) }
    : { x: 0, y: -Math.round(artSize * 0.6 + 70) }
  const bossSize = Math.round(
    Math.max(90, Math.min(height * 0.17, width * 0.5, 220)),
  )
  const rowPets = Math.round(
    Math.max(
      48,
      Math.min(
        (Math.min(width, 640) - 32) / Math.max(1, allChildren.length) - 8,
        height * (height >= 740 ? 0.15 : 0.1),
        140,
      ),
    ),
  )
  const roomLabel = chestWaiting
    ? 'Till mitt rum, en skattkista väntar'
    : undefined

  return (
    <Screen scene="attic" title={boss ? BOSS_NAMES[boss.bossId] : 'Vinden'}>
      <div className="bossview">
        <section className="bossview-stage">
          {boss ? (
            <button
              type="button"
              className="bossview-boss"
              aria-label={BOSS_NAMES[boss.bossId]}
              onClick={onHit}
            >
              <BossArt
                bossId={boss.bossId}
                state={bossState(boss)}
                size={artSize}
                hit={hit}
              />
            </button>
          ) : (
            <div className="bossview-empty" aria-hidden="true">
              <Icon name="attic" size={Math.round(artSize * 0.7)} />
            </div>
          )}
          {boss && !defeated && <Hearts boss={boss} />}
        </section>

        <section className="bossview-side">
          <Family
            kids={allChildren}
            today={today}
            size={petSizeFor(allChildren.length, width, height, defeated)}
            celebrate={defeated}
            activeId={child.id}
            bossId={boss && !defeated ? boss.bossId : null}
            charges={charges}
            flying={flying}
            wiggle={wiggle}
            fly={fly}
            onTap={onPetTap}
          />

          <div className="bossview-notes">
            <div className="bossview-note bossview-note-row">
              <p>{LINES[lines.main]}</p>
              <SpeakButton
                text={LINES[lines.main]}
                onSpeak={speak(lines.main)}
              />
            </div>
            {lines.extra && (
              <div className="bossview-note bossview-note-row">
                <p>{LINES[lines.extra]}</p>
                <SpeakButton
                  text={LINES[lines.extra]}
                  onSpeak={speak(lines.extra)}
                />
              </div>
            )}
          </div>

          {boss && !defeated && <Days today={today} />}

          {boss?.familyReward && (
            <Parcel
              heading={defeated ? 'Ni har vunnit!' : 'Att se fram emot'}
              text={boss.familyReward}
            />
          )}
          {oldRewards.map((b) => (
            <Parcel
              key={b.weekStart}
              heading="Ni har vunnit!"
              text={b.familyReward ?? ''}
            />
          ))}

          <nav className="bossview-nav" aria-label="Gå vidare">
            <BigButton
              variant="secondary"
              className="bossview-navbtn"
              icon={<Icon name="line" size={40} />}
              onClick={() => go({ name: 'chores', childId: child.id })}
            >
              Mina uppdrag
            </BigButton>
            <BigButton
              variant="secondary"
              className="bossview-navbtn"
              aria-label={roomLabel}
              icon={
                chestWaiting ? (
                  <Icon
                    name="chest"
                    size={40}
                    className="bossview-chest-icon"
                  />
                ) : (
                  <Icon name="door" size={40} />
                )
              }
              onClick={() => go({ name: 'pet', childId: child.id })}
            >
              Till mitt rum
            </BigButton>
          </nav>
        </section>
      </div>

      {won !== undefined && boss && (
        <Celebration label="Vinden är ren" onClose={closeWon}>
          <div className="kid-victory-boss">
            <BossArt bossId={boss.bossId} state="gone" size={bossSize} />
          </div>
          <div className="kid-victory-pets">
            {allChildren.map((c) => (
              <PetArt
                key={c.id}
                species={c.pet.species}
                stage={getStage(c.pet.treatsEaten)}
                mood="happy"
                color={c.pet.color}
                size={rowPets}
              />
            ))}
          </div>
          <div className="kid-note kid-overlay-row">
            <p className="kid-overlay-text">{lineText('boss.won')}</p>
            <SpeakButton
              text={lineText('boss.won')}
              onSpeak={() => say('boss.won')}
            />
          </div>
          {won && (
            <div className="kid-note kid-reward">
              <Icon name="reward" size={44} />
              <span className="kid-reward-text">{won}</span>
              <SpeakButton text={won} />
            </div>
          )}
          <div className="kid-party-actions">
            <BigButton
              variant="success"
              icon={<Icon name="party" size={40} />}
              className="kid-overlay-ok kid-btn-mustard"
              onClick={closeWon}
              autoFocus
            >
              Juhu!
            </BigButton>
            <BigButton
              variant="secondary"
              icon={<Icon name="chest" size={40} />}
              onClick={goToRoom}
            >
              Till mitt rum
            </BigButton>
          </div>
        </Celebration>
      )}
    </Screen>
  )
}
