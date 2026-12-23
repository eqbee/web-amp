import { AudioSource, type AudioInputMode } from "./AudioSource"
import { AudioSignalChain } from "./AudioSignalChain"
import type { EqBand } from "./AudioEqualization"
import { AudioAmplifier, type AudioAmplifierRig } from "./AudioAmplifier"

type AudioContextWithOutputSelect = AudioContext & {
  // Limited browser support for setting an output device
  // https://webaudio.github.io/web-audio-api/#dom-audiocontext-setsinkid
  setSinkId: (deviceId: string) => Promise<void>
}

export interface AudioEngineInitOptions {
  namModelId?: number
  outputDeviceId?: string | null
  inputVolume?: number
  outputVolume?: number
}

export interface AudioLatencyDiagnostics {
  sampleRate: number
  captureLatencySeconds: number | null
  baseLatencySeconds: number | null
  outputLatencySeconds: number | null
}

export class AudioEngine {
  private audioContext: AudioContext | AudioContextWithOutputSelect | null = null
  private audioSource: AudioSource = new AudioSource()
  private audioSignalChain: AudioSignalChain = new AudioSignalChain()
  private audioAmpRig: AudioAmplifierRig | null = null
  private _canChangeOutputDevice: boolean = false
  private isDisposed = false
  
  get canChangeOutputDevices(): boolean {
    return this._canChangeOutputDevice
  }

  getLatencyDiagnostics(): AudioLatencyDiagnostics | null {
    if (!this.audioContext) {
      return null
    }

    const { baseLatency, outputLatency, sampleRate } = this.audioContext
    return {
      sampleRate,
      captureLatencySeconds: this.audioSource.getInputLatencySeconds(),
      baseLatencySeconds: Number.isFinite(baseLatency) ? baseLatency : null,
      outputLatencySeconds: Number.isFinite(outputLatency) ? outputLatency : null,
    }
  }

  private doesBrowserSupportOutputSelection(context: AudioContext): boolean {
    return 'setSinkId' in context && typeof context.setSinkId === 'function'
  }

  private async initializeAudioContext() {
    const context = new AudioContext({ latencyHint: 'interactive' })
    this._canChangeOutputDevice = this.doesBrowserSupportOutputSelection(context)
    this.audioContext = this._canChangeOutputDevice ? context as AudioContextWithOutputSelect : context
  }
  private async initializeAmplifierRig(modelId?: number) {
    if (this.audioContext && !this.audioAmpRig) {
      this.audioAmpRig = await AudioAmplifier.createAudioAmplifier(this.audioContext, modelId)
    }
  }

  static async create(): Promise<AudioEngine> {
    const engine = new AudioEngine()
    await engine.initializeAudioContext()
    await engine.initializeAmplifierRig()
    engine.audioSignalChain?.initializeSignalChain(engine.audioContext, engine.audioAmpRig)
    return engine
  }

  async dispose() {
    if (this.isDisposed) {
      return
    }

    this.isDisposed = true

    this.audioSignalChain?.stopSource()
    this.audioSource?.disposeStream()

    if (this.audioAmpRig) {
      await AudioAmplifier.disposeAmplifier(this.audioAmpRig)
      this.audioAmpRig = null
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      await this.audioContext.close()
      this.audioContext = null
    }
  }

  async setOutputDeviceId(deviceId: string | null) {
    if (!this.audioContext || !this._canChangeOutputDevice) {
      return
    }
    await (this.audioContext as AudioContextWithOutputSelect).setSinkId(deviceId ?? '')
  }

  async setAmpModel(modelId: number) {
    if (!this.audioContext || !this.audioAmpRig) {
      return
    }
    await AudioAmplifier.loadAmpModel(this.audioContext, this.audioAmpRig, modelId)
  }

  private async playSource(inputMode: AudioInputMode) {
    if (this.audioContext && this.audioSource) {
      await this.audioSource.loadSource(this.audioContext, inputMode)
      this.audioSignalChain.playSource(this.audioSource.sourceNode)
    }
  }

  async playDemo(sourceUrl: string) {
    if (this.audioContext && this.audioSource) {
      await this.audioSource.loadAudioBuffer(this.audioContext, sourceUrl)
      await this.playSource('demo')
    }
  }

  async stopDemoPlayback() {
    this.audioSignalChain?.stopSource()
  }

  async startStream(inputDeviceId: string | null) {
    if (this.audioContext && this.audioSource) {
      await this.audioSource.loadMediaStream(inputDeviceId)
      await this.playSource('live')
    }
  }

  async endStream() {
    this.audioSignalChain?.stopSource()
    this.audioSource?.disposeStream()
  }

  setInputVolume(linearGain: number) {
    if (this.audioContext && linearGain >= 0) {
      this.audioSignalChain?.setInputVolume(this.audioContext, linearGain)
    }
  }

  setOutputVolume(linearGain: number) {
    if (this.audioContext && linearGain >= 0) {
      this.audioSignalChain?.setOutputVolume(this.audioContext, linearGain)
    }
  }

  setEqGain(band: EqBand, gainDb: number) {
    if (this.audioContext && band) {
      this.audioSignalChain?.setEqBandGain(this.audioContext, band, gainDb)
    }
  }
}