import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PICTURE_IDS } from '../../lib/puzzles/pictures'
import {
  AnswerCard,
  NumberLine,
  PictureGroups,
  PicturePattern,
  PictureRows,
  PuzzlePicture,
  TakeAway,
  TenFrame,
} from '.'
import { groupsNeedStack, patternPerRow } from './layout'

const EMOJI_RE = /\p{Extended_Pictographic}/u
const items = (el: Element, kind?: string) =>
  el.querySelectorAll(kind ? `[data-puz-item="${kind}"]` : '[data-puz-item]')

describe('PuzzlePicture', () => {
  it.each(PICTURE_IDS)('draws an illustration for %s, without emoji', (id) => {
    const { container } = render(<PuzzlePicture id={id} size={40} />)
    const svg = container.querySelector('svg')
    expect(svg, id).not.toBeNull()
    expect(svg?.querySelectorAll('path,circle').length).toBeGreaterThan(0)
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.getAttribute('width')).toBe('40')
    expect(container.textContent).toBe('')
  })

  it('draws every picture differently', () => {
    const drawings = new Set(
      PICTURE_IDS.map(
        (id) =>
          render(<PuzzlePicture id={id} />).container.querySelector('svg')!
            .innerHTML,
      ),
    )
    expect(drawings.size).toBe(PICTURE_IDS.length)
  })
})

