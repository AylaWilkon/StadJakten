import { isSpeechAvailable, sayText } from './voice'

export { isSpeechAvailable }

/** Speaks text with the device's best Swedish voice. One voice at a time. */
export function speak(text: string): void {
  sayText(text)
}
