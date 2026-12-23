import { vi } from 'vitest'

export class MockMediaStreamTrack {
  stop = vi.fn()
  getSettings = vi.fn().mockReturnValue({ latency: 0.01 })
}

export class MockMediaStream {
  tracks: MockMediaStreamTrack[]

  constructor(tracks: MockMediaStreamTrack[] = [new MockMediaStreamTrack()]) {
    this.tracks = tracks
  }

  getTracks() {
    return this.tracks
  }

  getAudioTracks() {
    return this.tracks
  }
}

export function mockMediaDevices(overrides: Partial<MediaDevices> = {}) {
  const mediaDevices = {
    enumerateDevices: vi.fn().mockResolvedValue([]),
    getUserMedia: vi.fn().mockResolvedValue(new MockMediaStream()),
    ...overrides,
  } as unknown as MediaDevices

  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: mediaDevices,
  })

  return mediaDevices
}
