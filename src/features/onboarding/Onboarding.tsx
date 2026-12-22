import { CloudPanel } from '../parent/CloudPanel'
import { useMemo, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { HouseFront, HouseFrontStage } from '../../components/house'
import { ChoreIcon, Icon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { CHORE_LIBRARY } from '../../lib/game/choreLibrary'
import { unlockAudio } from '../../lib/sound'
import { DEFAULT_PUZZLES } from '../../lib/puzzles/daily'
import { useGameStore } from '../../lib/store'
import { useScrollTop } from '../../lib/useScrollTop'
import { unlockVoice } from '../../lib/voice'
import { useNav } from '../app/navigation'
import { ChildForm, type ChildFormValues } from '../parent/ChildForm'
import { PinPad } from '../parent/PinPad'
import { PetArt } from '../pet/art'
import './onboarding.css'

interface LocalChild extends ChildFormValues {
  key: string
}

/** templateId -> childKey -> explicit choice (falls back to the template default). */
type Overrides = Record<string, Record<string, boolean>>

const STEP_TITLES = ['Välkommen', 'PIN-kod', 'Barn', 'Uppdrag', 'Klart']

let keyCounter = 0
const newKey = () => `child-${++keyCounter}`

/** One window per completed step; on the last step the whole house is lit. */
function House({ step }: { step: number }) {
  return (
    <HouseFront
      lit={step >= STEP_TITLES.length ? STEP_TITLES.length : step - 1}
      total={STEP_TITLES.length}
      label={`Steg ${step} av ${STEP_TITLES.length}: ${STEP_TITLES[step - 1]}`}
    />
  )
}

function SmallHouse({ step }: { step: number }) {
  return (
    <div className="onb-house-small">
      <House step={step} />
      <p className="onb-stepname" aria-hidden="true">
        Steg {step} av {STEP_TITLES.length}: {STEP_TITLES[step - 1]}
      </p>
    </div>
  )
}

function Treats({ n }: { n: number }) {
  return (
    <span className="onb-size" role="img" aria-label={`${n} godis`}>
      {Array.from({ length: n }, (_, i) => (
        <Icon key={i} name="treat" size={24} />
      ))}
    </span>
  )
}

function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <div className="onb-flex onb-big">
      <HouseFrontStage
        title={
          <div className="parent-card onb-center onb-intro">
            <h2>Välkommen till StädJakten!</h2>
            <p>
              Varje barn får ett eget monster som växer när barnen hjälper till
              hemma.
            </p>
            <p>
              Du bestämmer uppdragen. Klarar barnen dem får de godis att mata
              monstret med.
            </p>
          </div>
        }
        below={
          <BigButton icon={<Icon name="door" size={34} />} onClick={onNext}>
            Kom igång
          </BigButton>
        }
      >
        <House step={1} />
      </HouseFrontStage>
      <CloudPanel welcome />
    </div>
  )
}

function PinStep({ onDone }: { onDone: (pin: string) => void }) {
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState<string | undefined>()

  return (
    <div className="parent-card onb-step onb-center">
      <h2>Välj en PIN-kod för föräldraläget</h2>
      <PinPad
        title={first === null ? 'Välj PIN-kod' : 'Skriv samma PIN igen'}
        error={error}
        onComplete={(pin) => {
          if (first === null) {
            setFirst(pin)
            setError(undefined)
          } else if (pin === first) {
            onDone(pin)
          } else {
            setFirst(null)
            setError('Koderna var inte likadana. Börja om.')
          }
        }}
      />
      <p className="onb-note">
        PIN-koden är ett barnlås så att barnen inte ändrar uppdragen – inget
        riktigt lösenord.
      </p>
    </div>
  )
}

