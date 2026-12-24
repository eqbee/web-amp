import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const engineMocks = vi.hoisted(() => ({
  create: vi.fn(),
  engine: {
    canChangeOutputDevices: true,
    dispose: vi.fn(),
    endStream: vi.fn(),
    stopDemoPlayback: vi.fn(),
  },
}))

const hookMocks = vi.hoisted(() => ({
  permissions: {
    microphonePermissionStatus: 'granted',
    microphonePermissionError: null,
    queryMicrophonePermission: vi.fn().mockResolvedValue('granted'),
    markMicrophonePermissionGranted: vi.fn(),
  },
  devices: {
    inputDevices: [],
    outputDevices: [],
    refreshDevices: vi.fn().mockResolvedValue({ inputDevices: [], outputDevices: [] }),
    isLoadingAudioDevices: false,
  },
}))

vi.mock('@/features/audio/engine/AudioEngine', () => ({
  AudioEngine: {
    create: engineMocks.create,
  },
}))

vi.mock('../hooks/useAudioPermissions', () => ({
  useAudioPermissions: () => hookMocks.permissions,
}))

vi.mock('../hooks/useAudioDevices', () => ({
  useAudioDevices: () => hookMocks.devices,
}))

vi.mock('../components/InputPanel', () => ({
  InputPanel: ({ inputMode }: { inputMode: string }) => <div>Input mode: {inputMode}</div>,
}))

vi.mock('../components/AmplifierPanel', () => ({
  AmplifierPanel: () => <div>Amplifier panel</div>,
}))

vi.mock('../components/OutputPanel', () => ({
  OutputPanel: () => <div>Output panel</div>,
}))

vi.mock('@/components/ui/card', () => ({
  Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardAction: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/ui/switch', () => ({
  Switch: ({ checked, onCheckedChange, disabled, id }: {
    checked: boolean
    onCheckedChange: (checked: boolean) => void
    disabled?: boolean
    id: string
  }) => (
    <input
      id={id}
      type="checkbox"
      role="switch"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onCheckedChange(event.target.checked)}
    />
  ),
}))

vi.mock('@/components/ui/label', () => ({
  Label: ({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) =>
    <label htmlFor={htmlFor}>{children}</label>,
}))

vi.mock('@/components/ui/separator', () => ({
  Separator: () => <hr />,
}))

vi.mock('@/components/ui/toast', () => ({
  toast: { add: vi.fn() },
}))

import { AudioConsole } from '../AudioConsole'

describe('AudioConsole', () => {
  beforeEach(() => {
    engineMocks.create.mockReset()
    engineMocks.engine.dispose.mockReset()
    engineMocks.engine.endStream.mockReset()
    engineMocks.engine.stopDemoPlayback.mockReset()
    engineMocks.create.mockResolvedValue(engineMocks.engine)
    hookMocks.permissions.queryMicrophonePermission.mockReset()
    hookMocks.permissions.queryMicrophonePermission.mockResolvedValue('granted')
    hookMocks.devices.refreshDevices.mockReset()
    hookMocks.devices.refreshDevices.mockResolvedValue({ inputDevices: [], outputDevices: [] })
  })

  it('initializes the engine lazily and prevents duplicate initialization', async () => {
    render(<AudioConsole />)

    expect(engineMocks.create).not.toHaveBeenCalled()

    const demoSwitch = screen.getByRole('switch', { name: 'Demo mode' })
    fireEvent.click(demoSwitch)

    await waitFor(() => expect(engineMocks.create).toHaveBeenCalledOnce())
    await waitFor(() => expect(screen.getByText('Input mode: demo')).toBeInTheDocument())

    fireEvent.click(demoSwitch)
    await waitFor(() => expect(engineMocks.create).toHaveBeenCalledOnce())
  })

  it('stops the previous source when switching input modes', async () => {
    render(<AudioConsole />)

    const demoSwitch = screen.getByRole('switch', { name: 'Demo mode' })
    fireEvent.click(demoSwitch)
    await waitFor(() => expect(engineMocks.create).toHaveBeenCalledOnce())
    fireEvent.click(demoSwitch)

    await waitFor(() => expect(engineMocks.engine.stopDemoPlayback).toHaveBeenCalled())
  })

  it('disposes the initialized engine when the console unmounts', async () => {
    const { unmount } = render(<AudioConsole />)

    fireEvent.click(screen.getByRole('switch', { name: 'Demo mode' }))
    await waitFor(() => expect(engineMocks.create).toHaveBeenCalledOnce())
    await waitFor(() => expect(screen.getByText('Input mode: demo')).toBeInTheDocument())

    unmount()

    expect(engineMocks.engine.dispose).toHaveBeenCalledOnce()
  })

  it('disposes an engine that finishes initializing after unmount', async () => {
    let resolveInitialization!: (engine: typeof engineMocks.engine) => void
    engineMocks.create.mockReturnValue(new Promise(resolve => {
      resolveInitialization = resolve
    }))
    const { unmount } = render(<AudioConsole />)

    fireEvent.click(screen.getByRole('switch', { name: 'Demo mode' }))
    await waitFor(() => expect(engineMocks.create).toHaveBeenCalledOnce())

    unmount()

    await act(async () => {
      resolveInitialization(engineMocks.engine)
      await Promise.resolve()
    })

    expect(engineMocks.engine.dispose).toHaveBeenCalledOnce()
  })
})
