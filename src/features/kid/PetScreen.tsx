import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent } from 'react'
import { BigButton } from '../../components/BigButton'
import {
  GrowthRuler,
  Rug,
  SkyWindow,
  ThoughtBubble,
  TreatBowl,
  type WallPattern,
} from '../../components/house'
import { Icon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { SpeakButton } from '../../components/SpeakButton'
import {
  chargesFor,
  getCurrentBoss,
  getUnopenedChests,
} from '../../lib/game/boss'
import { getStageProgress, STAGE_NAMES } from '../../lib/game/growth'
import { getMood } from '../../lib/game/mood'
import { playPetSound, playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import type { Mood, Species, Stage } from '../../lib/types'
import { lineText, petLineId, say, stopVoice } from '../../lib/voice'
import type { LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { useClock } from '../app/useClock'
import { readyLabel } from '../boss/bossView'
import { PetArt } from '../pet/art'
import { Celebration } from './Celebration'
import { FEELING } from './feeling'
import {
  partyPetSize,
  roomLayout,
  thoughtHeightFor,
  thoughtWidth,
  useViewport,
} from './viewport'
import './kid.css'

const MAX_SHOWN = 6
const MAX_SHOWN_PHONE = 4
const FLY_MS = 500
const CHEW_MS = 900
const BUILDUP_MS = 1200
const TAP_ANIM_MS = 600
const DRAG_THRESHOLD = 10

const PATTERN: Record<Species, WallPattern> = {
  dammis: 'tufts',
  bubblis: 'bubbles',
  moppis: 'yarn',
}

/** What the monster wants, in pictures only. The egg wants nothing. */
const THOUGHT: Record<
  Mood,
  { icon: 'heart' | 'treat' | 'moon'; label: string }
> = {
  happy: { icon: 'heart', label: 'Monstret är glatt' },
  hungry: { icon: 'treat', label: 'Monstret vill ha godis' },
  sleeping: { icon: 'moon', label: 'Monstret sover' },
}

function reducedMotion(): boolean {
  return (
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true
  )
}

function evolveLineId(stage: Stage): LineId {
  return `evolve.${Math.min(4, Math.max(1, stage))}` as LineId
}

interface Flying {
  x: number
  y: number
  dx: number
  dy: number
}

interface Drag {
  index: number
  startX: number
  startY: number
  dx: number
  dy: number
  moved: boolean
  released: boolean
}

/** The pet's own room: wall with window and growth ruler, floor with rug and bowl. */
export function PetScreen({ childId }: { childId: string }) {
  const child = useGameStore((s) => s.children.find((c) => c.id === childId))
  const bosses = useGameStore((s) => s.bosses)
  const feedPet = useGameStore((s) => s.feedPet)
  const openChest = useGameStore((s) => s.openChest)
  const go = useNav((s) => s.go)
  const { today: day, hour } = useClock()
  const vp = useViewport()

  const petRef = useRef<HTMLButtonElement>(null)
  const busy = useRef(false)
  const justDragged = useRef(false)
  const timers = useRef<number[]>([])
  const [flying, setFlying] = useState<Flying | null>(null)
  const [chewing, setChewing] = useState(false)
  const [hearts, setHearts] = useState(0)
  const [evolution, setEvolution] = useState<{
    from: Stage
    to: Stage
    phase: 'build' | 'reveal'
  } | null>(null)
  // The store evolves the pet on the last bite. Keep showing the old stage until
  // the party reveals the new one, so the surprise isn't spoiled.
  const [heldStage, setHeldStage] = useState<Stage | null>(null)
  const [chestOverlay, setChestOverlay] = useState(false)
  const chestLock = useRef(false)
  const tapTimer = useRef<number | undefined>(undefined)
  const [drag, setDrag] = useState<Drag | null>(null)

  useEffect(() => {
    const list = timers.current
    busy.current = false
    return () => {
      list.forEach((t) => window.clearTimeout(t))
      list.length = 0
      window.clearTimeout(tapTimer.current)
      busy.current = false
      chestLock.current = false
    }
  }, [])

  if (!child) return null

  const { pet } = child
  const actual = getStageProgress(pet.treatsEaten)
  const stage =
    heldStage === null ? actual : { ...actual, stage: heldStage, fraction: 1 }
  const mood = getMood(pet.lastFedOn, day)
  const pocket = pet.treatsInPocket
  const shown = Math.min(pocket, vp.w < 600 ? MAX_SHOWN_PHONE : MAX_SHOWN)
  const extra = pocket - shown
  const chests = getUnopenedChests(bosses, childId)
  const ready = chargesFor(getCurrentBoss(bosses, day), childId)

  // The narrator's help note. Its listen button says exactly this line.
  const lineId: LineId = petLineId({
    stage: stage.stage,
    mood,
    hasTreats: pocket > 0,
  })
  const help = lineText(lineId)
  const thought = stage.stage === 0 ? null : THOUGHT[mood]
  const bubbleW = thought ? thoughtWidth(vp) : 0

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const reveal = (from: Stage, to: Stage) => {
    setHeldStage(null)
    setEvolution({ from, to, phase: 'reveal' })
    playSound('evolve')
  }

  const closeEvolution = () => {
    stopVoice()
    setEvolution(null)
  }

  const onPetTap = () => {
    if (busy.current || evolution || chestOverlay) return
    unlockAudio()
    if (stage.stage === 0) playSound('tap')
    else playPetSound(pet.species, FEELING[mood])
    // A sleeping monster makes its sleepy sound but does not wake or jump.
    if (stage.stage > 0 && mood === 'sleeping') return
    const el = petRef.current
    if (el) {
      const cls = stage.stage === 0 ? 'kid-pet-wobble' : 'kid-pet-jump'
      el.classList.remove('kid-pet-wobble', 'kid-pet-jump')
      void el.offsetWidth // restart the animation
      el.classList.add(cls)
      window.clearTimeout(tapTimer.current)
      tapTimer.current = window.setTimeout(
        () => el.classList.remove(cls),
        TAP_ANIM_MS,
      )
    }
  }

  const doFeed = () => {
    const res = feedPet(childId)
    if (!res.ok) {
      busy.current = false
      return
    }
    if (res.evolved) setHeldStage(stage.stage)
    navigator.vibrate?.(30)
    playSound('chew')
    setChewing(true)
    setHearts((h) => h + 1)
    later(() => setHearts(0), 1300)
    later(() => {
      setChewing(false)
      busy.current = false
      if (res.evolved) {
        const from = stage.stage
        if (reducedMotion()) {
          reveal(from, res.stage)
        } else {
          setEvolution({ from, to: res.stage, phase: 'build' })
          later(() => reveal(from, res.stage), BUILDUP_MS)
        }
      } else {
        // Chewed and happy. When it evolves the fanfare plays instead.
        playPetSound(pet.species, 'happy')
      }
    }, CHEW_MS)
  }

  const startFeed = (from: HTMLElement | null) => {
    if (busy.current || pocket <= 0) return
    busy.current = true
    playSound('treat')
    if (reducedMotion() || !from || !petRef.current) {
      doFeed()
      return
    }
    const a = from.getBoundingClientRect()
    const b = petRef.current.getBoundingClientRect()
    const ax = a.left + a.width / 2
    const ay = a.top + a.height / 2
    setFlying({
      x: ax,
      y: ay,
      dx: b.left + b.width / 2 - ax,
      dy: b.top + b.height / 2 - ay,
    })
    later(() => {
      setFlying(null)
      doFeed()
    }, FLY_MS)
  }

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, index: number) => {
    if (busy.current) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    justDragged.current = false
    setDrag({
      index,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      moved: false,
      released: false,
    })
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    setDrag((d) => {
      if (!d || d.released) return d
      const dx = e.clientX - d.startX
      const dy = e.clientY - d.startY
      return {
        ...d,
        dx,
        dy,
        moved: d.moved || Math.hypot(dx, dy) > DRAG_THRESHOLD,
      }
    })
  }

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return
    if (!drag.moved) {
      setDrag(null)
      return
    }
    justDragged.current = true
    const r = petRef.current?.getBoundingClientRect()
    const over =
      !!r &&
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    if (over && !busy.current && pocket > 0) {
      busy.current = true
      playSound('treat')
      setDrag(null)
      doFeed()
      return
    }
    // snap back
    setDrag({ ...drag, dx: 0, dy: 0, released: true })
    later(() => setDrag(null), 250)
  }

  const onTreatClick = (e: MouseEvent<HTMLButtonElement>) => {
    unlockAudio()
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    startFeed(e.currentTarget)
  }

  const onChestTap = () => {
    const oldest = chests[0]
    if (!oldest || chestLock.current || busy.current || evolution) return
    unlockAudio()
    chestLock.current = true
    const res = openChest(childId, oldest.weekStart)
    if (!res.ok) {
      chestLock.current = false
      return
    }
    navigator.vibrate?.(40)
    playSound('chest')
    setChestOverlay(true)
  }

  const closeChest = () => {
    stopVoice()
    chestLock.current = false
    setChestOverlay(false)
  }

  const leaveTo = (screen: Parameters<typeof go>[0]) => {
    stopVoice()
    go(screen)
  }

  const { pet: petSize, rug: rugSize } = roomLayout(
    vp,
    chests.length > 0,
    thought ? thoughtHeightFor(bubbleW) : 0,
  )
  const party = partyPetSize(vp, 0.34)
  const evolveId = evolution ? evolveLineId(evolution.to) : null

  return (
    <Screen
      scene="room"
      pattern={PATTERN[pet.species]}
      title={pet.name}
      tint={child.color}
    >
      <div className="kid-room">
        <div className="kid-wall">
          {vp.w >= 600 && (
            <div className="kid-wall-window">
              <SkyWindow hour={hour} size={vp.h >= 900 ? 170 : 130} />
            </div>
          )}
          <div className="kid-wall-note">
            <div className="kid-note kid-help">
              <p>{help}</p>
              <SpeakButton text={help} onSpeak={() => say(lineId)} />
            </div>
          </div>
          <div className="kid-wall-ruler">
            <GrowthRuler
              stageNames={STAGE_NAMES}
              stage={stage.stage}
              fraction={stage.fraction}
              color={pet.color}
              label="Växt"
            />
          </div>
        </div>

        <div className="kid-floor">
          <div className="kid-floor-row">
            <div
              className="kid-rug-slot"
              style={{ width: rugSize } as CSSProperties}
            >
              {thought && (
                <div
                  className="kid-thought-row"
                  style={{ '--thought-w': `${bubbleW}px` } as CSSProperties}
                >
                  <ThoughtBubble label={thought.label}>
                    <Icon name={thought.icon} size={48} />
                  </ThoughtBubble>
                </div>
              )}
              <Rug color={pet.color}>
                <div className="kid-pet-stage">
                  <button
                    type="button"
                    ref={petRef}
                    className="kid-pet-tap"
                    aria-label={`Klappa ${pet.name}`}
                    onClick={onPetTap}
                  >
                    <PetArt
                      species={pet.species}
                      stage={stage.stage}
                      mood={mood}
                      color={pet.color}
                      size={petSize}
                      chewing={chewing}
                    />
                  </button>
                  {hearts > 0 && (
                    <div className="kid-hearts" aria-hidden="true" key={hearts}>
                      <span style={{ left: '20%' }}>
                        <Icon name="heart" size={40} />
                      </span>
                      <span style={{ left: '48%', animationDelay: '0.15s' }}>
                        <Icon name="heart" size={40} />
                      </span>
                      <span style={{ left: '74%', animationDelay: '0.3s' }}>
                        <Icon name="heart" size={40} />
                      </span>
                    </div>
                  )}
                </div>
              </Rug>
            </div>
            <div className="kid-side">
              {chests.length > 0 && (
                <button
                  type="button"
                  className="kid-chest"
                  aria-label="Öppna skattkistan"
                  onClick={onChestTap}
                >
                  <Icon name="chest" size={84} />
                </button>
              )}
              <div
                className="kid-bowl"
                role="group"
                aria-label={`Godis till ${pet.name}`}
              >
                <TreatBowl empty={pocket === 0}>
                  {Array.from({ length: shown }, (_, i) => {
                    const active = drag?.index === i ? drag : null
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`kid-treat ${active ? 'kid-treat-drag' : ''} ${
                          active?.released ? 'kid-treat-snap' : ''
                        }`}
                        style={
                          active
                            ? {
                                transform: `translate(${active.dx}px, ${active.dy}px) scale(1.2)`,
                              }
                            : undefined
                        }
                        aria-label={`Ge godis till ${pet.name}`}
                        onClick={onTreatClick}
                        onPointerDown={(e) => onPointerDown(e, i)}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={() => setDrag(null)}
                      >
                        <Icon name="treat" size={48} />
                      </button>
                    )
                  })}
                </TreatBowl>
                {extra > 0 && <span className="kid-treat-extra">+{extra}</span>}
              </div>
            </div>
          </div>

          <div className="kid-signposts">
            <BigButton
              variant="secondary"
              className="kid-signpost"
              icon={<Icon name="line" size={38} />}
              onClick={() => leaveTo({ name: 'chores', childId })}
            >
              Mina uppdrag
            </BigButton>
            <BigButton
              variant="secondary"
              className={`kid-signpost${ready > 0 ? ' kid-ready' : ''}`}
              aria-label={ready > 0 ? readyLabel(ready) : undefined}
              icon={<Icon name="attic" size={38} />}
              onClick={() => leaveTo({ name: 'boss', childId })}
            >
              Vinden
              {ready > 0 && (
                <span className="kid-ready-badge" aria-hidden="true">
                  <Icon name="bubble" size={18} />
                  {ready}
                </span>
              )}
            </BigButton>
          </div>
        </div>
      </div>

      {flying && (
        <span
          className="kid-flying-treat"
          aria-hidden="true"
          style={
            {
              left: flying.x,
              top: flying.y,
              '--dx': `${flying.dx}px`,
              '--dy': `${flying.dy}px`,
            } as CSSProperties
          }
        >
          <Icon name="treat" size={52} />
        </span>
      )}

      {evolution && evolveId && (
        <Celebration
          label="Monstret växte"
          confetti={evolution.phase === 'reveal'}
          dismissable={evolution.phase === 'reveal'}
          onClose={closeEvolution}
        >
          {evolution.phase === 'build' ? (
            <div className="kid-party-pet">
              <div className="kid-spot" aria-hidden="true" />
              <div className="kid-shake kid-old-glow">
                <PetArt
                  species={pet.species}
                  stage={evolution.from}
                  mood="happy"
                  color={pet.color}
                  size={party}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="kid-party-pet">
                <div className="kid-spot" aria-hidden="true" />
                <div className="kid-reveal">
                  <PetArt
                    species={pet.species}
                    stage={evolution.to}
                    mood="happy"
                    color={pet.color}
                    size={party}
                  />
                </div>
              </div>
              <div className="kid-note kid-overlay-row">
                <p className="kid-overlay-text">{lineText(evolveId)}</p>
                <SpeakButton
                  text={lineText(evolveId)}
                  onSpeak={() => say(evolveId)}
                />
              </div>
              <BigButton
                variant="success"
                icon={<Icon name="party" size={40} />}
                className="kid-overlay-ok kid-btn-mustard"
                onClick={closeEvolution}
                autoFocus
              >
                Juhu!
              </BigButton>
            </>
          )}
        </Celebration>
      )}

      {chestOverlay && (
        <Celebration label="Skattkistan" onClose={closeChest}>
          <div className="kid-chest-open">
            <Icon name="chestOpen" size={Math.min(party, 200)} />
            <div className="kid-chest-treats" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} style={{ animationDelay: `${i * 0.15}s` }}>
                  <Icon name="treat" size={64} />
                </span>
              ))}
            </div>
          </div>
          <div className="kid-note kid-overlay-row">
            <p className="kid-overlay-text">{lineText('chest.opened')}</p>
            <SpeakButton
              text={lineText('chest.opened')}
              onSpeak={() => say('chest.opened')}
            />
          </div>
          <BigButton
            variant="success"
            icon={<Icon name="party" size={40} />}
            className="kid-overlay-ok kid-btn-mustard"
            onClick={closeChest}
            autoFocus
          >
            Juhu!
          </BigButton>
        </Celebration>
      )}
    </Screen>
  )
}
