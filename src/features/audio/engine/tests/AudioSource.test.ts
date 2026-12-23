import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MockAudioContext, MockAudioBufferSourceNode, MockMediaStreamAudioSourceNode, installWebAudioMocks } from '@/test/mocks/webAudio'
import { mockMediaDevices, MockMediaStream, MockMediaStreamTrack } from '@/test/mocks/mediaDevices'
import { AudioSource } from '../AudioSource'

describe('AudioSource', () => {
  beforeEach(() => {
    installWebAudioMocks()
  })

  it('requests a live stream with disabled browser enhancements', async () => {
    const getUserMedia = vi.fn().mockResolvedValue(new MockMediaStream())
    mockMediaDevices({ getUserMedia })
    const source = new AudioSource()

    await source.loadMediaStream('interface-1')

    expect(getUserMedia).toHaveBeenCalledWith(expect.objectContaining({
      audio: expect.objectContaining({
        deviceId: 'interface-1',
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
        latency: { ideal: 0 },
      }),
      video: false,
    }))
  })

  it('loads and caches demo audio', async () => {
    const context = new MockAudioContext()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    }))
    const source = new AudioSource()

    await source.loadAudioBuffer(context as unknown as AudioContext, '/demo.wav')
    await source.loadAudioBuffer(context as unknown as AudioContext, '/demo.wav')

    expect(fetch).toHaveBeenCalledOnce()
    expect(context.decodeAudioData).toHaveBeenCalledOnce()
  })

  it('creates a looping demo buffer source', async () => {
    const context = new MockAudioContext()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    }))
    const source = new AudioSource()

    await source.loadAudioBuffer(context as unknown as AudioContext, '/demo.wav')
    await source.loadSource(context as unknown as AudioContext, 'demo')

    expect(source.sourceNode).toBeInstanceOf(MockAudioBufferSourceNode)
    expect((source.sourceNode as unknown as MockAudioBufferSourceNode).loop).toBe(true)
  })

  it('stops all live stream tracks and clears stream state', async () => {
    const track = new MockMediaStreamTrack()
    mockMediaDevices({ getUserMedia: vi.fn().mockResolvedValue(new MockMediaStream([track])) })
    const source = new AudioSource()
    await source.loadMediaStream('interface-1')

    const context = new MockAudioContext()
    await source.loadSource(context as unknown as AudioContext, 'live')
    expect(source.sourceNode).toBeInstanceOf(MockMediaStreamAudioSourceNode)

    source.disposeStream()

    expect(track.stop).toHaveBeenCalledOnce()
    expect(source.isStreamLoaded()).toBe(false)
  })

  it('reports capture latency as unavailable when the browser omits it', async () => {
    const track = new MockMediaStreamTrack()
    track.getSettings.mockReturnValue({})
    mockMediaDevices({ getUserMedia: vi.fn().mockResolvedValue(new MockMediaStream([track])) })
    const source = new AudioSource()

    await source.loadMediaStream('interface-1')

    expect(source.getInputLatencySeconds()).toBeNull()
  })
})
