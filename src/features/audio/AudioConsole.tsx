import { InputPanel } from "./components/InputPanel";
import { useEffect, useRef, useState } from "react";
import { AudioEngine } from "@/features/audio/engine/AudioEngine";
import { OutputPanel } from "./components/OutputPanel";
import { AmplifierPanel } from "./components/AmplifierPanel";
import { AudioConsoleContext } from "./AudioConsoleContext";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { DEFAULT_INPUT_MODE, type AudioInputMode } from "./engine/AudioSource";
import { toast } from "@/components/ui/toast";
import { useAudioPermissions } from "./hooks/useAudioPermissions";
import { useAudioDevices } from "./hooks/useAudioDevices";

export function AudioConsole() {
  const audioEngineRef = useRef<AudioEngine | null>(null)
  const audioEngineInitializationRef = useRef<Promise<AudioEngine | null>>(null)
  const isMountedRef = useRef(true)
  const [isPending, setIsPending] = useState(false)
  const [canChangeOutputDevices, setCanChangeOutputDevices] = useState(false)
  const [isDemoModeEnabled, setIsDemoModeEnabled] = useState(false)
  const [selectedInputMode, changeSelectedInputMode] = useState<AudioInputMode>(DEFAULT_INPUT_MODE)
  const {
    microphonePermissionStatus,
    queryMicrophonePermission,
    markMicrophonePermissionGranted,
    microphonePermissionError,
  } = useAudioPermissions()
  const { inputDevices, outputDevices, refreshDevices, isLoadingAudioDevices } = useAudioDevices()

  // Dispose AudioEngine on unmount
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false

      const engine = audioEngineRef.current
      if (engine) {
        void engine.dispose()
      }
      audioEngineRef.current = null
    }
  }, [])

  // Fetch permission status on mount
  useEffect(() => {
    let isActive = true

    async function checkPermission() {
      const permissionStatus = await queryMicrophonePermission()
      if (isActive && permissionStatus === 'granted') {
        await refreshDevices()
      }
    }

    void checkPermission()
    return () => {
      isActive = false
    }
  }, [queryMicrophonePermission, refreshDevices])

  async function getAudioEngine(): Promise<AudioEngine | null> {
    // return engine if it already exists
    if (audioEngineRef?.current) return audioEngineRef.current
    // return initialization promise if it's still loading
    if (audioEngineInitializationRef?.current) return audioEngineInitializationRef.current

    const initializeAudioEngine = AudioEngine.create()
      .then(engine => {
        if (!isMountedRef.current) {
          void engine.dispose()
          return null
        }

        audioEngineRef.current = engine
        setCanChangeOutputDevices(engine.canChangeOutputDevices)
        return engine
      })
      .finally(() => {
        audioEngineInitializationRef.current = null

        if (isMountedRef.current) {
          setIsPending(false)
        }
      })

    audioEngineInitializationRef.current = initializeAudioEngine
    setIsPending(true)
    return initializeAudioEngine
  }

  async function onInputSourceValueChange(value: AudioInputMode) {
    changeSelectedInputMode(value)
    let engine: AudioEngine | null = null

    try {
      engine = await getAudioEngine()
    } catch (err) {
      toast.add({
        type: "error",
        description: `Error changing to ${value} mode.`,
        priority: "high",
      })
      console.error(`Error changing to ${value} mode:`, err instanceof Error ? err.message : 'no additional info.')
    }

    // Only need to end any existing playback if the engine already exists
    if (engine) {
      // Kill any existing live audio
      if (value === 'demo') {
        engine.endStream()
      }
      // Kill any existing demo playback
      if (value === 'live') {
        engine.stopDemoPlayback()
      }
    }
  }

  function toggleDemoMode(isEnabled: boolean) {
    setIsDemoModeEnabled(isEnabled)
    onInputSourceValueChange(isEnabled ? 'demo' : 'live')
  }

  return (
    <div className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Web Amp</CardTitle>
          <CardDescription>{isDemoModeEnabled ?
            'Demo mode: click "play" for a looped guitar track to test the amps and controls.' :
            'Click "capture" and begin playing!'}
          </CardDescription>
          <CardAction>
            <div className="flex flex-row space-x-2">
              <Switch id="demo-switch" checked={isDemoModeEnabled} onCheckedChange={(checked) => toggleDemoMode(checked)} disabled={isPending}></Switch>
              <Label htmlFor="demo-switch">Demo mode</Label>
            </div>
          </CardAction>
        </CardHeader>
        <CardContent>
          <AudioConsoleContext value={{
            isPending,
            getAudioEngine,
            microphonePermissionStatus,
            microphonePermissionError,
            markMicrophonePermissionGranted,
            inputDevices,
            outputDevices,
            isLoadingAudioDevices,
            refreshDevices,
            queryMicrophonePermission
          }}>
            <div className="flex flex-col gap-4">
              <InputPanel inputMode={selectedInputMode}></InputPanel>
              <Separator />
              <AmplifierPanel></AmplifierPanel>
              <Separator />
              <OutputPanel canChangeOutputDevices={canChangeOutputDevices}></OutputPanel>
            </div>
          </AudioConsoleContext>
        </CardContent>
      </Card>
    </div>
  )
}