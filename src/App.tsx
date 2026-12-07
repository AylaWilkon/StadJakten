import { useEffect } from 'react'
import { useNav } from './features/app/navigation'
import { useClock } from './features/app/useClock'
import { BossScreen } from './features/boss/BossScreen'
import { ChoresScreen } from './features/kid/ChoresScreen'
import { PetScreen } from './features/kid/PetScreen'
import { WhoAreYou } from './features/kid/WhoAreYou'
import { Onboarding } from './features/onboarding/Onboarding'
import { ParentMode } from './features/parent/ParentMode'
import { PuzzleScreen } from './features/puzzle/PuzzleScreen'
import { useGameStore } from './lib/store'
import { useScrollTop } from './lib/useScrollTop'

function App() {
  const isSetUp = useGameStore(
    (s) => s.settings.pin !== null && s.children.length > 0,
  )
  const screen = useNav((s) => s.screen)
  const children = useGameStore((s) => s.children)
  const chores = useGameStore((s) => s.chores)
  const ensureWeeklyBoss = useGameStore((s) => s.ensureWeeklyBoss)
  const { today } = useClock()
  useScrollTop(screen)

  // A new day or changed chores can mean a new boss, or a different size for
  // one that hasn't been hit yet. Does nothing when the boss is up to date.
  useEffect(() => {
    if (isSetUp) ensureWeeklyBoss()
  }, [isSetUp, today, chores, children, ensureWeeklyBoss])

  if (!isSetUp) return <Onboarding />

  // A child may have been removed in parent mode while its screen was open.
  if ('childId' in screen && !children.some((c) => c.id === screen.childId)) {
    return <WhoAreYou />
  }

  switch (screen.name) {
    case 'who':
      return <WhoAreYou />
    case 'pet':
      return <PetScreen childId={screen.childId} />
    case 'chores':
      return <ChoresScreen childId={screen.childId} />
    case 'boss':
      return <BossScreen childId={screen.childId} />
    case 'puzzle':
      return (
        <PuzzleScreen
          key={`${screen.childId}-${screen.slot}`}
          childId={screen.childId}
          slot={screen.slot}
        />
      )
    case 'parent':
      return <ParentMode />
  }
}

export default App
