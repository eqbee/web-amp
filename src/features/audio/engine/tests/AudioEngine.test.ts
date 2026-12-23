import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MockAudioContext, MockAudioNode, installWebAudioMocks } from '@/test/mocks/webAudio'
import { MockMediaStream, MockMediaStreamTrack, mockMediaDevices } from '@/test/mocks/mediaDevices'

vi.mock('../AudioAmplifier', () => ({
  AudioAmplifier: {
    createAudioAmplifier: vi.fn(),
    loadAmpModel: vi.fn(),
    disposeAmplifier: vi.fn(),
  },
}))

import { AudioAmplifier } from '../AudioAmplifier'
import { AudioEngine } from '../AudioEngine'

describe('AudioEngine', () => {
  let context: MockAudioContext

  beforeEach(() => {
    context = installWebAudioMocks()
    mockMediaDevices()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    }))
    vi.mocked(AudioAmplifier.createAudioAmplifier).mockResolvedValue({
      headNode: new MockAudioNode() as never,
      cabinetNode: new MockAudioNode() as never,
    })
  })

  it('creates and initializes an engine', async () => {
    const engine = await AudioEngine.create()

    expect(AudioAmplifier.createAudioAmplifier).toHaveBeenCalledOnce()
    expect(engine.canChangeOutputDevices).toBe(true)
  })

  it('sets output device, volume, input volume, EQ, and amplifier model', async () => {
    const engine = await AudioEngine.create()

    await engine.setOutputDeviceId('speakers')
    engine.setInputVolume(0.5)
    engine.setOutputVolume(0.25)
    engine.setEqGain('low', 4)
    await engine.setAmpModel(2)

    expect(context.setSinkId).toHaveBeenCalledWith('speakers')
    const inputGain = context.createGain.mock.results[0].value
    const outputGain = context.createGain.mock.results[1].value
    const lowEq = context.createBiquadFilter.mock.results[2].value
    expect(inputGain.gain.setTargetAtTime).toHaveBeenCalledWith(0.5, 1, 0.02)
    expect(outputGain.gain.setTargetAtTime).toHaveBeenCalledWith(0.25, 1, 0.02)
    expect(lowEq.gain.setTargetAtTime).toHaveBeenCalledWith(4, 1, 0.015)
    expect(AudioAmplifier.loadAmpModel).toHaveBeenCalledWith(context, expect.anything(), 2)
  })

  it('plays and stops demo audio', async () => {
    const engine = await AudioEngine.create()

    await engine.playDemo('/demo.wav')
    await engine.stopDemoPlayback()

    const source = context.createBufferSource.mock.results.at(-1)?.value
    expect(source.start).toHaveBeenCalledOnce()
    expect(source.stop).toHaveBeenCalledOnce()
  })

  it('starts and ends live audio capture', async () => {
    const engine = await AudioEngine.create()

    await engine.startStream('interface-1')
    expect(engine.getLatencyDiagnostics()).toEqual({
      sampleRate: 48000,
      captureLatencySeconds: 0.01,
      baseLatencySeconds: 0.008,
      outputLatencySeconds: 0.012,
    })
    await engine.endStream()

    expect(context.createMediaStreamSource).toHaveBeenCalledOnce()
  })

  it('disposes an active microphone capture and stops its media tracks', async () => {
    const track = new MockMediaStreamTrack()
    mockMediaDevices({
      getUserMedia: vi.fn().mockResolvedValue(new MockMediaStream([track])),
    })
    const engine = await AudioEngine.create()

    await engine.startStream('interface-1')
    await engine.dispose()

    expect(context.createMediaStreamSource).toHaveBeenCalledOnce()
    expect(track.stop).toHaveBeenCalledOnce()
    expect(AudioAmplifier.disposeAmplifier).toHaveBeenCalledOnce()
    expect(context.close).toHaveBeenCalledOnce()
  })

  it('disposes sources, amplifier resources, and the audio context', async () => {
    const engine = await AudioEngine.create()

    await engine.dispose()
    await engine.dispose()

    expect(AudioAmplifier.disposeAmplifier).toHaveBeenCalledOnce()
    expect(context.close).toHaveBeenCalledOnce()
  })
})
