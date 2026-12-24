import { useCallback, useEffect, useRef, useState } from "react"

const MICROPHONE_PERMISSION: PermissionDescriptor = { name: 'microphone' }

export type MicrophonePermissionStatus = PermissionState | 'unknown' | 'unsupported' | 'checking'

export function useAudioPermissions() {
  const isMountedRef = useRef(true)
  const [microphonePermissionStatus, setMicrophonePermissionStatus] = useState<MicrophonePermissionStatus | null>('checking')
  const [error, setError] = useState<string | null>(null)
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus | null>(null)

  // Keep track of component mount/unmount status
  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  // Listen for permission status changes
  useEffect(() => {
    if (!permissionStatus) {
      return
    }

    const handlePermissionChange = () => {
      if (isMountedRef.current) {
        setMicrophonePermissionStatus(permissionStatus.state)
      }
    }

    permissionStatus.addEventListener('change', handlePermissionChange)

    return () => {
      permissionStatus.removeEventListener('change', handlePermissionChange)
    }
  }, [permissionStatus])

  const queryMicrophonePermission = useCallback(async (): Promise<MicrophonePermissionStatus | null> => {
    if (typeof navigator === 'undefined' || typeof navigator.permissions?.query !== 'function') {
      if (isMountedRef.current) {
        setMicrophonePermissionStatus('unsupported')
        setError(null)
        setPermissionStatus(null)
      }
      return 'unsupported'
    }

    try {
      const permission: PermissionStatus = await navigator.permissions.query(MICROPHONE_PERMISSION)
      if (isMountedRef.current) {
        setMicrophonePermissionStatus(permission.state)
        setPermissionStatus(permission)
        setError(null)
      }
      return permission.state
    } catch (error) {
      if (!isMountedRef.current) {
        return 'unknown'
      }

      if (error instanceof TypeError) {
        setMicrophonePermissionStatus('unsupported')
        setPermissionStatus(null)
        setError(null)
        return 'unsupported'
      }

      // Catch all for other error types
      setMicrophonePermissionStatus('unknown')
      setPermissionStatus(null)
      setError(error instanceof Error ? error.message : 'Error fetching microphone access')
    }
    return 'unknown'
  }, [])

  const markMicrophonePermissionGranted = useCallback(() => {
    if (!isMountedRef.current) {
      return
    }

    setMicrophonePermissionStatus('granted')
    setError(null)
  }, [])

  return {
    microphonePermissionStatus,
    queryMicrophonePermission,
    markMicrophonePermissionGranted,
    microphonePermissionError: error,
  }
}