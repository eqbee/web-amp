import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAudioPermissions } from '../useAudioPermissions'

describe('useAudioPermissions', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: undefined,
    })
  })

  it('starts in the checking state', () => {
    const { result } = renderHook(() => useAudioPermissions())

    expect(result.current.microphonePermissionStatus).toBe('checking')
  })

  it('returns unsupported when permissions cannot be queried', async () => {
    const { result } = renderHook(() => useAudioPermissions())

    let status
    await act(async () => {
      status = await result.current.queryMicrophonePermission()
    })

    expect(status).toBe('unsupported')
    expect(result.current.microphonePermissionStatus).toBe('unsupported')
  })

  it('marks permission as granted after a successful capture when querying is unsupported', async () => {
    const { result } = renderHook(() => useAudioPermissions())

    await act(async () => {
      await result.current.queryMicrophonePermission()
    })
    expect(result.current.microphonePermissionStatus).toBe('unsupported')

    act(() => {
      result.current.markMicrophonePermissionGranted()
    })

    expect(result.current.microphonePermissionStatus).toBe('granted')
  })

  it('returns granted and listens for permission changes', async () => {
    const listeners = new Map<string, EventListener>()
    const permission = {
      state: 'granted',
      addEventListener: vi.fn((type: string, listener: EventListener) => listeners.set(type, listener)),
      removeEventListener: vi.fn((type: string) => listeners.delete(type)),
    } as unknown as PermissionStatus
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn().mockResolvedValue(permission),
      },
    })
    const { result, unmount } = renderHook(() => useAudioPermissions())

    await act(async () => {
      await result.current.queryMicrophonePermission()
    })

    expect(result.current.microphonePermissionStatus).toBe('granted')
    expect(permission.addEventListener).toHaveBeenCalledWith('change', expect.any(Function))

    Object.defineProperty(permission, 'state', {
      configurable: true,
      value: 'denied',
    })
    act(() => {
      listeners.get('change')?.(new Event('change'))
    })
    expect(result.current.microphonePermissionStatus).toBe('denied')

    unmount()
    expect(permission.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })

  it('distinguishes unsupported descriptors and unexpected failures', async () => {
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn().mockRejectedValue(new TypeError('unsupported descriptor')),
      },
    })
    const typeErrorResult = renderHook(() => useAudioPermissions())

    await act(async () => {
      await typeErrorResult.result.current.queryMicrophonePermission()
    })
    expect(typeErrorResult.result.current.microphonePermissionStatus).toBe('unsupported')

    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn().mockRejectedValue(new Error('permission unavailable')),
      },
    })
    const failureResult = renderHook(() => useAudioPermissions())

    await act(async () => {
      await failureResult.result.current.queryMicrophonePermission()
    })
    expect(failureResult.result.current.microphonePermissionStatus).toBe('unknown')
    expect(failureResult.result.current.microphonePermissionError).toBe('permission unavailable')
  })
})