describe('labelled images', () => {
  it('every visual is one role=img with hidden children', () => {
    const all = [
      <PictureGroups
        key="g"
        groups={[2, 3]}
        picture="socks"
        op="+"
        label="a"
      />,
      <TakeAway key="t" total={5} removed={2} picture="shoes" label="b" />,
      <TenFrame key="f" filled={4} added={3} label="c" />,
      <NumberLine key="n" from={0} to={20} marks={[0, 10, 20]} label="d" />,
      <PicturePattern key="p" items={['moon', 'heart']} label="e" />,
      <PictureRows key="r" rows={2} perRow={3} picture="soap" label="f" />,
    ]
    for (const [i, node] of all.entries()) {
      const { container, unmount } = render(node)
      const label = 'abcdef'[i]!
      const img = screen.getByRole('img', { name: label })
      expect(container.querySelectorAll('[role="img"]')).toHaveLength(1)
      expect(img.getAttribute('aria-label')).toBe(label)
      expect(img.children).toHaveLength(1)
      expect(img.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
      unmount()
    }
  })
})

describe('PictureGroups', () => {
  it('draws exactly the pictures of each group, and the plus sign', () => {
    const { container } = render(
      <PictureGroups groups={[2, 3]} picture="socks" op="+" label="2 + 3" />,
    )
    expect(items(container)).toHaveLength(5)
    expect(container.querySelectorAll('[data-puz-group]')).toHaveLength(2)
    expect(
      items(container.querySelector('[data-puz-group="0"]')!),
    ).toHaveLength(2)
    expect(
      items(container.querySelector('[data-puz-group="1"]')!),
    ).toHaveLength(3)
    expect(container.querySelectorAll('[data-puz-op="+"]')).toHaveLength(1)
  })

  it('has no plus sign without op, and handles 1, 4 and 10', () => {
    for (const n of [1, 4, 10]) {
      const { container, unmount } = render(
        <PictureGroups groups={[n]} picture="teddy" label="x" />,
      )
      expect(items(container)).toHaveLength(n)
      expect(container.querySelector('[data-puz-op]')).toBeNull()
      unmount()
    }
  })

  it('shows labels under three piles, and never a total', () => {
    const { container } = render(
      <PictureGroups
        groups={[3, 6, 9]}
        picture="books"
        labels={['Hög A', 'Hög B', 'Hög C']}
        label="Tre högar"
      />,
    )
    expect(items(container)).toHaveLength(18)
    expect(container.textContent).toBe('Hög AHög BHög C')
    expect(container.textContent).not.toMatch(/\d/)
  })
})

describe('TakeAway', () => {
  it('draws all of them, with the removed ones crossed out', () => {
    const { container } = render(
      <TakeAway total={10} removed={4} picture="shoes" label="10 - 4" />,
    )
    expect(items(container)).toHaveLength(10)
    const removed = items(container, 'removed')
    expect(removed).toHaveLength(4)
    for (const r of removed)
      expect(r.querySelector('.puz-cross')).not.toBeNull()
    expect(container.querySelectorAll('.puz-cross')).toHaveLength(4)
    expect(container.textContent).toBe('')
  })

  it('clamps removed to the total', () => {
    const { container } = render(
      <TakeAway total={3} removed={9} picture="moon" label="x" />,
    )
    expect(items(container)).toHaveLength(3)
    expect(items(container, 'removed')).toHaveLength(3)
  })
})

describe('TenFrame', () => {
  it('draws one frame for 10 or less, with the right counters', () => {
    const { container } = render(<TenFrame filled={3} label="x" />)
    expect(container.querySelectorAll('[data-puz-frame]')).toHaveLength(1)
    expect(container.querySelectorAll('.puz-cell-box')).toHaveLength(10)
    expect(items(container, 'filled')).toHaveLength(3)
    expect(container.querySelectorAll('[data-puz-empty]')).toHaveLength(7)
  })

  it('draws two frames for 7 + 5, the added ones in another shape', () => {
    const { container } = render(<TenFrame filled={7} added={5} label="x" />)
    expect(container.querySelectorAll('[data-puz-frame]')).toHaveLength(2)
    expect(container.querySelectorAll('.puz-cell-box')).toHaveLength(20)
    expect(items(container, 'filled')).toHaveLength(7)
    expect(items(container, 'added')).toHaveLength(5)
    expect(container.querySelectorAll('[data-puz-empty]')).toHaveLength(8)
    const a = items(container, 'filled')[0]!.innerHTML
    const b = items(container, 'added')[0]!.innerHTML
    expect(a).toContain('<circle')
    expect(b).not.toContain('<circle')
    expect(b).toContain('<path')
    expect(a).not.toBe(b)
  })

  it('fills twenty and never more', () => {
    const { container } = render(<TenFrame filled={20} added={5} label="x" />)
    expect(items(container)).toHaveLength(20)
    expect(items(container, 'added')).toHaveLength(0)
    expect(container.querySelectorAll('[data-puz-empty]')).toHaveLength(0)
  })

  it('shows no number', () => {
    const { container } = render(<TenFrame filled={6} added={4} label="x" />)
    expect(container.textContent).toBe('')
  })
})

describe('NumberLine', () => {
  const texts = (c: HTMLElement) =>
    Array.from(c.querySelectorAll('text')).map((t) => t.textContent)

  it('labels only the marks', () => {
    const { container } = render(
      <NumberLine from={0} to={20} marks={[0, 10, 20]} label="x" />,
    )
    expect(texts(container)).toEqual(['0', '10', '20'])
  })

  it('ignores marks outside the range and repeats', () => {
    const { container } = render(
      <NumberLine from={0} to={20} marks={[5, 5, 99, -3, 0]} label="x" />,
    )
    expect(texts(container)).toEqual(['0', '5'])
  })

  it('draws one arc for each jump', () => {
    const { container } = render(
      <NumberLine
        from={0}
        to={20}
        marks={[8]}
        jumps={[
          { from: 8, to: 10 },
          { from: 10, to: 15 },
        ]}
        label="x"
      />,
    )
    expect(container.querySelectorAll('[data-puz-jump]')).toHaveLength(2)
    expect(texts(container)).toEqual(['8'])
  })

  it('handles 0 to 100 and every number from 0 to 20 (staggered)', () => {
    const hundred = render(
      <NumberLine
        from={0}
        to={100}
        marks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
        label="x"
      />,
    )
    expect(texts(hundred.container)).toHaveLength(11)
    hundred.unmount()
    const all = render(
      <NumberLine
        from={0}
        to={20}
        marks={Array.from({ length: 21 }, (_, i) => i)}
        label="x"
      />,
    )
    expect(texts(all.container)).toHaveLength(21)
    expect(all.container.querySelector('svg')?.getAttribute('viewBox')).toBe(
      '0 0 360 152',
    )
  })
})

describe('PicturePattern', () => {
  it('draws the items and ends with one empty dashed slot', () => {
    const { container } = render(
      <PicturePattern items={['moon', 'heart', 'moon']} label="x" />,
    )
    expect(items(container)).toHaveLength(3)
    const slots = container.querySelectorAll('[data-puz-slot]')
    expect(slots).toHaveLength(1)
    expect(slots[0]!.querySelector('svg')).toBeNull()
    expect(container.querySelector('.puz-pattern-row')?.lastElementChild).toBe(
      slots[0],
    )
  })
})

describe('PictureRows', () => {
  it('draws rows times per row', () => {
    const { container } = render(
      <PictureRows rows={3} perRow={4} picture="socks" label="x" />,
    )
    expect(container.querySelectorAll('[data-puz-row]')).toHaveLength(3)
    expect(items(container)).toHaveLength(12)
  })

  it('draws 10 by 10 and no number', () => {
    const { container } = render(
      <PictureRows rows={10} perRow={10} picture="strawberry" label="x" />,
    )
    expect(items(container)).toHaveLength(100)
    expect(container.textContent).toBe('')
  })
})

describe('AnswerCard', () => {
  const card = (props: Partial<Parameters<typeof AnswerCard>[0]> = {}) => (
    <AnswerCard
      text="Fem"
      state="idle"
      onClick={() => {}}
      listen={<button type="button">Läs upp</button>}
      {...props}
    />
  )

  it('is one real button with the text, and the listen slot outside it', () => {
    const onClick = vi.fn()
    const { container } = render(card({ onClick, picture: 'socks' }))
    const main = screen.getByRole('button', { name: 'Fem' })
    expect(main).toBeEnabled()
    expect(main.querySelector('svg')).not.toBeNull()
    expect(main.querySelector('button')).toBeNull()
    expect(container.querySelectorAll('button button')).toHaveLength(0)
    const listen = screen.getByRole('button', { name: 'Läs upp' })
    expect(main).not.toContainElement(listen)
    expect(main.parentElement).toBe(listen.parentElement?.parentElement)
    fireEvent.click(main)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('works without a picture or a listen button', () => {
    const { container } = render(card({ listen: undefined }))
    expect(container.querySelectorAll('button')).toHaveLength(1)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('wrong: disabled, with calm hidden text and no red or cross', () => {
    const onClick = vi.fn()
    const { container } = render(card({ state: 'wrong', onClick }))
    const main = screen.getByRole('button', { name: /Fem/ })
    expect(main).toBeDisabled()
    expect(main).toHaveTextContent('Prova ett annat svar')
    expect(
      container.querySelector('.puz-answer')?.getAttribute('data-state'),
    ).toBe('wrong')
    expect(container.innerHTML).not.toMatch(/#d9472f|#c23b25/i)
    fireEvent.click(main)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('right: says so and carries a check stamp', () => {
    const { container } = render(card({ state: 'right' }))
    const main = screen.getByRole('button', { name: /Fem/ })
    expect(main).toHaveTextContent('Rätt svar')
    expect(main.querySelector('.puz-stamp')).not.toBeNull()
    expect(container.querySelector('.puz-answer')).toHaveAttribute(
      'data-state',
      'right',
    )
  })

  it('idle has no hidden status text', () => {
    render(card())
    const main = screen.getByRole('button', { name: 'Fem' })
    expect(main.textContent).toBe('Fem')
  })

  it('can be disabled from outside', () => {
    const onClick = vi.fn()
    render(card({ disabled: true, onClick }))
    const main = screen.getByRole('button', { name: 'Fem' })
    expect(main).toBeDisabled()
    fireEvent.click(main)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('keeps a long answer as plain text', () => {
    const text = 'Man tvättar händerna med tvål och vatten innan man äter'
    render(card({ text }))
    expect(screen.getByRole('button', { name: text })).toBeInTheDocument()
  })
})

describe('no emoji, no ids to clash', () => {
  it('draws no emoji text anywhere', () => {
    const { container } = render(
      <>
        <PictureGroups groups={[2, 3]} picture="socks" op="+" label="a" />
        <TakeAway total={5} removed={2} picture="heart" label="b" />
        <TenFrame filled={7} added={5} label="c" />
        <NumberLine from={0} to={100} marks={[0, 50, 100]} label="d" />
        <PicturePattern items={['moon']} label="e" />
        <PictureRows rows={2} perRow={2} picture="key" label="f" />
        <AnswerCard text="Ja" state="right" onClick={() => {}} />
      </>,
    )
    expect(EMOJI_RE.test(container.textContent ?? '')).toBe(false)
  })

  it('has unique ids, and every url reference resolves', () => {
    const { container } = render(
      <>
        <PictureGroups groups={[2, 3]} picture="socks" op="+" label="a" />
        <PictureGroups groups={[2, 3]} picture="socks" op="+" label="a" />
        <NumberLine from={0} to={20} marks={[0, 10]} label="d" />
        <NumberLine from={0} to={20} marks={[0, 10]} label="d" />
        <AnswerCard text="Ja" state="right" onClick={() => {}} />
        <AnswerCard text="Ja" state="right" onClick={() => {}} />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const [, ref] of container.innerHTML.matchAll(/url\(#([^)]+)\)/g))
      expect(ids).toContain(ref)
  })
})

describe('layout rules', () => {
  it('keeps the whole pattern with its empty slot on one row at 40px tiles', () => {
    // 9 tiles: (width - 9 - 8 * 8) / 9 >= 40
    expect(patternPerRow(9, 433)).toBe(9)
    expect(patternPerRow(9, 700)).toBe(9)
    expect(patternPerRow(4, 300)).toBe(4)
  })

  it('wraps into even rows, with no lonely tile, when tiles would be small', () => {
    expect(patternPerRow(9, 343)).toBe(5) // 5 + 4
    expect(patternPerRow(8, 343)).toBe(4) // 4 + 4
    for (let tiles = 2; tiles <= 12; tiles++) {
      for (let width = 120; width < 440; width += 7) {
        const per = patternPerRow(tiles, width)
        const rows = Math.ceil(tiles / per)
        if (per === tiles || per === 1) continue
        expect(
          tiles - (rows - 1) * per,
          `${tiles} at ${width}`,
        ).toBeGreaterThan(1)
        expect(per * rows - tiles).toBeLessThan(rows)
      }
    }
  })

  it('knows nothing about the width in jsdom: one row', () => {
    const { container } = render(
      <PicturePattern items={['moon', 'heart', 'moon', 'heart']} label="x" />,
    )
    const row = container.querySelector('.puz-pattern-row') as HTMLElement
    expect(row.style.getPropertyValue('--per')).toBe('5')
    expect(row.dataset.rows).toBe('1')
  })

  it('sets the number per row from the measured width', () => {
    const spy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 343 } as DOMRect)
    const { container } = render(
      <PicturePattern
        items={[
          'moon',
          'heart',
          'moon',
          'heart',
          'moon',
          'heart',
          'moon',
          'heart',
        ]}
        label="x"
      />,
    )
    const row = container.querySelector('.puz-pattern-row') as HTMLElement
    expect(row.style.getPropertyValue('--per')).toBe('5')
    expect(row.dataset.rows).toBe('2')
    // The empty slot is still the last tile, right after the last picture.
    expect(row.lastElementChild).toBe(
      container.querySelector('[data-puz-slot]'),
    )
    spy.mockRestore()
  })

  it('stacks two groups only when they cannot sit side by side', () => {
    expect(groupsNeedStack([4, 1], true, 343)).toBe(false)
    expect(groupsNeedStack([4, 1], true, 240)).toBe(true)
    expect(groupsNeedStack([5], false, 100)).toBe(false)
    expect(groupsNeedStack([2, 3], true, 0)).toBe(false)
  })

  it('puts the plus sign between the groups, also when they are stacked', () => {
    for (const width of [0, 200]) {
      const spy = vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockReturnValue({ width } as DOMRect)
      const { container, unmount } = render(
        <PictureGroups groups={[4, 3]} picture="socks" op="+" label="x" />,
      )
      const row = container.querySelector('.puz-groups-row')!
      const kids = Array.from(row.children)
      expect(kids).toHaveLength(3)
      expect(kids[0]!.querySelector('[data-puz-group="0"]')).not.toBeNull()
      expect(kids[1]).toHaveAttribute('data-puz-op', '+')
      expect(kids[2]!.querySelector('[data-puz-group="1"]')).not.toBeNull()
      expect(row.hasAttribute('data-stack')).toBe(width > 0)
      unmount()
      spy.mockRestore()
    }
  })

  it('draws piles as compact rows with the name on the left', () => {
    const { container } = render(
      <PictureGroups
        groups={[3, 6, 9]}
        picture="books"
        labels={['Hög 1', 'Hög 2', 'Hög 3']}
        label="x"
      />,
    )
    expect(container.querySelector('.puz-groups-row')).toHaveAttribute(
      'data-kind',
      'piles',
    )
  })
})
