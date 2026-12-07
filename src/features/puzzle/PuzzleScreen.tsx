import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import { AnswerCard } from '../../components/puzzle'
import { Screen } from '../../components/Screen'
import { SpeakButton } from '../../components/SpeakButton'
import { today as clockToday } from '../../lib/clock'
import { getStage } from '../../lib/game/growth'
import { getMood } from '../../lib/game/mood'
import { getDailyPuzzles } from '../../lib/puzzles/daily'
import type { Puzzle } from '../../lib/puzzles/types'
import { playSound } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import { lineText, pickLine, say, sayText, stopVoice } from '../../lib/voice'
import type { LineId } from '../../lib/voice/lines'
import { useNav } from '../app/navigation'
import { useClock } from '../app/useClock'
import { PetArt } from '../pet/art'
import { PuzzleVisualView } from './PuzzleVisualView'
import { visualLabel } from './visualLabel'
import {
  PAUSE_MS,
  canChoose,
  initialState,
  puzzleReducer,
  reviewState,
  triesOf,
  type PuzzleAction,
  type PuzzleState,
} from './puzzleState'
import './puzzlescreen.css'

const LATE_NOTE = lineText('puzzle.late')
/** Answers up to this many characters may lie three side by side. */
const SHORT_ANSWER = 8
const NONE_NOTE = lineText('puzzle.none')

/** True when the question has no letters in it: "7 + 5 = ?". */
function isMathExpression(prompt: string): boolean {
  return !/\p{L}/u.test(prompt)
}

function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Brings something into view with as little movement as possible. */
function scrollGently(el: HTMLElement | null): void {
  if (!el || typeof el.scrollIntoView !== 'function') return
  el.scrollIntoView({
    block: 'nearest',
    behavior: reducedMotion() ? 'auto' : 'smooth',
  })
}

function focusQuietly(el: HTMLElement | null | undefined): void {
  el?.focus({ preventScroll: true })
}

/** A line of text with its own listen button. */
function ListenLine({
  text,
  onSpeak,
  className,
  children,
}: {
  text: string
  onSpeak?: () => void
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`pscreen-line ${className ?? ''}`}>
      {children}
      <p className="pscreen-line-text">{text}</p>
      <SpeakButton text={text} onSpeak={onSpeak} />
    </div>
  )
}

function lineSpeaker(id: LineId): () => void {
  return () => say(id)
}

/** Looks the puzzle of a slot up once, when the screen opens. */
function findSlot(childId: string, slot: number) {
  const s = useGameStore.getState()
  const child = s.children.find((c) => c.id === childId)
  if (!child) return null
  return (
    getDailyPuzzles({
      child,
      chores: s.chores,
      completions: s.completions,
      results: s.puzzleResults,
      today: clockToday(),
    }).find((d) => d.slot === slot) ?? null
  )
}

/**
 * One puzzle. It is fetched when the screen opens and then kept: it does not
 * change if results, chores, settings or the day change behind it.
 */
export function PuzzleScreen({
  childId,
  slot,
}: {
  childId: string
  slot: number
}) {
  const [entry] = useState(() => findSlot(childId, slot))
  return (
    <PuzzleView
      childId={childId}
      slot={slot}
      puzzle={entry?.puzzle ?? null}
      alreadySolved={entry?.solved ?? false}
    />
  )
}

export interface PuzzleViewProps {
  childId: string
  slot: number
  /** Null when there is no such slot. */
  puzzle: Puzzle | null
  alreadySolved?: boolean
  /** For the gallery: start in a given state. */
  startState?: PuzzleState
}

