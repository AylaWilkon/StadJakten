import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import App from '../../App'
import { useGameStore } from '../../lib/store'
import { useNav } from '../app/navigation'

beforeEach(() => {
  useGameStore.getState().resetAll()
  localStorage.clear()
  useNav.setState({ screen: { name: 'who' } })
})

it('shows the onboarding welcome with an empty store', () => {
  render(<App />)
  expect(screen.getByText('Välkommen till StädJakten!')).toBeInTheDocument()
})
