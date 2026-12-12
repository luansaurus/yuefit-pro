'use client'

import { useEffect, useRef } from 'react'

export function useWakeLock(enabled: boolean) {
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) return

    let cancelled = false

    const requestLock = async () => {
      if (!enabled || cancelled || document.visibilityState !== 'visible') return
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen')
      } catch {
        // Pode falhar silenciosamente em modo economia de energia ou se o SO bloquear
      }
    }

    const releaseLock = async () => {
      if (!wakeLockRef.current) return
      try {
        await wakeLockRef.current.release()
      } catch {
        // Ignora erro caso já tenha sido liberado pelo navegador
      } finally {
        wakeLockRef.current = null
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabled) {
        requestLock()
      }
    }

    if (enabled) {
      requestLock()
      document.addEventListener('visibilitychange', handleVisibilityChange)
    } else {
      releaseLock()
    }

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      releaseLock()
    }
  }, [enabled])
}