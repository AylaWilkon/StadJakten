import type { ReactElement } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PetArt } from '../../features/pet/art'
import { PET_COLORS } from '../../lib/store'
import {
  ChoreTag,
  ClothesLine,
  EnvelopeTag,
  GrowthRuler,
  HouseDoor,
  HouseFront,
  HouseFrontStage,
  PaperConfetti,
  RoomScene,
  Rug,
  SignBoard,
  SkyWindow,
  ThoughtBubble,
  TreatBowl,
} from '.'
import { Icon } from '../icons'

const STAGES = ['Ägg', 'Bebis', 'Liten', 'Stor', 'Mästare']

function tag(done: boolean, onClick = vi.fn()) {
  return (
    <ClothesLine>
      <ChoreTag
        picture={<span>bild</span>}
        title="Duka bordet"
        treats={<span>2</span>}
        done={done}
        ariaLabel="Duka bordet, 2 godis"
        onClick={onClick}
        corner={<button type="button">Läs upp</button>}
        color="#69db7c"
      />
    </ClothesLine>
  )
}

describe('HouseDoor', () => {
  it('is one real button holding the pet and the name', () => {
    const onClick = vi.fn()
    render(
      <HouseDoor color={PET_COLORS[0]!} name="Ella" onClick={onClick}>
        <PetArt
          species="dammis"
          stage={2}
          mood="happy"
          color={PET_COLORS[0]!}
        />
      </HouseDoor>,
    )
    const button = screen.getByRole('button', { name: /Ella/ })
    expect(button).toBeInTheDocument()
    expect(button.querySelector('button')).toBeNull()
    expect(button.querySelector('[role="img"]')).not.toBeNull()
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('uses ariaLabel and keeps long names and every pet colour', () => {
    const name = 'Oskar-Alexander Lindqvist'.slice(0, 20)
    for (const color of PET_COLORS) {
      const { unmount } = render(
        <HouseDoor
          color={color}
          name={name}
          ariaLabel={`Öppna ${name}`}
          onClick={() => {}}
          badge={<span>3</span>}
        >
          <span />
        </HouseDoor>,
      )
      expect(
        screen.getByRole('button', { name: `Öppna ${name}` }),
      ).toBeVisible()
      expect(screen.getByText(name)).toBeInTheDocument()
      unmount()
    }
  })
})

describe('GrowthRuler', () => {
  it('reports progress toward the next stage', () => {
    render(
      <GrowthRuler
        stageNames={STAGES}
        stage={2}
        fraction={0.4}
        color="#ffd43b"
        label="Växt"
      />,
    )
    const bar = screen.getByRole('progressbar', { name: 'Växt' })
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    for (const name of STAGES)
      expect(screen.getByText(name)).toBeInTheDocument()
  })

  it('clamps out-of-range fractions', () => {
    const { rerender } = render(
      <GrowthRuler
        stageNames={STAGES}
        stage={4}
        fraction={7}
        color="#fff"
        label="Växt"
      />,
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
    rerender(
      <GrowthRuler
        stageNames={STAGES}
        stage={0}
        fraction={-1}
        color="#fff"
        label="Växt"
      />,
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })
})

describe('ChoreTag', () => {
  it('is a tappable button when not done, with the corner as a sibling', () => {
    const onClick = vi.fn()
    render(tag(false, onClick))
    const main = screen.getByRole('button', { name: 'Duka bordet, 2 godis' })
    expect(main).toBeEnabled()
    expect(main).toHaveAttribute('aria-disabled', 'false')
    expect(main.querySelector('button')).toBeNull()
    expect(main).not.toContainElement(screen.getByText('Läs upp'))
    fireEvent.click(main)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('is disabled and stamped when done', () => {
    const onClick = vi.fn()
    const { container } = render(tag(true, onClick))
    const main = screen.getByRole('button', { name: 'Duka bordet, 2 godis' })
    expect(main).toBeDisabled()
    expect(main).toHaveAttribute('aria-disabled', 'true')
    expect(container.querySelector('.house-tag-stamp')).not.toBeNull()
    fireEvent.click(main)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('never nests buttons', () => {
    const { container } = render(tag(false))
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })

  it('fits a 40 character title', () => {
    const title = 'Mata katten och torka bort alla tassar!!'
    expect(title).toHaveLength(40)
    render(
      <ClothesLine>
        <ChoreTag
          picture={null}
          title={title}
          treats={null}
          done={false}
          ariaLabel={title}
          onClick={() => {}}
          color="#fff"
        />
      </ClothesLine>,
    )
    expect(screen.getByText(title)).toBeInTheDocument()
  })
})

function envelope(
  state: 'new' | 'solved',
  extra: { onClick?: () => void; arriving?: boolean } = {},
) {
  return (
    <EnvelopeTag
      state={state}
      label="Kluring"
      ariaLabel="Kluring, öppna kuvertet"
      color="#8cc4dd"
      onClick={extra.onClick ?? (() => {})}
      arriving={extra.arriving}
    />
  )
}

describe('EnvelopeTag', () => {
  it('new: an <li> with a tappable button, visible label and seal', () => {
    const onClick = vi.fn()
    const { container } = render(<ul>{envelope('new', { onClick })}</ul>)
    const li = container.querySelector('li')!
    expect(li).toHaveClass('house-tag', 'house-envelope')
    expect(li).toHaveAttribute('data-state', 'new')
    const main = screen.getByRole('button', { name: 'Kluring, öppna kuvertet' })
    expect(main).toBeEnabled()
    expect(main).toHaveTextContent('Kluring')
    expect(main.querySelector('.house-envelope-flap')).not.toBeNull()
    expect(main.querySelector('.house-tag-stamp')).toBeNull()
    expect(main.querySelector('button')).toBeNull()
    fireEvent.click(main)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('solved: an open envelope with a check stamp, and disabled', () => {
    const onClick = vi.fn()
    const { container } = render(<ul>{envelope('solved', { onClick })}</ul>)
    const main = screen.getByRole('button', { name: 'Kluring, öppna kuvertet' })
    expect(main).toBeDisabled()
    expect(main).toHaveAttribute('aria-disabled', 'true')
    expect(main.querySelector('.house-tag-stamp')).not.toBeNull()
    expect(main.querySelector('.house-envelope-flap')).toBeNull()
    expect(container.querySelector('li')).toHaveAttribute(
      'data-state',
      'solved',
    )
    fireEvent.click(main)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('looks different from a chore tag and between its two states', () => {
    const html = (n: ReactElement) => render(<ul>{n}</ul>).container.innerHTML
    expect(html(envelope('new'))).not.toBe(html(envelope('solved')))
    const { container } = render(
      <ul>
        {envelope('new')}
        <ChoreTag
          picture={null}
          title="Kluring"
          treats={null}
          done={false}
          ariaLabel="x"
          onClick={() => {}}
          color="#8cc4dd"
        />
      </ul>,
    )
    const [a, b] = Array.from(container.querySelectorAll('li'))
    expect(a!.querySelector('.house-envelope-main')).not.toBeNull()
    expect(b!.querySelector('.house-envelope-main')).toBeNull()
  })

  it('arriving drops in once, but only while it is new', () => {
    const { container, rerender } = render(
      <ul>{envelope('new', { arriving: true })}</ul>,
    )
    expect(container.querySelector('.house-envelope-arrive')).not.toBeNull()
    rerender(<ul>{envelope('new')}</ul>)
    expect(container.querySelector('.house-envelope-arrive')).toBeNull()
    rerender(<ul>{envelope('solved', { arriving: true })}</ul>)
    expect(container.querySelector('.house-envelope-arrive')).toBeNull()
  })

  it('shares the chore tag classes inside a ClothesLine of mixed tags', () => {
    const { container } = render(
      <ClothesLine>
        {tag(false).props.children}
        {envelope('new')}
        {envelope('solved')}
        <ChoreTag
          picture={null}
          title="Torka damm"
          treats={null}
          done
          ariaLabel="Torka damm"
          onClick={() => {}}
          color="#fff"
        />
        {envelope('new')}
      </ClothesLine>,
    )
    const line = container.querySelector('ul.house-line')!
    const kids = Array.from(line.children)
    expect(kids).toHaveLength(5)
    for (const kid of kids) {
      expect(kid.tagName).toBe('LI')
      expect(kid).toHaveClass('house-tag')
      expect(kid.querySelector('.house-peg')).not.toBeNull()
      expect(kid.querySelector('.house-tag-swing')).not.toBeNull()
    }
    expect(line.querySelectorAll('.house-envelope')).toHaveLength(3)
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })

  it('never puts a button inside a button', () => {
    const { container } = render(<ul>{envelope('new')}</ul>)
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })
})

describe('ThoughtBubble', () => {
  it('is one labelled image whose pictures are hidden, with no text', () => {
    const { container } = render(
      <ThoughtBubble label="Vill ha godis och en kram" className="mine">
        <Icon name="treat" size={40} />
        <Icon name="heart" size={40} />
      </ThoughtBubble>,
    )
    const img = screen.getByRole('img', { name: 'Vill ha godis och en kram' })
    expect(img).toHaveClass('house-thought', 'mine')
    expect(img.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.textContent).toBe('')
    expect(
      container.querySelectorAll('.house-thought-content svg'),
    ).toHaveLength(2)
  })

  it('draws a cloud and two bubbles, not a speech tail', () => {
    const { container } = render(
      <ThoughtBubble label="x">
        <Icon name="moon" />
      </ThoughtBubble>,
    )
    const art = container.querySelector('.house-thought-art')!
    // cloud + 2 bubbles, each an offset fill and an outline
    expect(art.querySelectorAll('path')).toHaveLength(6)
  })
})

describe('kitchen scene', () => {
  it('draws the table as the floor and keeps its props hidden', () => {
    const { container } = render(
      <RoomScene kind="kitchen">
        <p>Hej</p>
      </RoomScene>,
    )
    expect(container.firstElementChild).toHaveClass('house-scene-kitchen')
    expect(container.querySelector('.house-table')).not.toBeNull()
    expect(container.querySelector('.house-prop-shelf')).not.toBeNull()
    expect(container.querySelector('.house-prop-rail')).not.toBeNull()
    expect(container.querySelector('.house-scene-bg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(screen.getByText('Hej')).toBeVisible()
  })
})

describe('ids', () => {
  it('stay unique with kitchens, envelopes and bubbles', () => {
    const { container } = render(
      <>
        <RoomScene kind="kitchen">x</RoomScene>
        <RoomScene kind="kitchen">x</RoomScene>
        <ul>
          {envelope('new')}
          {envelope('solved')}
        </ul>
        <ThoughtBubble label="a">
          <Icon name="treat" />
        </ThoughtBubble>
        <ThoughtBubble label="b">
          <Icon name="treat" />
        </ThoughtBubble>
      </>,
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const [, ref] of container.innerHTML.matchAll(/url\(#([^)]+)\)/g))
      expect(ids).toContain(ref)
  })

  it('are unique per instance across scenes and windows', () => {
    const { container } = render(
      <>
        <RoomScene kind="room" pattern="bubbles">
          <SkyWindow hour={8} />
          <SkyWindow hour={22} round />
        </RoomScene>
        <RoomScene kind="room" pattern="yarn">
          <SkyWindow hour={8} />
        </RoomScene>
        <RoomScene kind="yard">x</RoomScene>
        <RoomScene kind="yard">x</RoomScene>
        <RoomScene kind="hall">x</RoomScene>
        <TreatBowl />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((e) => e.id)
    expect(ids.length).toBeGreaterThan(6)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[A-Za-z][A-Za-z0-9_-]*$/)
    const refs = Array.from(container.innerHTML.matchAll(/url\(#([^)]+)\)/g))
    for (const [, ref] of refs) expect(ids).toContain(ref)
  })
})

describe('other parts', () => {
  it('RoomScene keeps content readable and decoration hidden', () => {
    const { container } = render(
      <RoomScene kind="attic">
        <p>Hej</p>
      </RoomScene>,
    )
    expect(screen.getByText('Hej')).toBeVisible()
    expect(
      container.querySelector('.house-scene-bg')?.getAttribute('aria-hidden'),
    ).toBe('true')
  })

  it('SkyWindow follows the hour', () => {
    const periods = [7, 13, 18, 23].map((hour) => {
      const { container, unmount } = render(<SkyWindow hour={hour} />)
      const p = container.querySelector('svg')?.getAttribute('data-period')
      unmount()
      return p
    })
    expect(periods).toEqual(['morning', 'day', 'evening', 'night'])
  })

  it('HouseFront is an image with a label', () => {
    render(<HouseFront lit={2} total={5} label="2 av 5 fönster tända" />)
    const img = screen.getByRole('img', { name: '2 av 5 fönster tända' })
    expect(img.querySelectorAll('[data-lit="true"]')).toHaveLength(2)
    expect(img.querySelectorAll('[data-lit="false"]')).toHaveLength(3)
  })

  it('Rug shows its children above a flat oval mat', () => {
    const { container } = render(
      <Rug color="#f00">
        <span>monster</span>
      </Rug>,
    )
    expect(screen.getByText('monster')).toBeInTheDocument()
    const mat = container.querySelector('.house-rug-mat')
    expect(mat?.getAttribute('viewBox')).toBe('0 0 300 100')
    expect(mat?.getAttribute('aria-hidden')).toBe('true')
  })

  it('SkyWindow is 180px wide by default', () => {
    const { container } = render(<SkyWindow hour={12} />)
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('180')
  })

  it('SignBoard is a div by default and can be a heading', () => {
    const { container, rerender } = render(<SignBoard>Hej</SignBoard>)
    expect(container.firstElementChild?.tagName).toBe('DIV')
    expect(screen.getByText('Hej')).toBeInTheDocument()
    rerender(<SignBoard as="h1">Hej</SignBoard>)
    expect(screen.getByRole('heading', { level: 1, name: 'Hej' })).toBeVisible()
    rerender(
      <SignBoard as="h2" className="x">
        Hej
      </SignBoard>,
    )
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('x')
  })

  it('HouseFrontStage puts title, house and content in order', () => {
    const { container } = render(
      <HouseFrontStage title={<h1>Titel</h1>} below={<button>Knapp</button>}>
        <HouseFront lit={1} total={3} label="hus" />
      </HouseFrontStage>,
    )
    const kids = Array.from(container.firstElementChild!.children).map(
      (e) => e.className,
    )
    expect(kids).toEqual([
      'house-front-title',
      'house-front-yard',
      'house-front-below',
    ])
    expect(screen.getByRole('img', { name: 'hus' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Knapp' })).toBeInTheDocument()
  })

  it('TreatBowl shows treats unless empty', () => {
    const { rerender, container } = render(
      <TreatBowl>
        <span>godis</span>
      </TreatBowl>,
    )
    expect(screen.getByText('godis')).toBeInTheDocument()
    rerender(
      <TreatBowl empty>
        <span>godis</span>
      </TreatBowl>,
    )
    expect(screen.queryByText('godis')).toBeNull()
    expect(container.querySelector('[data-empty="true"]')).not.toBeNull()
  })

  it('PaperConfetti is decorative', () => {
    const { container } = render(<PaperConfetti pieces={10} />)
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('.house-confetti-piece')).toHaveLength(10)
  })
})
