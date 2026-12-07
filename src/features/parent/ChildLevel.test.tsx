import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGameStore } from '../../lib/store'
import type { PuzzleSettings } from '../../lib/types'
import { ChildForm } from './ChildForm'
import { ChildrenTab } from './ChildrenTab'

const EMOJI = /\p{Extended_Pictographic}/u

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function fillNames() {
  fireEvent.change(screen.getByLabelText('Barnets namn'), {
    target: { value: 'Ida' },
  })
  fireEvent.change(screen.getByLabelText('Monstrets namn'), {
    target: { value: 'Pipp' },
  })
}

beforeEach(() => {
  useGameStore.getState().resetAll()
  localStorage.clear()
})

describe('ChildForm level', () => {
  it('starts at level 1 with three short radio choices and a note', () => {
    render(<ChildForm saveLabel="Spara" onSave={() => {}} />)
    const group = screen.getByRole('group', {
      name: 'Kluringar: ungefärlig nivå',
    })
    expect(group.tagName).toBe('FIELDSET')
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    expect(
      screen.getByRole('radio', { name: 'Nivå 1 · ungefär 5–6 år' }),
    ).toBeChecked()
    expect(
      screen.getByRole('radio', { name: 'Nivå 2 · ungefär 7 år' }),
    ).not.toBeChecked()
    expect(
      screen.getByRole('radio', { name: 'Nivå 3 · ungefär 8 år' }),
    ).not.toBeChecked()
    expect(
      screen.getByText('Du kan ändra nivån och välja matte eller quiz senare.'),
    ).toBeInTheDocument()
    // Short choices: no examples here.
    expect(screen.queryByText(/Till exempel/)).toBeNull()
    expect(document.body.textContent).not.toMatch(EMOJI)
  })

  it('sends the chosen level, and starts from the initial one', () => {
    const onSave = vi.fn()
    const { unmount } = render(<ChildForm saveLabel="Spara" onSave={onSave} />)
    fillNames()
    click('Spara')
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ puzzleLevel: 1 }),
    )
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 3/ }))
    click('Spara')
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ puzzleLevel: 3 }),
    )
    unmount()
    render(
      <ChildForm
        saveLabel="Spara"
        initial={{ name: 'A', petName: 'B', puzzleLevel: 2 }}
        onSave={onSave}
      />,
    )
    expect(screen.getByRole('radio', { name: /Nivå 2/ })).toBeChecked()
  })
})

describe('Children tab and the puzzle level', () => {
  function seedKid(puzzles: PuzzleSettings) {
    return useGameStore.getState().addChild({
      name: 'Kim',
      color: '#ff6b6b',
      species: 'dammis',
      petName: 'Blubb',
      puzzles,
    })
  }

  it('adds a child with the default puzzle settings and the chosen level', () => {
    render(<ChildrenTab />)
    click('Lägg till barn')
    fillNames()
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 2/ }))
    click('Lägg till')
    expect(useGameStore.getState().children[0].puzzles).toEqual({
      math: true,
      quiz: true,
      level: 2,
      perDay: 3,
    })
  })

  it('editing changes only the level and keeps math, quiz and perDay', () => {
    const kid = seedKid({ math: false, quiz: true, level: 1, perDay: 5 })
    render(<ChildrenTab />)
    click('Ändra Kim')
    expect(screen.getByRole('radio', { name: /Nivå 1/ })).toBeChecked()
    fireEvent.click(screen.getByRole('radio', { name: /Nivå 3/ }))
    fireEvent.change(screen.getByLabelText('Barnets namn'), {
      target: { value: 'Kimmie' },
    })
    click('Spara')
    const saved = useGameStore.getState().children.find((c) => c.id === kid.id)!
    expect(saved.name).toBe('Kimmie')
    expect(saved.puzzles).toEqual({
      math: false,
      quiz: true,
      level: 3,
      perDay: 5,
    })
  })

  it('an unchanged level sends no puzzle change at all', () => {
    const kid = seedKid({ math: true, quiz: false, level: 2, perDay: 4 })
    const update = vi.fn(useGameStore.getState().updateChild)
    useGameStore.setState({ updateChild: update })
    render(<ChildrenTab />)
    click('Ändra Kim')
    expect(screen.getByRole('radio', { name: /Nivå 2/ })).toBeChecked()
    fireEvent.change(screen.getByLabelText('Barnets namn'), {
      target: { value: 'Kimmie' },
    })
    click('Spara')
    expect(update).toHaveBeenCalledTimes(1)
    expect(update.mock.calls[0][0]).toBe(kid.id)
    expect(update.mock.calls[0][1]).not.toHaveProperty('puzzles')
    expect(useGameStore.getState().children[0].puzzles).toEqual({
      math: true,
      quiz: false,
      level: 2,
      perDay: 4,
    })
  })
})
