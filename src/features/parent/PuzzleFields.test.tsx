import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { QUIZ_BANK } from '../../lib/puzzles/bank'
import type { PuzzleSettings } from '../../lib/types'
import { PuzzleFields } from './PuzzleFields'
import { mathExample, quizExample } from './puzzleLevels'

const EMOJI = /\p{Extended_Pictographic}/u

const BASE: PuzzleSettings = { math: true, quiz: true, level: 1, perDay: 3 }

function setup(initial: Partial<PuzzleSettings> = {}) {
  const changes: PuzzleSettings[] = []
  function Harness() {
    const [value, setValue] = useState<PuzzleSettings>({ ...BASE, ...initial })
    return (
      <PuzzleFields
        idPrefix="t"
        value={value}
        onChange={(next) => {
          changes.push(next)
          setValue(next)
        }}
      />
    )
  }
  const view = render(<Harness />)
  return { changes, ...view }
}

const readCss = () => readFileSync(resolve(__dirname, 'parent.css'), 'utf8')
const radios = () => screen.getAllByRole('radio')
const perDay = () =>
  screen.getByRole('spinbutton', { name: 'Kluringar per dag' })

describe('PuzzleFields', () => {
  it('has a Matte switch and a Quiz switch that report each change', () => {
    const { changes } = setup()
    const math = screen.getByRole('switch', { name: 'Matte' })
    const quiz = screen.getByRole('switch', { name: 'Quiz' })
    expect(math).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(math)
    expect(changes.at(-1)).toEqual({ ...BASE, math: false })
    expect(math).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(quiz)
    expect(changes.at(-1)).toEqual({ ...BASE, math: false, quiz: false })
    fireEvent.click(math)
    expect(changes.at(-1)).toEqual({ ...BASE, math: true, quiz: false })
  })

  it('offers three real radio inputs in a fieldset, named by level', () => {
    setup({ level: 2 })
    const group = screen.getByRole('group', { name: 'Nivå' })
    expect(group.tagName).toBe('FIELDSET')
    expect(radios()).toHaveLength(3)
    expect(
      screen.getByRole('radio', { name: 'Nivå 1 · ungefär 5–6 år' }),
    ).not.toBeChecked()
    expect(
      screen.getByRole('radio', { name: 'Nivå 2 · ungefär 7 år' }),
    ).toBeChecked()
    expect(
      screen.getByRole('radio', { name: 'Nivå 3 · ungefär 8 år' }),
    ).not.toBeChecked()
    for (const r of radios()) expect(r.tagName).toBe('INPUT')
  })

  it('changes the level and keeps everything else', () => {
    const { changes } = setup()
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 3/ }))
    expect(changes.at(-1)).toEqual({ ...BASE, level: 3 })
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 2/ }))
    expect(changes.at(-1)).toEqual({ ...BASE, level: 2 })
    expect(screen.getByRole('radio', { name: /Nivå 2/ })).toBeChecked()
  })

  it('makes the level one native radio group for the keyboard', () => {
    setup()
    const first = screen.getByRole('radio', { name: /Nivå 1/ })
    first.focus()
    expect(document.activeElement).toBe(first)
    // Radios share one name, so they are one tab stop for the keyboard.
    expect(new Set(radios().map((r) => r.getAttribute('name'))).size).toBe(1)
    for (const r of radios()) expect(r).toHaveAttribute('type', 'radio')
  })

  it('describes each level and gives a note about choosing', () => {
    setup()
    expect(
      screen.getByRole('radio', { name: /Nivå 1/ }),
    ).toHaveAccessibleDescription(
      /Räkna, flest eller minst, nästa tal och mönster/,
    )
    expect(
      screen.getByRole('radio', { name: /Nivå 2/ }),
    ).toHaveAccessibleDescription(/Plus och minus till 20/)
    expect(
      screen.getByRole('radio', { name: /Nivå 3/ }),
    ).toHaveAccessibleDescription(/Plus och minus till 100/)
    expect(
      screen.getByText(
        'Välj efter vad barnet klarar, inte bara efter ålder. Du kan ändra när som helst.',
      ),
    ).toBeInTheDocument()
  })

  it('shows a real math and a real quiz example for every level', () => {
    setup()
    for (const level of [1, 2, 3] as const) {
      const math = mathExample(level)
      const quiz = quizExample(level)
      expect(math.length).toBeGreaterThan(3)
      expect(screen.getByText(`Till exempel: ${math}`)).toBeInTheDocument()
      expect(screen.getByText(`Till exempel: ${quiz}`)).toBeInTheDocument()
      // The quiz example is a question of the bank, of the same level.
      expect(
        QUIZ_BANK.some((q) => q.prompt === quiz && q.level === level),
      ).toBe(true)
    }
    // Level 2 and 3 math examples are sums with numbers in them.
    expect(mathExample(2)).toMatch(/\d/)
    expect(mathExample(3)).toMatch(/\d/)
    expect(mathExample(2)).not.toBe(mathExample(3))
  })

  it('does not show an example for a kind that is off', () => {
    setup({ math: true, quiz: false })
    expect(
      screen.getByText(`Till exempel: ${mathExample(1)}`),
    ).toBeInTheDocument()
    expect(screen.queryByText(`Till exempel: ${quizExample(1)}`)).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Matte' }))
    expect(screen.queryByText(/Till exempel/)).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Quiz' }))
    expect(screen.queryByText(`Till exempel: ${mathExample(1)}`)).toBeNull()
    expect(
      screen.getByText(`Till exempel: ${quizExample(1)}`),
    ).toBeInTheDocument()
  })

  it('has a number between 1 and 5 with a name and a value', () => {
    setup({ perDay: 3 })
    expect(perDay()).toHaveAttribute('aria-valuenow', '3')
    expect(perDay()).toHaveAttribute('aria-valuemin', '1')
    expect(perDay()).toHaveAttribute('aria-valuemax', '5')
    expect(perDay()).toHaveAccessibleName('Kluringar per dag')
    expect(perDay()).toHaveTextContent('3')
    expect(perDay()).toHaveAttribute('aria-valuetext', '3 per dag')
  })

  it('steps with minus and plus and stops at 1 and 5', () => {
    const { changes } = setup({ perDay: 2 })
    const minus = screen.getByRole('button', {
      name: 'Färre kluringar per dag',
    })
    const plus = screen.getByRole('button', { name: 'Fler kluringar per dag' })
    fireEvent.click(minus)
    expect(perDay()).toHaveAttribute('aria-valuenow', '1')
    expect(minus).toHaveAttribute('aria-disabled', 'true')
    const n = changes.length
    fireEvent.click(minus)
    expect(perDay()).toHaveAttribute('aria-valuenow', '1')
    expect(changes.at(-1)?.perDay).toBe(1)
    expect(changes.every((c) => c.perDay >= 1 && c.perDay <= 5)).toBe(true)
    expect(changes.length).toBeGreaterThanOrEqual(n)
    for (let i = 0; i < 8; i++) fireEvent.click(plus)
    expect(perDay()).toHaveAttribute('aria-valuenow', '5')
    expect(plus).toHaveAttribute('aria-disabled', 'true')
    expect(minus).toHaveAttribute('aria-disabled', 'false')
    expect(changes.every((c) => c.perDay >= 1 && c.perDay <= 5)).toBe(true)
    expect(changes.at(-1)).toEqual({ ...BASE, perDay: 5 })
  })

  it('steps with the keyboard on the number', () => {
    setup({ perDay: 3 })
    fireEvent.keyDown(perDay(), { key: 'ArrowUp' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '4')
    fireEvent.keyDown(perDay(), { key: 'ArrowRight' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '5')
    fireEvent.keyDown(perDay(), { key: 'ArrowUp' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '5')
    fireEvent.keyDown(perDay(), { key: 'Home' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '1')
    fireEvent.keyDown(perDay(), { key: 'ArrowDown' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '1')
    fireEvent.keyDown(perDay(), { key: 'End' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '5')
    fireEvent.keyDown(perDay(), { key: 'ArrowLeft' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '4')
    fireEvent.keyDown(perDay(), { key: 'a' })
    expect(perDay()).toHaveAttribute('aria-valuenow', '4')
    expect(perDay()).toHaveAttribute('tabindex', '0')
  })

  it('explains when envelopes come', () => {
    setup()
    expect(
      screen.getByText(
        'Ett kuvert kommer för varje uppdrag som görs, högst så här många om dagen. När det inte finns några uppdrag kvar kommer resten.',
      ),
    ).toBeInTheDocument()
  })

  it('with both kinds off: says so, and disables level and number but still shows them', () => {
    const { changes } = setup({ math: false, quiz: false, level: 2, perDay: 4 })
    expect(screen.getByText('Barnet får inga kluringar.')).toBeInTheDocument()
    for (const r of radios()) expect(r).toBeDisabled()
    expect(screen.getByRole('radio', { name: /Nivå 2/ })).toBeChecked()
    expect(
      screen.getByRole('button', { name: 'Färre kluringar per dag' }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Fler kluringar per dag' }),
    ).toBeDisabled()
    expect(perDay()).toHaveAttribute('aria-disabled', 'true')
    expect(perDay()).toHaveAttribute('aria-valuenow', '4')
    fireEvent.keyDown(perDay(), { key: 'ArrowUp' })
    expect(changes).toHaveLength(0)
    expect(screen.queryByText(/Till exempel/)).toBeNull()
    // Turning one kind on gives the controls back.
    fireEvent.click(screen.getByRole('switch', { name: 'Quiz' }))
    for (const r of radios()) expect(r).toBeEnabled()
    expect(screen.queryByText('Barnet får inga kluringar.')).toBeNull()
  })

  it('does not say anything about the children being compared, and has no emoji', () => {
    const { container } = setup()
    expect(container.textContent).not.toMatch(EMOJI)
    expect(container.textContent).not.toMatch(/jämför|ranking|bäst/i)
    for (const el of container.querySelectorAll('*')) {
      expect(el.getAttribute('aria-label') ?? '').not.toMatch(EMOJI)
    }
  })

  it('has tap targets of at least 48px in the stylesheet', () => {
    // jsdom does not lay out, so the minimum is checked on the rules.
    const css = readCss()
    expect(css).toMatch(
      /\.parent-stepper-button\s*{[^}]*width:\s*56px;[^}]*height:\s*56px/,
    )
    expect(css).toMatch(/\.parent-level-card\s*{[^}]*min-height:\s*56px/)
    expect(css).toMatch(/\.parent-switch\s*{[^}]*min-height:\s*56px/)
  })

  it('calls onChange once per user change', () => {
    const onChange = vi.fn()
    render(<PuzzleFields idPrefix="x" value={BASE} onChange={onChange} />)
    const fields = screen
      .getByRole('switch', { name: 'Quiz' })
      .closest('.parent-puzzlefields')!
    fireEvent.click(
      within(fields as HTMLElement).getByRole('switch', { name: 'Quiz' }),
    )
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith({ ...BASE, quiz: false })
  })
})
