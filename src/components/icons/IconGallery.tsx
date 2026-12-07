import { ChoreIcon, Icon } from './index'
import { CHORE_ART_BY_EMOJI, CHORE_ICON_KEYS } from './choreKeys'
import { ICON_NAMES } from './types'

const BACKGROUNDS = ['#fffaf0', '#bfe0d8', '#1f6f63'] as const
const SIZES = [96, 48, 28] as const

/** Dev-only gallery: every icon at three sizes on the three main backgrounds. */
export function IconGallery() {
  const rows = [
    ...ICON_NAMES.map((name) => ({
      label: name,
      draw: (size: number) => <Icon name={name} size={size} />,
    })),
    ...CHORE_ICON_KEYS.map((key) => ({
      label: `chore: ${CHORE_ART_BY_EMOJI.get(key)}`,
      draw: (size: number) => <ChoreIcon icon={key} size={size} />,
    })),
  ]
  return (
    <div style={{ padding: 16, background: '#fffaf0', minHeight: '100vh' }}>
      {rows.map((row) => (
        <section key={row.label} style={{ marginBottom: 12 }}>
          <h3 style={{ margin: '4px 0', fontSize: 14 }}>{row.label}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {BACKGROUNDS.map((bg) => (
              <div
                key={bg}
                style={{
                  background: bg,
                  padding: 8,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 12,
                }}
              >
                {SIZES.map((size) => (
                  <span key={size}>{row.draw(size)}</span>
                ))}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
