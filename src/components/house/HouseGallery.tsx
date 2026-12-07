import { useState, type ReactNode } from 'react'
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
  type WallPattern,
} from '.'
import { Icon } from '../icons'

const STAGES = ['Ägg', 'Bebis', 'Liten', 'Stor', 'Mästare'] as const
const SPECIES = ['dammis', 'bubblis', 'moppis'] as const
const PATTERN: Record<(typeof SPECIES)[number], WallPattern> = {
  dammis: 'tufts',
  bubblis: 'bubbles',
  moppis: 'yarn',
}
const NAMES = ['Ella', 'Oskar-Alexander Lindqvist', 'Moa']

const SCENES = [
  'hall',
  'room',
  'yard',
  'attic',
  'front',
  'desk',
  'kitchen',
  'parts',
]

function Treat({ color = '#d9472f' }: { color?: string }) {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <circle
        cx="17"
        cy="17"
        r="12"
        fill={color}
        stroke="#2d2440"
        strokeWidth="3"
      />
    </svg>
  )
}

function Treats({ n }: { n: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <Treat key={i} color={['#d9472f', '#f2b83b', '#f0a3a0'][i % 3]} />
      ))}
    </>
  )
}

function Doors({ onPick }: { onPick: () => void }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
        justifyContent: 'center',
        padding: '12px 8px 150px',
      }}
    >
      {PET_COLORS.slice(0, 3).map((color, i) => (
        <HouseDoor
          key={color}
          color={color}
          name={NAMES[i]!}
          onClick={onPick}
          badge={i === 0 ? <Treats n={2} /> : undefined}
        >
          <PetArt
            species={SPECIES[i]!}
            stage={(i + 2) as 2 | 3 | 4}
            mood="happy"
            color={color}
            size={150}
          />
        </HouseDoor>
      ))}
    </div>
  )
}

function ChoreLine({ color }: { color: string }) {
  const [done, setDone] = useState<number[]>([1])
  const titles = [
    'Duka bordet',
    'Städa rummet',
    'Mata katten och byta vatten i skålen på altanen',
    'Torka damm',
    'Plocka disk',
  ]
  return (
    <ClothesLine>
      {titles.map((title, i) => (
        <ChoreTag
          key={title}
          title={title}
          color={color}
          done={done.includes(i)}
          popped={done.includes(i) && i === done[done.length - 1]}
          picture={<Treat color="#f2b83b" />}
          treats={<Treats n={(i % 3) + 1} />}
          ariaLabel={`${title}, ${(i % 3) + 1} godis`}
          onClick={() => setDone((d) => [...d, i])}
          corner={i === 0 ? <Treat color="#f0a3a0" /> : undefined}
        />
      ))}
      <EnvelopeTag
        state="new"
        label="Kluring"
        ariaLabel="Kluring: öppna kuvertet"
        color={color}
        onClick={() => {}}
      />
      <EnvelopeTag
        state="solved"
        label="Kluring"
        ariaLabel="Kluring: löst"
        color={color}
        onClick={() => {}}
      />
    </ClothesLine>
  )
}

function Room({ hour }: { hour: number }) {
  const [i, setI] = useState(0)
  const species = SPECIES[i % 3]!
  const color = PET_COLORS[i % PET_COLORS.length]!
  const petSize = window.innerWidth < 600 ? 150 : 220
  return (
    <RoomScene kind="room" color={color} pattern={PATTERN[species]} hour={hour}>
      <SignBoard as="h1">Dammis rum</SignBoard>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '0 12px',
        }}
      >
        <SkyWindow hour={hour} size={window.innerWidth < 600 ? 130 : 180} />
        <GrowthRuler
          stageNames={STAGES}
          stage={2}
          fraction={0.4}
          color={color}
          label="Växt"
        />
      </div>
      <div className="house-floor-spot" style={{ gap: 4, flexWrap: 'wrap' }}>
        <Rug color={color}>
          <PetArt
            species={species}
            stage={3}
            mood="happy"
            color={color}
            size={petSize}
          />
        </Rug>
        <TreatBowl>
          <Treats n={4} />
        </TreatBowl>
      </div>
      <div style={{ textAlign: 'center', padding: '0 0 12px' }}>
        <button type="button" onClick={() => setI((n) => n + 1)}>
          Nästa färg och art
        </button>
      </div>
    </RoomScene>
  )
}

