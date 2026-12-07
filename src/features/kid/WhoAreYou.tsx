import type { CSSProperties } from 'react'
import { HouseDoor } from '../../components/house'
import { Icon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { SpeakButton } from '../../components/SpeakButton'
import { getUnopenedChests } from '../../lib/game/boss'
import { getStage } from '../../lib/game/growth'
import { getMood } from '../../lib/game/mood'
import { playPetSound, playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import { lineText, say } from '../../lib/voice'
import { useNav } from '../app/navigation'
import { useClock } from '../app/useClock'
import { PetArt } from '../pet/art'
import { FEELING } from './feeling'
import { doorsPerRow, hallDoorWidth, useViewport } from './viewport'
import './kid.css'

/** The hallway: one door per child, with the pet in the window. */
export function WhoAreYou() {
  const children = useGameStore((s) => s.children)
  const bosses = useGameStore((s) => s.bosses)
  const go = useNav((s) => s.go)
  const { today: day } = useClock()
  const vp = useViewport()
  const door = hallDoorWidth(vp, children.length)
  const oneRow = children.length <= doorsPerRow(vp, door)

  return (
    <Screen
      scene="hall"
      title="Vem är du?"
      showHome={false}
      right={
        <>
          <SpeakButton
            text={lineText('who.prompt')}
            onSpeak={() => say('who.prompt')}
          />
          <button
            type="button"
            className="icon-button"
            aria-label="Föräldraläge"
            onClick={() => go({ name: 'parent' })}
          >
            <Icon name="key" size={44} />
          </button>
        </>
      }
    >
      <div
        className={`kid-hall ${oneRow ? 'kid-hall-one-row' : ''}`}
        style={{ '--hall-door': `${door}px` } as CSSProperties}
      >
        {children.map((child) => {
          const stage = getStage(child.pet.treatsEaten)
          const pocket = child.pet.treatsInPocket
          const hasChest = getUnopenedChests(bosses, child.id).length > 0
          return (
            <HouseDoor
              key={child.id}
              color={child.color}
              name={child.name}
              badge={
                pocket > 0 || hasChest ? (
                  <span className="kid-badge">
                    {pocket > 0 && (
                      <span
                        className="kid-badge-part"
                        role="img"
                        aria-label={`${pocket} godis`}
                      >
                        <Icon name="treat" size={30} />
                        <span aria-hidden="true">{pocket}</span>
                      </span>
                    )}
                    {hasChest && (
                      <Icon name="chest" size={34} title="Skattkista väntar" />
                    )}
                  </span>
                ) : undefined
              }
              onClick={() => {
                unlockAudio()
                // The monster answers with a sound that fits its mood.
                const mood = getMood(child.pet.lastFedOn, day)
                if (stage === 0) playSound('tap')
                else playPetSound(child.pet.species, FEELING[mood])
                go({ name: 'pet', childId: child.id })
              }}
            >
              <PetArt
                species={child.pet.species}
                stage={stage}
                mood={getMood(child.pet.lastFedOn, day)}
                color={child.pet.color}
                size={140}
              />
            </HouseDoor>
          )
        })}
      </div>
    </Screen>
  )
}
