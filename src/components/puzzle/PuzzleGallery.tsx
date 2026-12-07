import { useState, type ReactNode } from 'react'
import { PetArt } from '../../features/pet/art'
import { PICTURE_IDS, type PictureId } from '../../lib/puzzles/pictures'
import { PET_COLORS } from '../../lib/store'
import {
  ChoreTag,
  ClothesLine,
  EnvelopeTag,
  RoomScene,
  SignBoard,
  ThoughtBubble,
} from '../house'
import { Icon } from '../icons'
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

const LONG =
  'Man tvättar händerna med tvål och vatten innan man äter mat, varje dag'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ margin: '0 0 32px' }}>
      <h2 style={{ fontSize: 16, margin: '0 0 8px' }}>{title}</h2>
      <div style={{ display: 'grid', gap: 20 }}>{children}</div>
    </section>
  )
}

function Listen() {
  return (
    <button
      type="button"
      className="icon-button speak-button"
      aria-label="Läs upp"
    >
      <Icon name="listen" size={40} />
    </button>
  )
}

function Cards() {
  const [picked, setPicked] = useState<number | null>(null)
  const states = ['idle', 'wrong', 'right'] as const
  return (
    <>
      {states.map((state) => (
        <AnswerCard
          key={state}
          state={state}
          text={`Svar (${state})`}
          picture="strawberry"
          onClick={() => {}}
          listen={<Listen />}
        />
      ))}
      <AnswerCard
        state="idle"
        text="Utan bild"
        onClick={() => {}}
        listen={<Listen />}
      />
      <AnswerCard
        state="idle"
        text="Utan lyssna-knapp"
        picture="key"
        onClick={() => {}}
      />
      <AnswerCard
        state="idle"
        text="Avstängd"
        disabled
        onClick={() => {}}
        listen={<Listen />}
      />
      <AnswerCard
        state={picked === 1 ? 'wrong' : 'idle'}
        text={LONG}
        onClick={() => setPicked(1)}
        listen={<Listen />}
      />
      <AnswerCard
        state={picked === 2 ? 'right' : 'idle'}
        text="Ett långt ord: Överraskningsfrukostbricka"
        picture="plate"
        onClick={() => setPicked(2)}
        listen={<Listen />}
      />
    </>
  )
}

