import { render, screen } from '@testing-library/react'
import { Bubblis, Dammis, Egg, Moppis, PetArt } from './index'

const stages = [1, 2, 3, 4] as const
const moods = ['happy', 'hungry', 'sleeping'] as const
const stageNames = ['Ägg', 'Bebis', 'Liten', 'Stor', 'Mästare']
const moodNames = { happy: 'glad', hungry: 'hungrig', sleeping: 'sover' }

describe('Dammis', () => {
  for (const stage of stages) {
    for (const mood of moods) {
      it(`renders stage ${stage} / ${mood}`, () => {
        render(<Dammis stage={stage} mood={mood} color="#6c5ce7" />)
        expect(
          screen.getByRole('img', {
            name: `Dammis, steg ${stageNames[stage]}, ${moodNames[mood]}`,
          }),
        ).toBeInTheDocument()
      })
    }
  }

  it('supports chewing', () => {
    const { container } = render(
      <Dammis stage={2} mood="happy" color="#6c5ce7" chewing />,
    )
    expect(container.querySelector('.dammis-chewing')).not.toBeNull()
  })
})

describe('Egg / PetArt', () => {
  it('renders the egg', () => {
    render(<Egg color="#6c5ce7" wobble />)
    expect(screen.getByRole('img', { name: 'Ägg' })).toBeInTheDocument()
  })

  it('PetArt renders egg at stage 0 and Dammis otherwise', () => {
    const { rerender } = render(
      <PetArt species="dammis" stage={0} mood="happy" color="#f00" />,
    )
    expect(screen.getByRole('img', { name: 'Ägg' })).toBeInTheDocument()
    rerender(<PetArt species="dammis" stage={3} mood="hungry" color="#f00" />)
    expect(
      screen.getByRole('img', { name: 'Dammis, steg Stor, hungrig' }),
    ).toBeInTheDocument()
  })
})

const species = [
  { name: 'Bubblis', Art: Bubblis },
  { name: 'Moppis', Art: Moppis },
]

describe.each(species)('$name', ({ name, Art }) => {
  for (const stage of stages) {
    for (const mood of moods) {
      it(`renders stage ${stage} / ${mood}`, () => {
        render(<Art stage={stage} mood={mood} color="#4dabf7" />)
        expect(
          screen.getByRole('img', {
            name: `${name}, steg ${stageNames[stage]}, ${moodNames[mood]}`,
          }),
        ).toBeInTheDocument()
      })
    }
  }

  it('supports chewing', () => {
    const { container } = render(
      <Art stage={2} mood="happy" color="#4dabf7" chewing />,
    )
    expect(container.querySelector('.pet-chewing')).not.toBeNull()
  })
})

describe('Bubblis gradient ids', () => {
  it('are unique per instance and every url(#id) resolves', () => {
    const { container } = render(
      <>
        <Bubblis stage={4} mood="happy" color="#ff6b6b" />
        <Bubblis stage={4} mood="happy" color="#4dabf7" />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((e) => e.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    const html = container.innerHTML
    const refs = [...html.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])
    expect(refs.length).toBeGreaterThan(0)
    for (const ref of refs) expect(ids).toContain(ref)
  })
})

describe('PetArt species', () => {
  it('picks the right species', () => {
    const { rerender } = render(
      <PetArt species="bubblis" stage={2} mood="happy" color="#f00" />,
    )
    expect(
      screen.getByRole('img', { name: 'Bubblis, steg Liten, glad' }),
    ).toBeInTheDocument()
    rerender(<PetArt species="moppis" stage={3} mood="hungry" color="#f00" />)
    expect(
      screen.getByRole('img', { name: 'Moppis, steg Stor, hungrig' }),
    ).toBeInTheDocument()
    rerender(<PetArt species="dammis" stage={4} mood="sleeping" color="#f00" />)
    expect(
      screen.getByRole('img', { name: 'Dammis, steg Mästare, sover' }),
    ).toBeInTheDocument()
  })
})
