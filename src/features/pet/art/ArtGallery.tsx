import { Bubblis } from './Bubblis'
import { Dammis } from './Dammis'
import { Egg } from './Egg'
import { Moppis } from './Moppis'
import { PET_COLORS } from '../../../lib/store'

const SPECIES = [
  { name: 'Dammis', Art: Dammis },
  { name: 'Bubblis', Art: Bubblis },
  { name: 'Moppis', Art: Moppis },
] as const
const MOODS = ['happy', 'hungry', 'sleeping'] as const
const STAGES = [1, 2, 3, 4] as const
const ROW = {
  display: 'flex',
  alignItems: 'flex-end',
  flexWrap: 'wrap',
  gap: 4,
  marginBottom: 8,
} as const

/** Dev-only gallery for eyeballing the pet art on a light background. */
export function ArtGallery() {
  return (
    <div style={{ padding: 16, background: '#fffdf7', minHeight: '100vh' }}>
      {SPECIES.map(({ name, Art }) => (
        <section key={name} style={{ marginBottom: 24 }}>
          <h2>{name}</h2>
          {MOODS.map((mood) => (
            <div key={mood}>
              <h3 style={{ margin: '4px 0', fontSize: 14 }}>
                {name} / {mood}
              </h3>
              <div style={ROW}>
                {STAGES.map((stage) => (
                  <Art
                    key={stage}
                    stage={stage}
                    mood={mood}
                    color={PET_COLORS[3]}
                    size={120}
                  />
                ))}
              </div>
            </div>
          ))}
          <h3 style={{ margin: '4px 0', fontSize: 14 }}>
            {name} / alla färger, steg 3
          </h3>
          <div style={ROW}>
            {PET_COLORS.map((color) => (
              <Art
                key={color}
                stage={3}
                mood="happy"
                color={color}
                size={120}
              />
            ))}
          </div>
          <h3 style={{ margin: '4px 0', fontSize: 14 }}>{name} / 72 px</h3>
          <div style={ROW}>
            {STAGES.map((stage) => (
              <Art
                key={stage}
                stage={stage}
                mood="happy"
                color={PET_COLORS[stage]}
                size={72}
              />
            ))}
          </div>
        </section>
      ))}
      <h2>Ägg</h2>
      <Egg color={PET_COLORS[0]} size={120} wobble />
    </div>
  )
}
