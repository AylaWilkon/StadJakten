import { BossArt } from './index'
import {
  BOSS_IDS,
  BOSS_NAMES,
  BOSS_STATES,
  STATE_LABELS,
  type BossState,
} from './types'

const ROW = {
  display: 'flex',
  alignItems: 'flex-end',
  flexWrap: 'wrap',
  gap: 8,
  marginBottom: 16,
} as const

function Cell({
  bossId,
  state,
  size,
  hit,
}: {
  bossId: (typeof BOSS_IDS)[number]
  state: BossState
  size: number
  hit?: boolean
}) {
  return (
    <figure style={{ margin: 0, textAlign: 'center' }}>
      <BossArt bossId={bossId} state={state} size={size} hit={hit} />
      <figcaption style={{ fontSize: 12 }}>
        {BOSS_NAMES[bossId]}, {STATE_LABELS[state]}
        {hit ? ' (träff)' : ''}
      </figcaption>
    </figure>
  )
}

/** Dev-only gallery for eyeballing the boss art. Not wired into the app. */
export function BossGallery() {
  return (
    <div style={{ padding: 16, background: '#fffdf7', minHeight: '100vh' }}>
      {BOSS_IDS.map((id) => (
        <section key={id}>
          <h2>{BOSS_NAMES[id]}</h2>
          <div style={ROW}>
            {BOSS_STATES.map((s) => (
              <Cell key={s} bossId={id} state={s} size={180} />
            ))}
          </div>
        </section>
      ))}

      <h2>På lila bakgrund</h2>
      <div
        style={{ ...ROW, background: '#5b4cc4', padding: 12, color: '#fff' }}
      >
        {BOSS_IDS.map((id, i) => (
          <Cell key={id} bossId={id} state={BOSS_STATES[i]} size={180} />
        ))}
      </div>

      <h2>80 px</h2>
      <div style={ROW}>
        {BOSS_IDS.map((id) =>
          BOSS_STATES.map((s) => (
            <Cell key={`${id}-${s}`} bossId={id} state={s} size={80} />
          )),
        )}
      </div>

      <h2>Träff</h2>
      <div style={ROW}>
        {BOSS_IDS.map((id) => (
          <Cell key={id} bossId={id} state="worried" size={180} hit />
        ))}
      </div>
    </div>
  )
}
