import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getInstallState, promptInstall } from '../../lib/install'
import { InstallSection } from './InstallSection'

vi.mock('../../lib/install', () => ({
  getInstallState: vi.fn(),
  promptInstall: vi.fn(),
  subscribeInstall: vi.fn(() => () => {}),
  useInstall: () => vi.mocked(getInstallState)(),
}))

const setState = (s: ReturnType<typeof getInstallState>) =>
  vi.mocked(getInstallState).mockReturnValue(s)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('InstallSection', () => {
  it('shows the installed status', () => {
    setState('installed')
    render(<InstallSection />)
    expect(screen.getByText('Installera som app')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Spelet är installerat på den här enheten.',
    )
  })

  it('explains the iOS way', () => {
    setState('ios')
    render(<InstallSection />)
    expect(
      screen.getByText(/tryck på Dela-knappen i Safari/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('explains the http limitation', () => {
    setState('insecure')
    render(<InstallSection />)
    expect(screen.getByText(/inte säker \(http\)/)).toBeInTheDocument()
  })

  it('gives manual instructions otherwise', () => {
    setState('manual')
    render(<InstallSection />)
    expect(
      screen.getByText(/välj Installera app eller Lägg till på startskärmen/),
    ).toBeInTheDocument()
  })

  it('installs on click and shows the installed status when accepted', async () => {
    setState('ready')
    vi.mocked(promptInstall).mockResolvedValue('accepted')
    render(<InstallSection />)
    expect(screen.getByText(/öppnas i helskärm/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Installera appen/ }))
    expect(promptInstall).toHaveBeenCalledTimes(1)
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Spelet är installerat på den här enheten.',
      ),
    )
  })

  it('keeps the button when the prompt is dismissed', async () => {
    setState('ready')
    vi.mocked(promptInstall).mockResolvedValue('dismissed')
    render(<InstallSection />)
    fireEvent.click(screen.getByRole('button', { name: /Installera appen/ }))
    await waitFor(() => expect(promptInstall).toHaveBeenCalled())
    expect(screen.queryByRole('status')).toBeNull()
  })
})
