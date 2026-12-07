import { useEffect, useMemo, useRef, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { ChoreTag, ClothesLine, EnvelopeTag } from '../../components/house'
import { ChoreIcon, Icon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { SpeakButton } from '../../components/SpeakButton'
import { chargesFor, getCurrentBoss } from '../../lib/game/boss'
import { getStage } from '../../lib/game/growth'
import { getTodaysChores } from '../../lib/game/schedule'
import { getDailyPuzzles } from '../../lib/puzzles/daily'
import { playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import type { BossId, Chore } from '../../lib/types'
import {
  choreLineId,
  lineText,
  pickLine,
  say,
  sayText,
  stopVoice,
} from '../../lib/voice'
import type { LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { useClock } from '../app/useClock'
import { BossArt } from '../boss/art'
import { readyLabel } from '../boss/bossView'
import { PetArt } from '../pet/art'
import { Celebration } from './Celebration'
import { mixLine } from './mixLine'
import { partyPetSize, useViewport } from './viewport'
import './kid.css'

const POP_MS = 1400
const ALL_DONE_DELAY_MS = 700
const DOUBLE_TAP_MS = 600
const PRAISE_MS = 12_000
const ENVELOPE_DELAY_MS = 600
const ARRIVE_MS = 3000

/** The one paper note after a chore. The text is chosen once per completion. */
interface Praise {
  id: number
  lineId: LineId
  charged: number
  bossId: BossId
  arrived: boolean
}

type Party = 'allDone' | null

export function ChoresScreen({ childId }: { childId: string }) {
  const child = useGameStore((s) => s.children.find((c) => c.id === childId))
  const chores = useGameStore((s) => s.chores)
  const completions = useGameStore((s) => s.completions)
  const bosses = useGameStore((s) => s.bosses)
  const puzzleResults = useGameStore((s) => s.puzzleResults)
  const completeChore = useGameStore((s) => s.completeChore)
  const go = useNav((s) => s.go)
  const { today: day } = useClock()
  const vp = useViewport()
  // choreId -> treats just earned (drives the pop + floating reward)
  const [popped, setPopped] = useState<Record<string, number>>({})
  const [party, setPartyState] = useState<Party>(null)
  const [praise, setPraise] = useState<Praise | null>(null)
  // Pressing listen restarts the time the note stays.
  const [listens, setListens] = useState(0)
  // `${day}:${slot}` of the envelopes that just arrived.
  const [arriving, setArriving] = useState<string[]>([])
  const praiseSeq = useRef(0)
  const praiseRef = useRef<HTMLDivElement>(null)
  // What is on screen right now, readable synchronously, and the parties that
  // wait for their turn. Quick taps can earn several at almost the same time.
  const partyRef = useRef<Party>(null)
  const waiting = useRef<(() => void)[]>([])
  // A party that follows another ignores closing for a moment, so a
  // double-tap on "Juhu!" doesn't close it before the child has seen it.
  const closableAt = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const list = timers.current
    return () => {
      list.forEach((t) => window.clearTimeout(t))
      list.length = 0
    }
  }, [])

  // The note leaves after a while, unless someone listens to it.
  useEffect(() => {
    if (!praise) return
    const t = window.setTimeout(() => setPraise(null), PRAISE_MS)
    return () => window.clearTimeout(t)
  }, [praise, listens])

  useEffect(() => {
    if (praise) praiseRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [praise])

  const envelopes = useMemo(
    () =>
      child
        ? getDailyPuzzles({
            child,
            chores,
            completions,
            results: puzzleResults,
            today: day,
          })
        : [],
    [child, chores, completions, puzzleResults, day],
  )

  if (!child) return null

  const entries = getTodaysChores(chores, completions, childId, day)
  const allDone = entries.length > 0 && entries.every((e) => e.done)
  const pocket = child.pet.treatsInPocket
  const items = mixLine(entries.length, envelopes.length)
  const ready = chargesFor(getCurrentBoss(bosses, day), childId)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const setParty = (p: Party) => {
    partyRef.current = p
    setPartyState(p)
  }

  const showAllDone = () => {
    setParty('allDone')
    playSound('allDone')
  }

  // One celebration at a time: the rest wait until the current one is closed.
  const celebrate = (show: () => void) => {
    if (partyRef.current === null) show()
    else waiting.current.push(show)
  }

  const closeParty = () => {
    if (Date.now() < closableAt.current) return
    stopVoice()
    const next = waiting.current.shift()
    if (next) {
      closableAt.current = Date.now() + DOUBLE_TAP_MS
      next()
    } else {
      setParty(null)
    }
  }

  const goToRoom = () => {
    waiting.current = []
    stopVoice()
    go({ name: 'pet', childId })
  }

  const closePraise = () => {
    stopVoice()
    setPraise(null)
  }

  const listenTo = (id: LineId) => () => {
    say(id)
    setListens((n) => n + 1)
  }

  const openEnvelope = (slot: number) => {
    unlockAudio()
    playSound('envelope')
    stopVoice()
    go({ name: 'puzzle', childId, slot })
  }

  const onTap = (chore: Chore) => {
    unlockAudio()
    const slotsBefore = new Set(envelopes.map((e) => e.slot))
    const res = completeChore(childId, chore.id)
    if (!res.ok) return
    setPopped((p) => ({ ...p, [chore.id]: res.treats }))
    later(() => {
      setPopped((p) => {
        const next = { ...p }
        delete next[chore.id]
        return next
      })
    }, POP_MS)
    playSound('done')
    navigator.vibrate?.(50)

    const st = useGameStore.getState()
    const boss = getCurrentBoss(st.bosses, day)
    const bossId: BossId = boss?.bossId ?? 'dammrattekungen'

    // Envelopes that did not hang here a moment ago.
    const fresh = getDailyPuzzles({
      child: st.children.find((c) => c.id === childId) ?? child,
      chores: st.chores,
      completions: st.completions,
      results: st.puzzleResults,
      today: day,
    }).filter((e) => !e.solved && !slotsBefore.has(e.slot))

    // The bonus is already saved; the party only celebrates it.
    if (res.bonus > 0) {
      // A party instead of the note. Bubbles are still counted.
      setPraise(null)
      setArriving([])
      later(() => celebrate(showAllDone), ALL_DONE_DELAY_MS)
      return
    }

    praiseSeq.current += 1
    setPraise({
      id: praiseSeq.current,
      lineId: choreLineId(chore.title, 'done') ?? pickLine('praise'),
      charged: res.bossCharged,
      bossId,
      arrived: fresh.length > 0,
    })
    setArriving(fresh.map((e) => `${day}:${e.slot}`))
    if (fresh.length > 0) {
      later(() => playSound('envelope'), ENVELOPE_DELAY_MS)
      later(() => setArriving([]), ARRIVE_MS)
    }
  }

  const petSize = partyPetSize(vp, 0.26)

  return (
    <Screen
      scene="yard"
      title="Mina uppdrag"
      tint={child.color}
      right={
        entries.length > 0 ? (
          <SpeakButton
            text={lineText('chores.prompt')}
            onSpeak={() => say('chores.prompt')}
          />
        ) : undefined
      }
    >
      {allDone && (
        <div className="kid-note kid-banner">
          <Icon name="party" size={44} />
          <span>{lineText('chores.allDone.banner')}</span>
          <SpeakButton
            text={lineText('chores.allDone.banner')}
            onSpeak={() => say('chores.allDone.banner')}
          />
        </div>
      )}

      {entries.length === 0 && (
        <div className="kid-note kid-empty">
          <Icon name="line" size={64} />
          <div className="kid-empty-text">
            <p>{lineText('chores.empty')}</p>
            <SpeakButton
              text={lineText('chores.empty')}
              onSpeak={() => say('chores.empty')}
            />
          </div>
        </div>
      )}

      {items.length > 0 && (
        <ClothesLine>
          {items.map((item) => {
            if (item.kind === 'envelope') {
              const { slot, solved } = envelopes[item.index]
              const n = item.index + 1
              return (
                <EnvelopeTag
                  key={`envelope-${slot}`}
                  state={solved ? 'solved' : 'new'}
                  label="Kluring"
                  ariaLabel={
                    solved ? `Kluring ${n}, löst` : `Öppna kluring ${n}`
                  }
                  color={child.color}
                  arriving={arriving.includes(`${day}:${slot}`)}
                  onClick={() => openEnvelope(slot)}
                />
              )
            }
            const { chore, done } = entries[item.index]
            const how = choreLineId(chore.title, 'how')
            return (
              <ChoreTag
                key={chore.id}
                title={chore.title}
                color={child.color}
                done={done}
                popped={popped[chore.id] !== undefined}
                picture={<ChoreIcon icon={chore.icon} size={64} />}
                treats={Array.from({ length: chore.size }, (_, i) => (
                  <Icon key={i} name="treat" size={26} />
                ))}
                stamp={<Icon name="check" size={46} />}
                ariaLabel={`${chore.title}, ${chore.size} godis${done ? ', klart' : ''}`}
                onClick={() => onTap(chore)}
                corner={
                  <>
                    <SpeakButton
                      text={chore.title}
                      onSpeak={() => (how ? say(how) : sayText(chore.title))}
                    />
                    {popped[chore.id] !== undefined && (
                      <span className="kid-float-reward" aria-hidden="true">
                        {Array.from({ length: popped[chore.id] }, (_, i) => (
                          <Icon key={i} name="treat" size={36} />
                        ))}
                      </span>
                    )}
                  </>
                }
              />
            )
          })}
        </ClothesLine>
      )}

      {/* In the flow, between the line and the buttons: it never covers a tag. */}
      <div className="kid-praise-region" aria-live="polite" ref={praiseRef}>
        {praise && (
          <div className="kid-note kid-praise" key={praise.id}>
            {praise.charged > 0 && (
              <div className="kid-praise-boss">
                <BossArt bossId={praise.bossId} state="worried" size={64} hit />
                <span
                  className="kid-boss-note-hp"
                  role="img"
                  aria-label={`Ditt monster fick ${praise.charged} ${praise.charged === 1 ? 'bubbla' : 'bubblor'}`}
                >
                  <Icon name="bubble" size={28} />
                  <strong>{`+${praise.charged}`}</strong>
                </span>
              </div>
            )}
            <div className="kid-praise-lines">
              <div className="kid-praise-line">
                <p>{lineText(praise.lineId)}</p>
                <SpeakButton
                  text={lineText(praise.lineId)}
                  onSpeak={listenTo(praise.lineId)}
                />
              </div>
              {praise.arrived && (
                <div className="kid-praise-line">
                  <p>{lineText('puzzle.arrived')}</p>
                  <SpeakButton
                    text={lineText('puzzle.arrived')}
                    onSpeak={listenTo('puzzle.arrived')}
                  />
                </div>
              )}
            </div>
            <button
              type="button"
              className="icon-button kid-praise-close"
              aria-label="Stäng"
              onClick={closePraise}
            >
              <Icon name="close" size={36} />
            </button>
          </div>
        )}
      </div>

      <div className="kid-bottom-bar">
        <BigButton
          icon={<Icon name="treat" size={44} />}
          onClick={() => {
            stopVoice()
            go({ name: 'pet', childId })
          }}
        >
          Mata {child.pet.name}
          {pocket > 0 && (
            <span className="kid-count-badge" aria-label={`${pocket} godis`}>
              {pocket}
            </span>
          )}
        </BigButton>
        <button
          type="button"
          className={`icon-button kid-attic-button${ready > 0 ? ' kid-ready' : ''}`}
          aria-label={ready > 0 ? readyLabel(ready) : 'Vinden'}
          onClick={() => {
            stopVoice()
            go({ name: 'boss', childId })
          }}
        >
          <Icon name="attic" size={44} />
          {ready > 0 && (
            <span className="kid-ready-badge" aria-hidden="true">
              <Icon name="bubble" size={18} />
              {ready}
            </span>
          )}
        </button>
      </div>

      {party === 'allDone' && (
        <Celebration label="Allt klart idag" onClose={closeParty}>
          <div className="kid-party-pet">
            <div className="kid-spot" aria-hidden="true" />
            <div className="kid-party-jump">
              <PetArt
                species={child.pet.species}
                stage={getStage(child.pet.treatsEaten)}
                mood="happy"
                color={child.pet.color}
                size={petSize}
              />
            </div>
          </div>
          <div className="kid-note kid-overlay-row">
            <p className="kid-overlay-text">
              {lineText('chores.allDone.party')}
            </p>
            <SpeakButton
              text={lineText('chores.allDone.party')}
              onSpeak={() => say('chores.allDone.party')}
            />
          </div>
          <p className="kid-party-bonus" aria-label="1 extra godis">
            <span aria-hidden="true">+1</span>
            <Icon name="treat" size={52} />
          </p>
          <div className="kid-party-actions">
            <BigButton
              variant="success"
              icon={<Icon name="party" size={40} />}
              className="kid-overlay-ok kid-btn-mustard"
              onClick={closeParty}
              autoFocus
            >
              Juhu!
            </BigButton>
            <BigButton
              variant="secondary"
              icon={<Icon name="treat" size={40} />}
              onClick={goToRoom}
            >
              Mata {child.pet.name}
            </BigButton>
          </div>
        </Celebration>
      )}
    </Screen>
  )
}
