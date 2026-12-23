import { useState } from "react"
import { SelectContent, Select, SelectTrigger, SelectValue, SelectGroup, SelectItem } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { DEFAULT_AUDIO_DEVICE_ID } from "../hooks/useAudioDevices"
import { useAudioConsole } from "../AudioConsoleContext"
import { toast } from "@/components/ui/toast"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { RadioIcon, RadioOffIcon, TriangleExclamationPointIcon } from "lucide-react"
import { Label } from "@/components/ui/label"
import type { AudioLatencyDiagnostics } from "../engine/AudioEngine"

export function LiveAudioControls() {
  const { isPending, getAudioEngine, inputDevices, microphonePermissionStatus, microphonePermissionError, isLoadingAudioDevices, refreshDevices, queryMicrophonePermission } = useAudioConsole()
  const [selectedInput, setSelectedInput] = useState<string | null>(DEFAULT_AUDIO_DEVICE_ID)
  const [isRecordingLive, setIsRecordingLive] = useState(false)
  const [latencyDiagnostics, setLatencyDiagnostics] = useState<AudioLatencyDiagnostics | null>(null)
  const inputDeviceItems = inputDevices?.map(device => ({ label: device.label, value: device.deviceId })) ?? []

  async function startAudioStream(deviceId?: string | null) {
    setIsRecordingLive(true)
    try {
      const engine = await getAudioEngine()
      await engine?.startStream(deviceId ?? selectedInput)
      setLatencyDiagnostics(engine?.getLatencyDiagnostics() ?? null)
      await refreshDevices()
    } catch (err) {
      toast.add({
        type: "error",
        description: "Error starting audio stream",
        priority: "high",
      })
      console.error('Error starting live audio stream:', err instanceof Error ? err.message : 'no additional info')
      setIsRecordingLive(false)
    }
  }
  async function stopAudioStream() {
    setIsRecordingLive(false)
    setLatencyDiagnostics(null)
    try {
      const engine = await getAudioEngine()
      await engine?.endStream()
    } catch (err) {
      toast.add({
        type: "error",
        description: "Error ending audio stream",
        priority: "high",
      })
      console.error('Error ending live audio stream:', err instanceof Error ? err.message : 'no additional info')
      setIsRecordingLive(true)
    }
  }

  async function setInput(deviceId: string | null) {
    setSelectedInput(deviceId)

    // if we're already live, kill the stream and start a new one
    if (isRecordingLive) {
      await stopAudioStream()
    }

    // start a new stream with the new input source
    await startAudioStream(deviceId)
  }

  async function requestMicrophoneAccess() {
    if (!isRecordingLive) {
      // request mic access by attempting to start a live stream
      startAudioStream()
    }

    queryMicrophonePermission()
    refreshDevices()
  }

  return (
    <>
      {microphonePermissionStatus && !['granted', 'checking'].includes(microphonePermissionStatus) && (
        <div>
          <Item variant="outline">
            <ItemMedia variant="icon">
              <TriangleExclamationPointIcon />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Mic access needed</ItemTitle>
              <ItemDescription>
                Microphone access is required for live audio.
                {microphonePermissionStatus === 'denied' && (
                  <div>Please enable access through your browser.</div>
                )}
                {microphonePermissionStatus === 'unsupported' && (
                  <div>This browser does not support checking microphone access. You can still try to request access.</div>
                )}
                {microphonePermissionError && (
                  <div>Error fetching microphone permission.</div>
                )}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              {(['prompt', 'unknown', 'unsupported'].includes(microphonePermissionStatus)) && (
                <Button variant="outline" size="sm" onClick={requestMicrophoneAccess}>Request access</Button>
              )}
            </ItemActions>
          </Item>
        </div>
      )}

      {microphonePermissionStatus && microphonePermissionStatus === 'granted' && (
        <div className="flex flex-col gap-3">
          <Button variant="outline" onClick={isRecordingLive ? stopAudioStream : () => startAudioStream(selectedInput)}>
            {isRecordingLive ? (<RadioOffIcon data-icon="inline-start" />) : (<RadioIcon data-icon="inline-start" />)}
            {isRecordingLive ? 'Stop' : 'Start'} Audio Capture
          </Button>
          {isRecordingLive && latencyDiagnostics && (
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {`${(latencyDiagnostics.sampleRate / 1000).toFixed(1)} kHz | Capture ${formatLatency(latencyDiagnostics.captureLatencySeconds)} | Graph ${formatLatency(latencyDiagnostics.baseLatencySeconds)} | Output ${formatLatency(latencyDiagnostics.outputLatencySeconds)}. Browser estimates only; interface and end-to-end latency may be higher.`}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="input-select">Input device</Label>
            <Select id="input-select" items={inputDeviceItems} value={selectedInput} onValueChange={(value: string | null) => setInput(value)} disabled={isLoadingAudioDevices || isPending || inputDeviceItems?.length === 0}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Input device" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {inputDeviceItems?.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </>
  )
}

function formatLatency(seconds: number | null): string {
  return seconds === null ? 'n/a' : `~${(seconds * 1000).toFixed(1)} ms`
}