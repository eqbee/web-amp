import { vi } from 'vitest'

export class MockAudioParam {
  value = 0
  cancelScheduledValues = vi.fn()
  setTargetAtTime = vi.fn()
  setValueAtTime = vi.fn()
}

export class MockAudioNode {
  gain = new MockAudioParam()
  frequency = new MockAudioParam()
  Q = new MockAudioParam()
  threshold = new MockAudioParam()
  knee = new MockAudioParam()
  ratio = new MockAudioParam()
  attack = new MockAudioParam()
  release = new MockAudioParam()
  normalize = false
  buffer: MockAudioBuffer | null = null
  type = ''
  connect = vi.fn((destination: MockAudioNode) => destination)
  disconnect = vi.fn()
}

export class MockAudioBuffer {
  constructor(public numberOfChannels = 1, public length = 1, public sampleRate = 48000) {}

  getChannelData() {
    return new Float32Array(this.length)
  }
}

export class MockAudioBufferSourceNode extends MockAudioNode {
  loop = false
  start = vi.fn()
  stop = vi.fn()
}

export class MockMediaStreamAudioSourceNode extends MockAudioNode {}

export class MockAudioContext {
  state = 'running'
  currentTime = 1
  sampleRate = 48000
  baseLatency = 0.008
  outputLatency = 0.012
  destination = new MockAudioNode()
  setSinkId = vi.fn().mockResolvedValue(undefined)
  close = vi.fn().mockResolvedValue(undefined)
  createGain = vi.fn(() => new MockAudioNode())
  createBiquadFilter = vi.fn(() => new MockAudioNode())
  createDynamicsCompressor = vi.fn(() => new MockAudioNode())
  createConvolver = vi.fn(() => new MockAudioNode())
  createBuffer = vi.fn((channels: number, length: number, sampleRate: number) =>
    new MockAudioBuffer(channels, length, sampleRate)
  )
  createBufferSource = vi.fn(() => new MockAudioBufferSourceNode())
  createMediaStreamSource = vi.fn(() => new MockMediaStreamAudioSourceNode())
  decodeAudioData = vi.fn().mockResolvedValue(new MockAudioBuffer())
}

export function installWebAudioMocks(context = new MockAudioContext()) {
  const AudioContextMock = class {
    constructor() {
      return context
    }
  }

  vi.stubGlobal('AudioContext', AudioContextMock)
  vi.stubGlobal('AudioBufferSourceNode', MockAudioBufferSourceNode)
  vi.stubGlobal('MediaStreamAudioSourceNode', MockMediaStreamAudioSourceNode)
  vi.stubGlobal('AudioBuffer', MockAudioBuffer)
  vi.stubGlobal('GainNode', MockAudioNode)
  vi.stubGlobal('BiquadFilterNode', MockAudioNode)
  vi.stubGlobal('ConvolverNode', MockAudioNode)
  vi.stubGlobal('DynamicsCompressorNode', MockAudioNode)
  return context
}