function ChildrenStep({
  kids,
  setKids,
  onNext,
}: {
  kids: LocalChild[]
  setKids: (k: LocalChild[]) => void
  onNext: () => void
}) {
  const [adding, setAdding] = useState(kids.length === 0)

  return (
    <div className="onb-step">
      <div className="parent-card">
        <h2>Vilka barn ska vara med?</h2>
      </div>
      {kids.length > 0 && (
        <ul className="onb-list">
          {kids.map((k) => (
            <li key={k.key} className="onb-card onb-childrow">
              <PetArt
                species={k.species}
                stage={1}
                mood="happy"
                color={k.color}
                size={72}
              />
              <div className="onb-grow">
                <strong>{k.name}</strong>
                <div className="onb-note">Monster: {k.petName}</div>
              </div>
              <button
                type="button"
                className="onb-remove"
                aria-label={`Ta bort ${k.name}`}
                onClick={() => setKids(kids.filter((x) => x.key !== k.key))}
              >
                <Icon name="close" size={30} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <ChildForm
          // Remount for a fresh form each time it is opened.
          key={kids.length}
          saveLabel="Spara barnet"
          onCancel={kids.length > 0 ? () => setAdding(false) : undefined}
          onSave={(v) => {
            setKids([...kids, { ...v, key: newKey() }])
            setAdding(false)
          }}
        />
      ) : (
        <BigButton
          variant="secondary"
          icon={<Icon name="plus" size={32} />}
          onClick={() => setAdding(true)}
        >
          Lägg till ett barn till
        </BigButton>
      )}
      <div className="onb-actions">
        <BigButton disabled={kids.length === 0 || adding} onClick={onNext}>
          Nästa
        </BigButton>
      </div>
    </div>
  )
}

function ChoresStep({
  kids,
  overrides,
  setOverrides,
  onNext,
}: {
  kids: LocalChild[]
  overrides: Overrides
  setOverrides: (o: Overrides) => void
  onNext: () => void
}) {
  const isOn = (tplId: string, suggested: 'all' | 'older', key: string) =>
    overrides[tplId]?.[key] ?? suggested === 'all'

  const setChild = (tplId: string, key: string, value: boolean) =>
    setOverrides({
      ...overrides,
      [tplId]: { ...overrides[tplId], [key]: value },
    })

  return (
    <div className="onb-step">
      <div className="parent-card">
        <h2>Välj uppdrag att börja med</h2>
        <p className="onb-note">Du kan ändra allt senare i föräldraläget.</p>
      </div>
      <ul className="onb-list">
        {CHORE_LIBRARY.map((t) => {
          const chosen = kids.filter((k) => isOn(t.id, t.suggestedFor, k.key))
          const checked = chosen.length > 0
          return (
            <li key={t.id} className="onb-card onb-chorerow">
              <input
                type="checkbox"
                className="onb-checkbox"
                aria-label={t.title}
                checked={checked}
                onChange={() =>
                  setOverrides({
                    ...overrides,
                    [t.id]: Object.fromEntries(
                      kids.map((k) => [k.key, !checked]),
                    ),
                  })
                }
              />
              <span className="onb-choreicon">
                <ChoreIcon icon={t.icon} size={40} />
              </span>
              <span className="onb-grow">
                <span className="onb-choretitle">{t.title}</span>
                <Treats n={t.size} />
              </span>
              <span className="onb-chips">
                {kids.map((k) => {
                  const on = isOn(t.id, t.suggestedFor, k.key)
                  return (
                    <button
                      key={k.key}
                      type="button"
                      className="onb-chip"
                      aria-pressed={on}
                      aria-label={`${k.name}: ${t.title}`}
                      style={
                        on
                          ? { background: k.color, borderColor: '#2d2440' }
                          : undefined
                      }
                      onClick={() => setChild(t.id, k.key, !on)}
                    >
                      {k.name}
                    </button>
                  )
                })}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="onb-actions">
        <BigButton onClick={onNext}>Nästa</BigButton>
      </div>
    </div>
  )
}

export function Onboarding() {
  const setPinStore = useGameStore((s) => s.setPin)
  const addChild = useGameStore((s) => s.addChild)
  const addChoresFromLibrary = useGameStore((s) => s.addChoresFromLibrary)

  const [step, setStep] = useState(1)
  useScrollTop(step)
  const [pin, setPin] = useState<string | null>(null)
  const [kids, setKids] = useState<LocalChild[]>([])
  const [overrides, setOverrides] = useState<Overrides>({})

  const items = useMemo(
    () =>
      CHORE_LIBRARY.map((t) => ({
        templateId: t.id,
        keys: kids
          .filter((k) => overrides[t.id]?.[k.key] ?? t.suggestedFor === 'all')
          .map((k) => k.key),
      })).filter((i) => i.keys.length > 0),
    [kids, overrides],
  )

  const finish = () => {
    unlockAudio()
    unlockVoice()
    if (pin === null) return
    setPinStore(pin)
    const idByKey = new Map<string, string>()
    for (const k of kids) {
      const child = addChild({
        name: k.name,
        color: k.color,
        species: k.species,
        petName: k.petName,
        puzzles: { ...DEFAULT_PUZZLES, level: k.puzzleLevel },
      })
      idByKey.set(k.key, child.id)
    }
    addChoresFromLibrary(
      items.map((i) => ({
        templateId: i.templateId,
        childIds: i.keys.map((key) => idByKey.get(key)!),
      })),
    )
    useNav.getState().home()
  }

  return (
    <Screen
      title="StädJakten"
      scene="front"
      showHome={false}
      right={
        step > 1 && step < 5 ? (
          <button
            type="button"
            className="icon-button"
            aria-label="Tillbaka"
            onClick={() => setStep(step - 1)}
          >
            <Icon name="back" size={40} />
          </button>
        ) : undefined
      }
    >
      {step === 1 && <WelcomeStep onNext={() => setStep(2)} />}
      {step > 1 && step < 5 && <SmallHouse step={step} />}
      {step === 2 && (
        <PinStep
          onDone={(p) => {
            setPin(p)
            setStep(3)
          }}
        />
      )}
      {step === 3 && (
        <ChildrenStep kids={kids} setKids={setKids} onNext={() => setStep(4)} />
      )}
      {step === 4 && (
        <ChoresStep
          kids={kids}
          overrides={overrides}
          setOverrides={setOverrides}
          onNext={() => setStep(5)}
        />
      )}
      {step === 5 && (
        <div className="onb-flex onb-big">
          <HouseFrontStage
            title={
              <div className="parent-card onb-center onb-intro">
                <h2>
                  Allt är klart! <Icon name="party" size={36} />
                </h2>
                <p>
                  {kids.length} barn och {items.length} uppdrag är redo.
                </p>
                <p>
                  Kluringar är frivilliga och kommer efter uppdragen. Du väljer
                  matte eller quiz i föräldraläget.
                </p>
              </div>
            }
            below={
              <BigButton
                variant="success"
                icon={<Icon name="door" size={34} />}
                onClick={finish}
              >
                Starta spelet
              </BigButton>
            }
          >
            <House step={5} />
          </HouseFrontStage>
        </div>
      )}
    </Screen>
  )
}