function All() {
  const lineIds: PictureId[] = ['socks', 'shoes', 'socks', 'shoes', 'socks']
  return (
    <div
      style={{
        padding: 16,
        maxWidth: 680,
        margin: '0 auto',
        background: '#bfe0d8',
        minHeight: '100vh',
      }}
    >
      <Section title="PictureGroups: 1, 4 and 10 in one group">
        <PictureGroups groups={[1]} picture="teddy" label="1 nalle" />
        <PictureGroups groups={[4]} picture="sponge" label="4 svampar" />
        <PictureGroups groups={[10]} picture="strawberry" label="10 godis" />
      </Section>
      <Section title="PictureGroups: 2 + 3, three piles with labels">
        <PictureGroups
          groups={[2, 3]}
          picture="socks"
          op="+"
          label="2 plus 3 strumpor"
        />
        <PictureGroups
          groups={[3, 6, 9]}
          picture="books"
          labels={['Hög A', 'Hög B', 'Hög C']}
          label="Tre högar böcker"
        />
        <PictureGroups
          groups={[10, 10]}
          picture="heart"
          op="+"
          label="10 plus 10 hjärtan"
        />
      </Section>
      <Section title="TakeAway: 10 - 4, 3 - 0, 5 - 5">
        <TakeAway total={10} removed={4} picture="shoes" label="10 minus 4" />
        <TakeAway total={3} removed={0} picture="plant" label="3 minus 0" />
        <TakeAway total={5} removed={5} picture="moon" label="5 minus 5" />
      </Section>
      <Section title="TenFrame: 7 + 5, 20, 3, 10">
        <TenFrame filled={7} added={5} label="7 plus 5" />
        <TenFrame filled={20} label="Tjugo" />
        <TenFrame filled={3} label="Tre" />
        <TenFrame filled={6} added={4} label="6 plus 4" />
      </Section>
      <Section title="NumberLine: 0-20 with jumps, 0-100, every number">
        <NumberLine
          from={0}
          to={20}
          marks={[0, 5, 10, 15, 20]}
          jumps={[
            { from: 8, to: 10 },
            { from: 10, to: 15 },
          ]}
          label="Tallinje 0 till 20"
        />
        <NumberLine
          from={0}
          to={20}
          marks={Array.from({ length: 21 }, (_, i) => i)}
          label="Tallinje med alla tal"
        />
        <NumberLine
          from={0}
          to={100}
          marks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
          jumps={[
            { from: 30, to: 60 },
            { from: 60, to: 67 },
          ]}
          label="Tallinje 0 till 100"
        />
        <NumberLine
          from={0}
          to={100}
          marks={[0, 100]}
          label="Tallinje utan mellanrum"
        />
      </Section>
      <Section title="PicturePattern">
        <PicturePattern items={lineIds} label="Mönster" />
        <PicturePattern items={['moon']} label="Kort mönster" />
        <PicturePattern
          items={[
            'moon',
            'heart',
            'key',
            'moon',
            'heart',
            'key',
            'moon',
            'heart',
          ]}
          label="Långt mönster"
        />
      </Section>
      <Section title="PictureRows: 2x5, 3x4, 10x10">
        <PictureRows rows={2} perRow={5} picture="soap" label="2 rader med 5" />
        <PictureRows
          rows={3}
          perRow={4}
          picture="socks"
          label="3 rader med 4"
        />
        <PictureRows
          rows={10}
          perRow={10}
          picture="strawberry"
          label="10 gånger 10"
        />
      </Section>
      <Section title="AnswerCard">
        <Cards />
      </Section>
      <Section title="All pictures">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {PICTURE_IDS.map((id) => (
            <figure key={id} style={{ margin: 0, textAlign: 'center' }}>
              <PuzzlePicture id={id} size={64} />
              <figcaption style={{ fontSize: 12 }}>{id}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
    </div>
  )
}

const TITLES = [
  'Duka bordet',
  'Städa rummet',
  'Torka damm',
  'Plocka disk',
  'Vattna blommor',
  'Mata katten',
  'Bädda sängen',
]

/** A line mixing chore tags and envelopes, in the given order. */
function MixedLine({ count }: { count: number }) {
  const color = PET_COLORS[2]!
  return (
    <ClothesLine>
      {Array.from({ length: count }, (_, i) =>
        i % 3 === 1 ? (
          <EnvelopeTag
            key={i}
            state={i % 2 === 0 ? 'solved' : 'new'}
            label="Kluring"
            ariaLabel="Kluring"
            color={color}
            arriving={i === 1}
            onClick={() => {}}
          />
        ) : (
          <ChoreTag
            key={i}
            title={TITLES[i % TITLES.length]!}
            color={color}
            done={i === 2}
            picture={<PuzzlePicture id="vacuum" size={56} />}
            treats={<Icon name="treat" size={24} />}
            ariaLabel={TITLES[i % TITLES.length]!}
            onClick={() => {}}
          />
        ),
      )}
    </ClothesLine>
  )
}

function Lines() {
  return (
    <RoomScene kind="room" color={PET_COLORS[2]!}>
      <SignBoard as="h1">Tvättlinan</SignBoard>
      {[1, 2, 3, 4, 5, 7].map((n) => (
        <div key={n} style={{ margin: '0 0 12px' }}>
          <MixedLine count={n} />
        </div>
      ))}
    </RoomScene>
  )
}

function Kitchen() {
  const [state, setState] = useState<'idle' | 'wrong' | 'right'>('idle')
  return (
    <RoomScene kind="kitchen">
      <SignBoard as="h1">Kluringen</SignBoard>
      <div
        style={{
          width: 'min(100%, 460px)',
          margin: '0 auto',
          padding: '0 16px',
          display: 'grid',
          gap: 16,
        }}
      >
        <PictureGroups
          groups={[2, 3]}
          picture="socks"
          op="+"
          label="2 plus 3 strumpor"
        />
        <AnswerCard
          state={state === 'wrong' ? 'wrong' : 'idle'}
          text="Fyra"
          onClick={() => setState('wrong')}
          listen={<Listen />}
        />
        <AnswerCard
          state={state === 'right' ? 'right' : 'idle'}
          text="Fem"
          picture="socks"
          onClick={() => setState('right')}
          listen={<Listen />}
        />
      </div>
    </RoomScene>
  )
}

function Bubble() {
  const color = PET_COLORS[1]!
  return (
    <RoomScene kind="room" color={color} pattern="bubbles">
      <SignBoard as="h1">Dammis rum</SignBoard>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          padding: '0 24px',
        }}
      >
        <ThoughtBubble label="Dammis vill ha godis och en kram">
          <Icon name="treat" size={56} />
          <Icon name="heart" size={56} />
        </ThoughtBubble>
        <ThoughtBubble label="Dammis vill ha godis, en kram och sova">
          <Icon name="treat" size={44} />
          <Icon name="heart" size={44} />
          <Icon name="moon" size={44} />
        </ThoughtBubble>
      </div>
      <div className="house-floor-spot">
        <PetArt
          species="dammis"
          stage={3}
          mood="happy"
          color={color}
          size={170}
        />
      </div>
    </RoomScene>
  )
}

/** Dev-only: `?scene=kitchen|line|bubble`, or everything on one page. */
export function PuzzleGallery() {
  const scene = new URLSearchParams(window.location.search).get('scene')
  if (scene === 'kitchen') return <Kitchen />
  if (scene === 'line') return <Lines />
  if (scene === 'bubble') return <Bubble />
  return <All />
}
