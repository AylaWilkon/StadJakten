import type { ReactNode } from 'react'
import { CHORE_ART_BY_EMOJI, normalizeEmoji } from './choreKeys'
import { CHORE_ICONS_A } from './choreIconsA'
import { CHORE_ICONS_B } from './choreIconsB'
import { INK } from './palette'
import type { IconName } from './types'
import { UI_ICONS } from './uiIcons'

export type { IconName } from './types'
export { CHORE_ICON_KEYS } from './choreKeys'

const CHORE_ART: Record<string, () => ReactNode> = {
  ...CHORE_ICONS_A,
  ...CHORE_ICONS_B,
}

function Svg({
  size,
  label,
  className,
  children,
}: {
  size: number
  label?: string
  className?: string
  children: ReactNode
}) {
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const)
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      focusable="false"
      {...a11y}
    >
      <g strokeLinecap="round" strokeLinejoin="round" stroke={INK}>
        {children}
      </g>
    </svg>
  )
}

export function Icon({
  name,
  size = 32,
  title,
  className,
}: {
  name: IconName
  size?: number
  title?: string
  className?: string
}) {
  return (
    <Svg size={size} label={title} className={className}>
      {UI_ICONS[name]()}
    </Svg>
  )
}

/** The chore's saved emoji key shown as our own illustration. Always decorative. */
export function ChoreIcon({
  icon,
  size = 32,
  className,
}: {
  icon: string
  size?: number
  className?: string
}) {
  const art = CHORE_ART_BY_EMOJI.get(normalizeEmoji(icon))
  const draw = art ? CHORE_ART[art] : undefined
  if (!draw) {
    return (
      <span
        aria-hidden="true"
        className={className}
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          fontSize: size * 0.85,
          lineHeight: `${size}px`,
          textAlign: 'center',
        }}
      >
        {icon}
      </span>
    )
  }
  return (
    <Svg size={size} className={className}>
      {draw()}
    </Svg>
  )
}
