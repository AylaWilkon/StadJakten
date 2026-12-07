import { normalizePuzzles, puzzleStats } from '../../lib/puzzles/daily'
import { useGameStore } from '../../lib/store'
import type { Child } from '../../lib/types'
import { useClock } from '../app/useClock'
import { PetArt } from '../pet/art'
import { getStage } from '../../lib/game/growth'
import { adviceText, puzzleAdvice, statsLine } from './puzzleAdvice'
import { PuzzleFields } from './PuzzleFields'
import './parent.css'

function ChildSheet({ child }: { child: Child }) {
  const updateChild = useGameStore((s) => s.updateChild)
  const results = useGameStore((s) => s.puzzleResults)
  const { today } = useClock()
  const settings = normalizePuzzles(child.puzzles)
  const stats = puzzleStats(results, child.id, today)
  const shown = (['math', 'quiz'] as const).filter(
    (k) => settings[k] || stats[k].solved > 0,
  )
  const advice = adviceText(puzzleAdvice(results, child.id, settings, today))
  const headingId = `puzzles-name-${child.id}`

  return (
    <section
      className="parent-card parent-puzzlesheet"
      aria-labelledby={headingId}
    >
      <div className="parent-puzzlesheet-head">
        <PetArt
          species={child.pet.species}
          stage={getStage(child.pet.treatsEaten)}
          mood="happy"
          color={child.pet.color}
          size={64}
        />
        <h3 id={headingId} className="parent-childname">
          <span
            className="parent-colordot"
            style={{ background: child.color }}
            aria-hidden="true"
          />
          {child.name}
        </h3>
      </div>

      <PuzzleFields
        idPrefix={`puzzles-${child.id}`}
        value={settings}
        onChange={(puzzles) => updateChild(child.id, { puzzles })}
      />
      <p className="parent-note parent-autosave">
        Ändringarna sparas direkt. Redan lösta kluringar ligger kvar om du
        ändrar något, men dagens olösta kluringar kan bytas ut.
      </p>

      <div className="parent-puzzlestats">
        <h4>De senaste 7 dagarna</h4>
        {shown.length === 0 ? (
          <p>Inga lösta än.</p>
        ) : (
          <ul>
            {shown.map((k) => (
              <li key={k}>
                {statsLine(k, stats[k].solved, stats[k].firstTry)}
              </li>
            ))}
          </ul>
        )}
        {advice && (
          <p className="parent-advice" role="note">
            {advice}
          </p>
        )}
        <p className="parent-note">
          Det är bara ett stöd när du väljer nivå. Barnen ser det aldrig.
        </p>
      </div>
    </section>
  )
}

export function PuzzlesTab() {
  const children = useGameStore((s) => s.children)

  return (
    <div>
      <div className="parent-card">
        <h3 className="parent-section-title">Kluringar</h3>
        <p>
          Kluringar är frivilliga och kommer efter uppdragen. Varje löst kluring
          ger 1 godis, oavsett hur många försök det tog. Fel svar kostar
          ingenting, och kluringar påverkar inte bossen.
        </p>
        <p>Rösten läser bara när någon trycker på Lyssna.</p>
      </div>
      {children.map((c) => (
        <ChildSheet key={c.id} child={c} />
      ))}
    </div>
  )
}
