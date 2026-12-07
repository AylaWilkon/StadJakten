import { readFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CHORE_LIBRARY } from '../../lib/game/choreLibrary'
import { CHORE_ICON_KEYS, ChoreIcon, Icon } from './index'
import { normalizeEmoji } from './choreKeys'
import { ICON_NAMES } from './types'

const norm = (s: string) => normalizeEmoji(s)
const EMOJI_RE = /\p{Extended_Pictographic}/u

function pickerEmojis(): string[] {
  const src = readFileSync('src/features/parent/ChoresTab.tsx', 'utf8')
  const block = /const EMOJIS = \[([\s\S]*?)\]/.exec(src)?.[1] ?? ''
  return [...block.matchAll(/'([^']+)'/g)].map((m) => m[1])
}

describe('Icon', () => {
  it.each(ICON_NAMES)('renders an svg for %s without emoji text', (name) => {
    const { container } = render(<Icon name={name} />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg?.querySelectorAll('path,circle').length).toBeGreaterThan(0)
    expect(EMOJI_RE.test(container.textContent ?? '')).toBe(false)
    expect(container.textContent).toBe('')
  })

  it('is decorative without a title and defaults to 32px', () => {
    const { container } = render(<Icon name="home" />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.getAttribute('role')).toBeNull()
    expect(svg.getAttribute('focusable')).toBe('false')
    expect(svg.getAttribute('width')).toBe('32')
  })

  it('is an labelled image with a title', () => {
    const { getByRole } = render(
      <Icon name="key" title="Föräldraläge" size={48} />,
    )
    const img = getByRole('img', { name: 'Föräldraläge' })
    expect(img.getAttribute('width')).toBe('48')
    expect(img.getAttribute('aria-hidden')).toBeNull()
  })
})

describe('puzzle icons', () => {
  const NEW_ICONS = [
    'envelope',
    'envelopeOpen',
    'hint',
    'kitchen',
    'minus',
    'puzzle',
  ] as const

  it('are in ICON_NAMES and each is drawn differently', () => {
    for (const name of NEW_ICONS) expect(ICON_NAMES).toContain(name)
    const drawings = new Set(
      ICON_NAMES.map(
        (n) =>
          render(<Icon name={n} />).container.querySelector('svg')!.innerHTML,
      ),
    )
    expect(drawings.size).toBe(ICON_NAMES.length)
  })

  it('the open envelope differs from the sealed one, and minus is not plus', () => {
    const html = (n: (typeof NEW_ICONS)[number] | 'plus') =>
      render(<Icon name={n} />).container.innerHTML
    expect(html('envelopeOpen')).not.toBe(html('envelope'))
    expect(html('minus')).not.toBe(html('plus'))
  })
})

describe('redrawn icons', () => {
  const html = (el: ReturnType<typeof render>) =>
    el.container.querySelector('svg')!.innerHTML

  it('chestOpen differs from chest', () => {
    expect(html(render(<Icon name="chestOpen" />))).not.toBe(
      html(render(<Icon name="chest" />)),
    )
  })

  it('the sponge has no yellow in it', () => {
    const svg = html(render(<ChoreIcon icon="🧽" />))
    expect(svg).not.toMatch(/#f2b83b|#ffd43b/i)
  })

  it('the check circle is mustard', () => {
    expect(html(render(<Icon name="check" />))).toMatch(/#f2b83b/i)
  })
})

describe('ChoreIcon', () => {
  it('maps every key in the chore library', () => {
    expect(CHORE_LIBRARY.length).toBeGreaterThan(0)
    for (const chore of CHORE_LIBRARY) {
      const { container } = render(<ChoreIcon icon={chore.icon} />)
      expect(container.querySelector('svg'), chore.icon).not.toBeNull()
    }
  })

  it('maps every emoji in the parent picker', () => {
    const emojis = pickerEmojis()
    expect(emojis).toHaveLength(24)
    for (const emoji of emojis) {
      const { container } = render(<ChoreIcon icon={emoji} />)
      expect(container.querySelector('svg'), emoji).not.toBeNull()
      expect(CHORE_ICON_KEYS).toContain(norm(emoji))
    }
  })

  it('has 24 keys, each drawn differently', () => {
    expect(CHORE_ICON_KEYS).toHaveLength(24)
    const drawings = new Set(
      CHORE_ICON_KEYS.map(
        (k) =>
          render(<ChoreIcon icon={k} />).container.querySelector('svg')!
            .innerHTML,
      ),
    )
    expect(drawings.size).toBe(24)
  })

  it('matches with and without the variation selector', () => {
    const a = render(<ChoreIcon icon={'🛏️'} />).container.innerHTML
    const b = render(<ChoreIcon icon={'🛏'} />).container.innerHTML
    expect(a).toBe(b)
    expect(a).toContain('<svg')
  })

  it('is always decorative', () => {
    const { container } = render(<ChoreIcon icon="🧹" size={40} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.getAttribute('role')).toBeNull()
    expect(svg.getAttribute('width')).toBe('40')
  })

  it('falls back to the original emoji for unknown icons', () => {
    const { container } = render(<ChoreIcon icon="🦄" size={40} />)
    const span = container.querySelector('span')!
    expect(container.querySelector('svg')).toBeNull()
    expect(span.textContent).toBe('🦄')
    expect(span.getAttribute('aria-hidden')).toBe('true')
    expect(span.style.width).toBe('40px')
  })

  it('renders no emoji text for mapped icons', () => {
    for (const key of CHORE_ICON_KEYS) {
      const { container } = render(<ChoreIcon icon={key} />)
      expect(container.textContent).toBe('')
    }
  })
})
