import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { useNav } from '../features/app/navigation'
import { useClock } from '../features/app/useClock'
import { stopVoice } from '../lib/voice'
import { RoomScene, SignBoard } from './house'
import { Icon } from './icons'
import './components.css'

type SceneProps = ComponentProps<typeof RoomScene>

interface ScreenProps {
  title?: string
  /** Which room of the dollhouse this is. Default: the parent's calm desk. */
  scene?: SceneProps['kind']
  /** Wallpaper pattern (used by the 'room' scene). */
  pattern?: SceneProps['pattern']
  /** Show the button that goes back to the hallway. Default true. */
  showHome?: boolean
  /** Optional element on the right side of the top bar. */
  right?: ReactNode
  /** Tint for the scene, e.g. the child's color. */
  tint?: string
  children: ReactNode
}

/** Full-screen layout used by every screen: a room, a top bar and content. */
export function Screen({
  title,
  scene = 'desk',
  pattern,
  showHome = true,
  right,
  tint,
  children,
}: ScreenProps) {
  const home = useNav((s) => s.home)
  const { hour } = useClock()
  const longestWord = Math.max(
    1,
    ...(title ?? '').split(/\s+/).map((word) => word.length),
  )
  return (
    <RoomScene kind={scene} color={tint} pattern={pattern} hour={hour}>
      <header
        className="screen-bar"
        style={{ '--sign-len': longestWord } as CSSProperties}
      >
        <div className="screen-bar-side">
          {showHome && (
            <button
              type="button"
              className="icon-button"
              onClick={() => {
                stopVoice()
                home()
              }}
              aria-label="Hem"
            >
              <Icon name="home" size={44} />
            </button>
          )}
        </div>
        {title &&
          (scene === 'desk' ? (
            <h1 className="screen-title">{title}</h1>
          ) : (
            <SignBoard as="h1" className="screen-sign">
              {title}
            </SignBoard>
          ))}
        <div className="screen-bar-side screen-bar-right">{right}</div>
      </header>
      <main className="screen-content">{children}</main>
    </RoomScene>
  )
}
