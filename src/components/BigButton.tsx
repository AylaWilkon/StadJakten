import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './components.css'

interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode
  variant?: 'primary' | 'secondary' | 'success' | 'danger'
}

/** Large, kid-friendly button: icon on top/left, short label. */
export function BigButton({
  icon,
  variant = 'primary',
  className,
  children,
  type = 'button',
  ...rest
}: BigButtonProps) {
  return (
    <button
      type={type}
      className={`big-button big-button-${variant} ${className ?? ''}`}
      {...rest}
    >
      {icon && (
        <span className="big-button-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children && <span className="big-button-label">{children}</span>}
    </button>
  )
}
