import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const consoleMocks = vi.hoisted(() => ({
  context: {
    isPending: false,
    getAudioEngine: vi.fn(),
    microphonePermissionStatus: 'granted',
    microphonePermissionError: null,
    markMicrophonePermissionGranted: vi.fn(),
    inputDevices: [] as MediaDeviceInfo[],
    outputDevices: [] as MediaDeviceInfo[],
    isLoadingAudioDevices: false,
    refreshDevices: vi.fn().mockResolvedValue({ inputDevices: [], outputDevices: [] }),
    queryMicrophonePermission: vi.fn(),
  },
}))

vi.mock('../../AudioConsoleContext', () => ({
  useAudioConsole: () => consoleMocks.context,
}))

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, ...props }: React.ComponentProps<'button'>) =>
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>,
}))

vi.mock('@/components/ui/slider', () => ({
  Slider: ({ id, value, onValueChange, disabled, min, max, step }: {
    id: string
    value: number
    onValueChange: (value: number) => void
    disabled?: boolean
    min?: number
    max?: number
    step?: number
  }) => (
    <input
      id={id}
      aria-label={id}
      type="range"
      value={value}
      disabled={disabled}
      min={min}
      max={max}
      step={step}
      onChange={(event) => onValueChange(Number(event.target.value))}
    />
  ),
}))

vi.mock('@/components/ui/select', () => ({
  Select: ({ id, items, value, onValueChange, disabled }: {
    id?: string
    items: Array<{ label: string; value: string | number }>
    value: string | number | null
    onValueChange: (value: string | number | null) => void
    disabled?: boolean
  }) => (
    <select
      aria-label={id ?? 'select'}
      value={value ?? ''}
      disabled={disabled}
      onChange={(event) => {
        const item = items.find(candidate => String(candidate.value) === event.target.value)
        onValueChange(item ? item.value : null)
      }}
    >
      {items.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
    </select>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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

vi.mock('@/components/ui/tooltip', () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children, render }: { children?: React.ReactNode; render?: React.ReactNode }) => render ?? <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('@/components/ui/card', () => ({}))
vi.mock('@/components/ui/item', () => ({
  Item: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ItemActions: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ItemContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ItemDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ItemMedia: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ItemTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { AmplifierPanel } from '../AmplifierPanel'
import { InputPanel } from '../InputPanel'
import { OutputPanel } from '../OutputPanel'
import { DemoControls } from '../DemoControls'
import { LiveAudioControls } from '../LiveAudioControls'

describe('Audio components', () => {
  beforeEach(() => {
    consoleMocks.context.isPending = false
    consoleMocks.context.microphonePermissionStatus = 'granted'
    consoleMocks.context.inputDevices = []
    consoleMocks.context.outputDevices = []
    consoleMocks.context.isLoadingAudioDevices = false
    consoleMocks.context.getAudioEngine.mockReset()
    consoleMocks.context.markMicrophonePermissionGranted.mockReset()
  })

  it('changes amplifier model and EQ bands', async () => {
    const engine = {
      setAmpModel: vi.fn(),
      setEqGain: vi.fn(),
    }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    render(<AmplifierPanel />)

    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '2' } })
    fireEvent.change(screen.getByRole('slider', { name: 'bass-eq' }), { target: { value: '6' } })

    await vi.waitFor(() => expect(engine.setAmpModel).toHaveBeenCalledWith(2))
    await vi.waitFor(() => expect(engine.setEqGain).toHaveBeenCalledWith('low', 6))
  })

  it('changes input gain and treats the minimum as muted', async () => {
    const engine = { setInputVolume: vi.fn() }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    render(<InputPanel inputMode="demo" />)

    fireEvent.change(screen.getByRole('slider', { name: 'input-volume' }), { target: { value: '-24' } })

    await vi.waitFor(() => expect(engine.setInputVolume).toHaveBeenCalledWith(0))
  })

  it('changes output volume, mutes, unmutes, and selects an output', async () => {
    const engine = {
      setOutputVolume: vi.fn(),
      setOutputDeviceId: vi.fn(),
    }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    consoleMocks.context.outputDevices = [
      { deviceId: 'speaker-1', label: 'Speakers', kind: 'audiooutput', groupId: 'group', toJSON: () => ({}) },
    ] as MediaDeviceInfo[]
    render(<OutputPanel canChangeOutputDevices />)

    fireEvent.change(screen.getByRole('slider', { name: 'output-volume' }), { target: { value: '-12' } })
    fireEvent.click(screen.getAllByRole('button')[0])
    fireEvent.change(screen.getByRole('combobox', { name: 'output-select' }), { target: { value: 'speaker-1' } })

    await vi.waitFor(() => expect(engine.setOutputVolume).toHaveBeenCalled())
    expect(engine.setOutputVolume).toHaveBeenLastCalledWith(0)
    await vi.waitFor(() => expect(engine.setOutputDeviceId).toHaveBeenCalledWith('speaker-1'))
  })

  it('starts and stops demo playback', async () => {
    const engine = { playDemo: vi.fn(), stopDemoPlayback: vi.fn() }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    render(<DemoControls />)

    fireEvent.click(screen.getByRole('button', { name: /Play Demo/i }))
    await vi.waitFor(() => expect(engine.playDemo).toHaveBeenCalledWith(expect.stringMatching(/demo\.wav$/)))

    fireEvent.click(screen.getByRole('button', { name: /Stop/i }))
    await vi.waitFor(() => expect(engine.stopDemoPlayback).toHaveBeenCalledOnce())
  })

  it('starts and stops live audio and changes input device', async () => {
    const engine = {
      startStream: vi.fn(),
      endStream: vi.fn(),
      getLatencyDiagnostics: vi.fn().mockReturnValue({
        sampleRate: 48000,
        captureLatencySeconds: 0.01,
        baseLatencySeconds: 0.008,
        outputLatencySeconds: 0.012,
      }),
    }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    consoleMocks.context.inputDevices = [
      { deviceId: 'mic-1', label: 'Microphone', kind: 'audioinput', groupId: 'group', toJSON: () => ({}) },
    ] as MediaDeviceInfo[]
    render(<LiveAudioControls />)

    fireEvent.click(screen.getByRole('button', { name: /Start Audio Capture/i }))
    await vi.waitFor(() => expect(engine.startStream).toHaveBeenCalledWith('default'))
    expect(await screen.findByText(/Capture ~10.0 ms/)).toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'input-select' }), { target: { value: 'mic-1' } })
    await vi.waitFor(() => expect(engine.endStream).toHaveBeenCalled())
  })

  it('hides the unsupported-permission warning after capture succeeds', async () => {
    consoleMocks.context.microphonePermissionStatus = 'unsupported'
    consoleMocks.context.markMicrophonePermissionGranted.mockImplementation(() => {
      consoleMocks.context.microphonePermissionStatus = 'granted'
    })
    const engine = {
      startStream: vi.fn().mockResolvedValue(undefined),
      getLatencyDiagnostics: vi.fn().mockReturnValue(null),
    }
    consoleMocks.context.getAudioEngine.mockResolvedValue(engine)
    const { rerender } = render(<LiveAudioControls />)

    expect(screen.getByText('Mic access needed')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Request access' }))

    await vi.waitFor(() => {
      expect(engine.startStream).toHaveBeenCalledWith('default')
      expect(consoleMocks.context.markMicrophonePermissionGranted).toHaveBeenCalledOnce()
    })

    rerender(<LiveAudioControls />)
    expect(screen.queryByText('Mic access needed')).not.toBeInTheDocument()
  })
})
