import { createContext, use } from "react";
import type { AudioEngine } from "./engine/AudioEngine";
import type { MicrophonePermissionStatus } from "./hooks/useAudioPermissions";
import type { AudioDeviceLists } from "./hooks/useAudioDevices";

export interface AudioConsoleContextValue {
  isPending: boolean
  getAudioEngine: () => Promise<AudioEngine | null>
  microphonePermissionStatus: MicrophonePermissionStatus | null
  microphonePermissionError: string | null
  markMicrophonePermissionGranted: () => void
  inputDevices: MediaDeviceInfo[] | null
  outputDevices: MediaDeviceInfo[] | null
  isLoadingAudioDevices: boolean
  refreshDevices: () => Promise<AudioDeviceLists>
  queryMicrophonePermission: () => Promise<MicrophonePermissionStatus | null>
}

export const AudioConsoleContext = createContext<AudioConsoleContextValue | null>(null)

export function useAudioConsole(): AudioConsoleContextValue {
  const context = use(AudioConsoleContext)
  if (!context) {
    throw new Error('useAudioConsole must be used within an AudioConsole')
  }
  return context
}