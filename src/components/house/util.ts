import { useId, type CSSProperties } from 'react'

/** A per-instance id that is safe inside SVG `url(#...)` references. */
export function useSvgId(): string {
  return 'h' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ')
}

/** Typed helper for passing CSS custom properties through `style`. */
export function vars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties
}

/** Small stable number from a string, so decoration varies but never flickers. */
export function hashString(text: string): number {
  let h = 7
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}