/** The screen itself, for a puzzle that is already chosen. */
export function PuzzleView({
  childId,
  slot,
  puzzle,
  alreadySolved = false,
  startState,
}: PuzzleViewProps) {
  const child = useGameStore((s) => s.children.find((c) => c.id === childId))
  const chores = useGameStore((s) => s.chores)
  const completions = useGameStore((s) => s.completions)
  const results = useGameStore((s) => s.puzzleResults)
  const go = useNav((s) => s.go)
  const { today } = useClock()

  const [state, setState] = useState<PuzzleState>(
    () =>
      startState ??
      (puzzle && alreadySolved ? reviewState(puzzle.answerId) : initialState()),
  )
  const stateRef = useRef(state)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noteRef = useRef<HTMLParagraphElement>(null)
  const helpRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef<HTMLDivElement>(null)
  const wantHintFocus = useRef(false)
  const seen = useRef({
    wrong: state.wrongIds.length,
    hint: state.hintShown,
    phase: state.phase,
  })

  function apply(action: PuzzleAction): boolean {
    const next = puzzleReducer(stateRef.current, action)
    if (next === stateRef.current) return false
    stateRef.current = next
    setState(next)
    return true
  }

  // Nothing may keep running when the screen is left.
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = null
      stopVoice()
    },
    [],
  )

  // Focus and scrolling follow what just happened.
  useEffect(() => {
    const prev = seen.current
    const wrongNow = state.wrongIds.length
    if (state.phase === 'open' && wrongNow > prev.wrong) {
      focusQuietly(noteRef.current)
      scrollGently(hintRef.current ?? helpRef.current)
    } else if (wantHintFocus.current && state.hintShown) {
      wantHintFocus.current = false
      focusQuietly(hintRef.current)
      scrollGently(hintRef.current)
    } else if (state.hintShown && !prev.hint) {
      scrollGently(hintRef.current)
    }
    if (state.phase === 'solved' && prev.phase === 'open') {
      focusQuietly(
        doneRef.current?.querySelector<HTMLElement>('[data-pscreen-back]'),
      )
      scrollGently(doneRef.current)
    }
    seen.current = {
      wrong: wrongNow,
      hint: state.hintShown,
      phase: state.phase,
    }
  }, [state])

  const { phase, outcome } = state
  const nextSlot = useMemo(() => {
    if (!child || phase !== 'solved' || outcome === 'late') return null
    const open = getDailyPuzzles({
      child,
      chores,
      completions,
      results,
      today,
    }).filter((d) => !d.solved && d.slot !== slot)
    return (open.find((d) => d.slot > slot) ?? open[0])?.slot ?? null
  }, [child, chores, completions, results, today, slot, phase, outcome])

  if (!child) return null

  const back = () => {
    stopVoice()
    go({ name: 'chores', childId })
  }

  const topBar = (
    <>
      <SpeakButton
        text={lineText('puzzle.prompt')}
        onSpeak={lineSpeaker('puzzle.prompt')}
      />
      <button
        type="button"
        className="icon-button pscreen-back"
        aria-label="Tillbaka till tvättlinan"
        onClick={back}
      >
        <Icon name="back" size={36} />
      </button>
    </>
  )

  if (!puzzle) {
    return (
      <Screen title="Kluring" scene="kitchen" tint={child.color} right={topBar}>
        <div className="pscreen-empty">
          <ListenLine text={NONE_NOTE} onSpeak={() => sayText(NONE_NOTE)} />
          <BigButton icon={<Icon name="line" size={40} />} onClick={back}>
            Tillbaka till uppdragen
          </BigButton>
        </div>
      </Screen>
    )
  }

  const choose = (id: string) => {
    if (!canChoose(stateRef.current, id)) return
    stopVoice()
    if (id === puzzle.answerId) {
      const res = useGameStore
        .getState()
        .solvePuzzle(childId, slot, puzzle.key, triesOf(stateRef.current))
      if (res.ok) playSound('solved')
      apply({
        type: 'right',
        id,
        line: pickLine('puzzle.solved'),
        rewarded: res.ok,
      })
      return
    }
    playSound('again')
    if (apply({ type: 'wrong', id, line: pickLine('puzzle.again') })) {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        apply({ type: 'unpause' })
      }, PAUSE_MS)
    }
  }

  const showHint = () => {
    wantHintFocus.current = true
    apply({ type: 'hint' })
  }

  const solved = phase === 'solved'
  const review = outcome === 'review'
  const rewarded = outcome === 'rewarded'
  const mood = solved ? 'happy' : getMood(child.pet.lastFedOn, today)
  const announcement =
    !solved && state.againLine
      ? lineText(state.againLine)
      : solved && !review && state.solvedLine
        ? lineText(state.solvedLine)
        : ''
  const math = isMathExpression(puzzle.prompt)
  // Short answers (numbers, "Hög 1") lie three in a row on small screens.
  const longest = Math.max(...puzzle.options.map((o) => o.text.length))
  const threeCols =
    !solved &&
    puzzle.options.length === 3 &&
    puzzle.options.every((o) => !o.picture) &&
    longest <= SHORT_ANSWER
  const allPictures = !solved && puzzle.options.every((o) => o.picture)
  // Once solved only the right answer stays; the others are gone.
  const shown = solved
    ? puzzle.options.filter((o) => o.id === state.rightId)
    : puzzle.options

  return (
    <Screen title="Kluring" scene="kitchen" tint={child.color} right={topBar}>
      <div className="pscreen" data-solved={solved ? '' : undefined}>
        <div className="pscreen-note">
          <h2
            id="pscreen-question"
            className={`pscreen-question ${math ? 'pscreen-math' : ''}`}
          >
            {puzzle.prompt}
          </h2>
        </div>
        <div className="pscreen-tools">
          <SpeakButton text={puzzle.spoken} />
        </div>
        {!state.hintShown && !solved && (
          <BigButton
            variant="secondary"
            className="pscreen-hint-button"
            aria-label="Ledtråd"
            icon={<Icon name="hint" size={40} />}
            onClick={showHint}
          >
            Ledtråd
          </BigButton>
        )}

        {puzzle.visual && (
          <div className="pscreen-visual">
            <PuzzleVisualView
              visual={puzzle.visual}
              label={visualLabel(puzzle.visual)}
            />
          </div>
        )}

        <div className="pscreen-side">
          <div
            className="pscreen-answers"
            role="group"
            aria-labelledby="pscreen-question"
            data-paused={state.paused ? 'true' : undefined}
            data-cols={threeCols ? '3' : undefined}
            data-len={longest <= 4 ? 'digits' : 'words'}
            data-pics={allPictures ? '' : undefined}
          >
            {shown.map((o) => (
              <AnswerCard
                key={o.id}
                text={o.text}
                picture={o.picture}
                state={
                  solved && state.rightId === o.id
                    ? 'right'
                    : state.wrongIds.includes(o.id)
                      ? 'wrong'
                      : 'idle'
                }
                disabled={solved}
                onClick={() => choose(o.id)}
                listen={<SpeakButton text={o.text} />}
              />
            ))}
          </div>

          <div className="pscreen-help" ref={helpRef}>
            {!solved && state.againLine && (
              <div className="pscreen-again">
                <p
                  className="pscreen-line-text pscreen-again-text"
                  tabIndex={-1}
                  ref={noteRef}
                >
                  {lineText(state.againLine)}
                </p>
                <SpeakButton
                  text={lineText(state.againLine)}
                  onSpeak={lineSpeaker(state.againLine)}
                />
              </div>
            )}
          </div>

          {solved && (
            <div className="pscreen-done" ref={doneRef}>
              {!review && state.solvedLine && (
                <ListenLine
                  text={lineText(state.solvedLine)}
                  onSpeak={lineSpeaker(state.solvedLine)}
                  className="pscreen-solved-line"
                />
              )}
              <ListenLine
                text={puzzle.fact}
                onSpeak={() => sayText(puzzle.fact)}
                className="pscreen-fact"
              />
              {rewarded && (
                <ListenLine
                  text={lineText('puzzle.reward')}
                  onSpeak={lineSpeaker('puzzle.reward')}
                  className="pscreen-reward"
                >
                  <span className="pscreen-berry" aria-hidden="true">
                    <Icon name="treat" size={52} />
                  </span>
                </ListenLine>
              )}
              {outcome === 'late' && (
                <ListenLine
                  text={LATE_NOTE}
                  onSpeak={() => sayText(LATE_NOTE)}
                  className="pscreen-late"
                />
              )}
              <div className="pscreen-buttons">
                <BigButton
                  data-pscreen-back=""
                  icon={<Icon name="line" size={40} />}
                  onClick={back}
                >
                  Tillbaka till uppdragen
                </BigButton>
                {nextSlot !== null && (
                  <BigButton
                    variant="secondary"
                    icon={<Icon name="envelope" size={40} />}
                    onClick={() => {
                      stopVoice()
                      go({ name: 'puzzle', childId, slot: nextSlot })
                    }}
                  >
                    Nästa kluring
                  </BigButton>
                )}
              </div>
            </div>
          )}
        </div>

        {state.hintShown && !solved && (
          <div
            className="pscreen-hint"
            tabIndex={-1}
            ref={hintRef}
            aria-label="Ledtråd"
            role="group"
          >
            <ListenLine text={puzzle.hint} onSpeak={() => sayText(puzzle.hint)}>
              <span className="pscreen-line-icon" aria-hidden="true">
                <Icon name="hint" size={36} />
              </span>
            </ListenLine>
            {puzzle.hintVisual && (
              <div className="pscreen-visual pscreen-hint-visual">
                <PuzzleVisualView
                  visual={puzzle.hintVisual}
                  label={`Ledtråd. ${visualLabel(puzzle.hintVisual)}`}
                />
              </div>
            )}
          </div>
        )}

        <div className="pscreen-pet" aria-hidden="true">
          <PetArt
            species={child.pet.species}
            stage={getStage(child.pet.treatsEaten)}
            mood={mood}
            color={child.pet.color}
            size={150}
          />
        </div>
      </div>
      <p className="pscreen-sr" role="status" aria-live="polite">
        {announcement}
      </p>
    </Screen>
  )
}
