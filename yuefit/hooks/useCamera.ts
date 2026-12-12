'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

export function useCamera(
  enabled: boolean = true,
  initialFacingMode: 'environment' | 'user' = 'environment'
) {
  const [cameraActive, setCameraActive] = useState(false)
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(initialFacingMode)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!cameraActive || !enabled) return

    let activeStream: MediaStream | null = null
    let cancelled = false

    async function initCamera() {
      setCameraError(null)
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Seu navegador não suporta acesso direto à câmera.')
        setCameraActive(false)
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        })

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        activeStream = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch {
        if (!cancelled) {
          setCameraError('Permissão de câmera negada ou câmera indisponível.')
          setCameraActive(false)
        }
      }
    }

    initCamera()

    return () => {
      cancelled = true
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop())
      }
    }
  }, [cameraActive, facingMode, enabled])

  const openCamera = useCallback(() => {
    setCameraError(null)
    setCameraActive(true)
  }, [])

  const closeCamera = useCallback(() => {
    setCameraActive(false)
    setCameraError(null)
  }, [])

  const toggleFacingMode = useCallback(() => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
  }, [])

  const capturePhoto = useCallback(
    (filename: string = 'foto-ficha.jpg', quality: number = 0.9): Promise<File | null> => {
      return new Promise((resolve) => {
        const video = videoRef.current
        if (!video || !video.videoWidth) {
          resolve(null)
          return
        }

        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(null)
              return
            }
            const capturedFile = new File([blob], filename, { type: 'image/jpeg' })
            setCameraActive(false)
            resolve(capturedFile)
          },
          'image/jpeg',
          quality
        )
      })
    },
    []
  )

  const captureDataUrl = useCallback(
    (quality: number = 0.9): string | null => {
      const video = videoRef.current
      if (!video || !video.videoWidth) return null

      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const ctx = canvas.getContext('2d')
      if (!ctx) return null

      if (facingMode === 'user') {
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      setCameraActive(false)
      return canvas.toDataURL('image/jpeg', quality)
    },
    [facingMode]
  )

  return {
    cameraActive,
    facingMode,
    cameraError,
    videoRef,
    openCamera,
    closeCamera,
    toggleFacingMode,
    capturePhoto,
    captureDataUrl,
  }
}