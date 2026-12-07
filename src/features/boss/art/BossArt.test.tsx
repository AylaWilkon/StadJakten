/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { BossArt } from './index'
import { BOSS_IDS, BOSS_NAMES, BOSS_STATES, STATE_LABELS } from './types'

const combos = BOSS_IDS.flatMap((id) =>
  BOSS_STATES.map((s) => [id, s] as const),
)

describe('BossArt', () => {
  it.each(combos)('%s / %s has the right label', (id, state) => {
    render(<BossArt bossId={id} state={state} />)
    expect(
      screen.getByRole('img', {
        name: `${BOSS_NAMES[id]}, ${STATE_LABELS[state]}`,
      }),
    ).toBeInTheDocument()
  })

  it('uses the Swedish labels from the spec', () => {
    expect(STATE_LABELS).toEqual({
      cheeky: 'retsam',
      worried: 'förvånad',
      bubbly: 'full av bubblor',
      gone: 'ren och glad',
    })
  })

  it.each(BOSS_IDS)('%s: hit adds its class and bubbles', (id) => {
    const { container, rerender } = render(
      <BossArt bossId={id} state="cheeky" />,
    )
    expect(container.querySelector('.boss-hit')).toBeNull()
    expect(container.querySelector('.boss-pop')).toBeNull()
    rerender(<BossArt bossId={id} state="cheeky" hit />)
    expect(container.querySelector('svg.boss-hit')).not.toBeNull()
    expect(container.querySelectorAll('.boss-pop').length).toBeGreaterThan(0)
  })

  it('size defaults to 240 and can be changed', () => {
    const { container } = render(
      <>
        <BossArt bossId="lerklumpen" state="gone" />
        <BossArt bossId="lerklumpen" state="gone" size={80} />
      </>,
    )
    const svgs = container.querySelectorAll('svg')
    expect(svgs[0].getAttribute('width')).toBe('240')
    expect(svgs[1].getAttribute('width')).toBe('80')
  })

  it.each(BOSS_IDS)('%s: ids are unique and url(#id) resolves', (id) => {
    const { container } = render(
      <>
        {BOSS_STATES.map((s) => (
          <BossArt key={s} bossId={id} state={s} />
        ))}
        <BossArt bossId={id} state="bubbly" hit />
      </>,
    )
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    const refs = container.innerHTML.match(/url\(#([^)]+)\)/g) ?? []
    for (const ref of refs) {
      const target = ref.slice(5, -1)
      expect(ids).toContain(target)
    }
    if (id === 'dammrattekungen' || id === 'strumptrollet') {
      expect(refs.length).toBeGreaterThan(0)
    }
  })
})

describe('animation safety', () => {
  // vitest runs from the project root
  const css = readFileSync('src/features/boss/art/bossArt.css', 'utf8')
  // Classes that get a CSS animation (and therefore a CSS transform).
  const animated = new Set<string>()
  for (const m of css.matchAll(/([^{}]+)\{[^{}]*\banimation:[^{}]*\}/g)) {
    for (const sel of m[1].split(',')) {
      const last = sel.trim().split(/\s+/).pop() ?? ''
      for (const c of last.match(/\.boss-[\w-]+/g) ?? []) {
        animated.add(c.slice(1))
      }
    }
  }
  animated.add('boss-anim')

  it('finds the animated classes in the stylesheet', () => {
    expect(animated.has('boss-hitwrap')).toBe(true)
    expect(animated.has('boss-wave')).toBe(true)
  })

  it('has a reduced-motion rule that turns animation off', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/)
  })

  it('no element has both a transform attribute and an animated class', () => {
    const { container } = render(
      <>
        {combos.map(([id, s]) => (
          <BossArt key={`${id}-${s}`} bossId={id} state={s} hit />
        ))}
      </>,
    )
    const bad: string[] = []
    for (const el of container.querySelectorAll('[transform]')) {
      for (const c of el.classList) {
        if (animated.has(c)) bad.push(`${el.tagName}.${c}`)
      }
    }
    expect(bad).toEqual([])
    // every animated element also carries boss-anim so transform-box applies
    for (const c of animated) {
      if (c === 'boss-anim') continue
      for (const el of container.querySelectorAll(`.${c}`)) {
        expect(el.classList.contains('boss-anim')).toBe(true)
      }
    }
  })
})