function Parts({ hour }: { hour: number }) {
  const section = (title: string, node: ReactNode) => (
    <section style={{ margin: '0 0 28px' }}>
      <h2>{title}</h2>
      {node}
    </section>
  )
  return (
    <RoomScene kind="desk">
      <div style={{ padding: 16, maxWidth: 960, margin: '0 auto' }}>
        {section(
          'SkyWindow',
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {[7, 13, 18, 23].map((h) => (
              <SkyWindow key={h} hour={h} size={110} />
            ))}
            <SkyWindow hour={hour} size={110} round />
            <SkyWindow hour={23} size={110} round />
          </div>,
        )}
        {section(
          'SignBoard',
          <SignBoard as="h2">Städa rummet med en lång rubrik</SignBoard>,
        )}
        {section(
          'Rug and bowls',
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <Rug color={PET_COLORS[3]!}>
              <PetArt
                species="bubblis"
                stage={2}
                mood="sleeping"
                color={PET_COLORS[3]!}
                size={150}
              />
            </Rug>
            <TreatBowl empty />
            <TreatBowl>
              <Treats n={7} />
            </TreatBowl>
          </div>,
        )}
        {section(
          'GrowthRuler',
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <GrowthRuler
              stageNames={STAGES}
              stage={0}
              fraction={0}
              color={PET_COLORS[0]!}
              label="Växt"
            />
            <GrowthRuler
              stageNames={STAGES}
              stage={4}
              fraction={1}
              color={PET_COLORS[4]!}
              label="Växt"
            />
          </div>,
        )}
        {section('Clothes line', <ChoreLine color={PET_COLORS[2]!} />)}
        {section(
          'ThoughtBubble',
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <ThoughtBubble label="Monstret vill ha godis">
              <Icon name="treat" size={56} />
            </ThoughtBubble>
            <ThoughtBubble label="Monstret vill ha godis, kärlek och sova">
              <Icon name="treat" size={44} />
              <Icon name="heart" size={44} />
              <Icon name="moon" size={44} />
            </ThoughtBubble>
          </div>,
        )}
        {section(
          'HouseFront',
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <HouseFront lit={2} total={5} label="2 av 5 fönster tända" />
            <HouseFront lit={0} total={3} label="0 av 3 fönster tända" />
          </div>,
        )}
        {section(
          'Buttons',
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <button type="button" className="big-button big-button-primary">
              Spara
            </button>
            <button type="button" className="big-button big-button-secondary">
              Tillbaka
            </button>
            <button type="button" className="big-button big-button-success">
              Klart
            </button>
            <button type="button" className="big-button big-button-danger">
              Ta bort
            </button>
            <button
              type="button"
              className="big-button big-button-primary"
              disabled
            >
              Låst
            </button>
            <button type="button" className="icon-button">
              A
            </button>
          </div>,
        )}
      </div>
    </RoomScene>
  )
}

/** Dev-only: pick a scene with `?scene=hall|room|yard|attic|front|desk|parts`. */
export function HouseGallery() {
  const params = new URLSearchParams(window.location.search)
  const scene = params.get('scene') ?? 'hall'
  const hourParam = Number(params.get('hour'))
  const [nowHour] = useState(() => new Date().getHours())
  const hour = params.has('hour') ? hourParam : nowHour
  const [burst, setBurst] = useState(0)
  const noop = () => {}

  if (!SCENES.includes(scene)) return <p>Unknown scene: {scene}</p>
  if (scene === 'hall')
    return (
      <RoomScene kind="hall">
        <SignBoard as="h1">Vem är du?</SignBoard>
        <Doors onPick={noop} />
      </RoomScene>
    )
  if (scene === 'room') return <Room hour={hour} />
  if (scene === 'yard')
    return (
      <RoomScene kind="yard" hour={hour}>
        <SignBoard as="h1">Trädgården</SignBoard>
        <div
          style={{
            display: 'flex',
            gap: 12,
            justifyContent: 'center',
            alignItems: 'flex-end',
            minHeight: '55vh',
          }}
        >
          {SPECIES.map((s, i) => (
            <PetArt
              key={s}
              species={s}
              stage={3}
              mood="happy"
              color={PET_COLORS[i]!}
              size={140}
            />
          ))}
        </div>
      </RoomScene>
    )
  if (scene === 'attic')
    return (
      <RoomScene kind="attic" hour={hour}>
        <SignBoard as="h1">Vinden: bossen</SignBoard>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          {SPECIES.map((s, i) => (
            <PetArt
              key={s}
              species={s}
              stage={4}
              mood="happy"
              color={PET_COLORS[i + 3]!}
              size={130}
            />
          ))}
        </div>
        <ChoreLine color={PET_COLORS[1]!} />
      </RoomScene>
    )
  if (scene === 'front')
    return (
      <RoomScene kind="front" hour={hour}>
        <HouseFrontStage
          title={<SignBoard as="h1">Välkommen!</SignBoard>}
          below={
            <button
              type="button"
              className="big-button big-button-primary"
              onClick={() => setBurst((n) => n + 1)}
            >
              Konfetti
            </button>
          }
        >
          <HouseFront lit={3} total={5} label="3 av 5 fönster tända" />
        </HouseFrontStage>
        {burst > 0 ? <PaperConfetti key={burst} /> : null}
      </RoomScene>
    )
  if (scene === 'kitchen')
    return (
      <RoomScene kind="kitchen">
        <SignBoard as="h1">Köket</SignBoard>
      </RoomScene>
    )
  if (scene === 'desk')
    return (
      <RoomScene kind="desk">
        <div style={{ padding: 24, maxWidth: 720, margin: '0 auto' }}>
          <h1>Föräldraläge</h1>
          <p>Lugn pärm, inga leksaker.</p>
          <label>
            Namn <input defaultValue="Ella" />
          </label>
        </div>
      </RoomScene>
    )
  return <Parts hour={hour} />
}
