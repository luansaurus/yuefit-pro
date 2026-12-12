'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  Share2,
  Download,
  X,
  Loader2,
  Flame,
  Sparkles,
  Moon,
  Camera,
  Image as ImageIcon,
  SwitchCamera,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  compressImageToBlob,
  downloadDataUrl,
  exportElementToPng,
  shareOrDownloadPng,
  urlToDataUrl,
} from '@/lib/shareImage'
import { useCamera } from '@/hooks/useCamera'
import SessionShareCard, {
  type SessionSummary,
  type ShareMode,
} from '@/components/share/SessionShareCard'
import PhotoControls from '@/components/share/PhotoControls'
import { useToast } from '@/contexts/ToastContext'
import { Skeleton } from './ui/Skeleton'

export default function ShareSessionButton({
  sessionId,
  userId,
}: {
  sessionId: string
  userId?: string
}) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [photoSavedFeedback, setPhotoSavedFeedback] = useState(false)
  const [mode, setMode] = useState<ShareMode>('card')
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)
  const [siteUrl, setSiteUrl] = useState('yuefit.vercel.app')
  const [summary, setSummary] = useState<SessionSummary | null>(null)
  const toast = useToast()

  // Estados de enquadramento (mover + zoom)
  const [photoZoom, setPhotoZoom] = useState(1)
  const [photoPos, setPhotoPos] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0 })

  const cardRef = useRef<HTMLDivElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const {
    cameraActive,
    facingMode,
    cameraError,
    videoRef,
    openCamera,
    closeCamera,
    toggleFacingMode,
    captureDataUrl,
  } = useCamera(showModal && mode === 'photo', 'user')

  useEffect(() => {
    setMounted(true)
    if (
      typeof window !== 'undefined' &&
      window.location.host &&
      !window.location.host.includes('localhost')
    ) {
      setSiteUrl(window.location.host)
    }
  }, [])

  const resetPhotoTransform = () => {
    setPhotoZoom(1)
    setPhotoPos({ x: 0, y: 0 })
  }

  const handleCloseModal = () => {
    closeCamera()
    setShowModal(false)
  }

  const handleOpen = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowModal(true)
    if (summary) {
      if (photoDataUrl) setMode('photo')
      return
    }

    setLoading(true)

    let currentUserId = userId
    if (!currentUserId) {
      const { data: authData } = await supabase.auth.getUser()
      currentUserId = authData.user?.id
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .select(`
        id, user_id, custom_name, cardio_type, cardio_minutes, photo_path, started_at, completed_at,
        workouts ( name ),
        workout_logs ( is_partner, exercise_id )
      `)
      .eq('id', sessionId)
      .single()

    if (!error && data) {
      const workoutObj: any = Array.isArray(data.workouts) ? data.workouts[0] : data.workouts
      const startedMs = data.started_at ? new Date(data.started_at).getTime() : Date.now()
      const completedMs = data.completed_at ? new Date(data.completed_at).getTime() : startedMs
      const durationMin = Math.max(1, Math.floor((completedMs - startedMs) / 60000))

      const allLogs = data.workout_logs || []
      const hasPartnerLogs = allLogs.some((l: any) => l.is_partner)

      const myLogs = currentUserId
        ? allLogs.filter((log: any) =>
            data.user_id === currentUserId ? !log.is_partner : log.is_partner
          )
        : allLogs

      const uniqueExercises = new Set(myLogs.map((l: any) => l.exercise_id))

      if (data.photo_path) {
        const { data: signedData } = await supabase.storage
          .from('workout-photos')
          .createSignedUrl(data.photo_path, 3600)

        if (signedData?.signedUrl) {
          try {
            const base64 = await urlToDataUrl(signedData.signedUrl)
            setPhotoDataUrl(base64)
          } catch {
            setPhotoDataUrl(signedData.signedUrl)
          }
          setMode('photo')
        }
      }

      setSummary({
        workoutName: data.custom_name || workoutObj?.name || 'Treino Livre',
        dateLabel: new Date(startedMs).toLocaleDateString('pt-BR', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }),
        durationMin,
        totalSets: myLogs.length,
        totalExercises: uniqueExercises.size,
        isDuo: hasPartnerLogs,
        cardioType: data.cardio_type || null,
        cardioMinutes: data.cardio_minutes || null,
      })
    }
    setLoading(false)
  }

  // Salva a foto no bucket privado e grava apenas o caminho na tabela
  const uploadAndSavePhoto = async (rawDataUrl: string) => {
    setPhotoDataUrl(rawDataUrl)
    resetPhotoTransform()
    setUploadingPhoto(true)
    setPhotoSavedFeedback(false)

    try {
      const blob = await compressImageToBlob(rawDataUrl)
      const filePath = `${sessionId}/photo.jpg`

      const { error: uploadError } = await supabase.storage
        .from('workout-photos')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { error: dbError } = await supabase
        .from('workout_sessions')
        .update({ photo_path: filePath })
        .eq('id', sessionId)

      if (dbError) throw dbError

      setPhotoSavedFeedback(true)
      setTimeout(() => setPhotoSavedFeedback(false), 3000)
    } catch (err: any) {
      toast.error(`Erro ao salvar foto: ${err?.message || 'verifique as permissões do Supabase.'}`)
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleDeletePhoto = async () => {
    setUploadingPhoto(true)
    try {
      await supabase.storage.from('workout-photos').remove([`${sessionId}/photo.jpg`])
      await supabase
        .from('workout_sessions')
        .update({ photo_path: null })
        .eq('id', sessionId)

      setPhotoDataUrl(null)
      resetPhotoTransform()
    } catch {
      toast.error('Erro ao remover a foto.')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleCapturePhoto = () => {
    const captured = captureDataUrl(0.9)
    if (captured) {
      uploadAndSavePhoto(captured)
    }
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        closeCamera()
        setMode('photo')
        uploadAndSavePhoto(reader.result)
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const isSticker = mode === 'sticker'
  const isPhoto = mode === 'photo'
  const hasPhotoTransform = photoZoom !== 1 || photoPos.x !== 0 || photoPos.y !== 0

  // Handlers de arrastar a foto
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPhoto || !photoDataUrl) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX - photoPos.x,
      y: e.clientY - photoPos.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setPhotoPos({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    })
  }

  const handlePointerUp = () => {
    setIsDragging(false)
  }

  const generatePng = () =>
    exportElementToPng(cardRef.current, {
      cacheBust: false,
      pixelRatio: 2,
      backgroundColor: mode === 'sticker' ? undefined : '#09090b',
      doublePass: true,
    })

  const handleDownload = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const safeName = summary.workoutName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
      const suffix = mode === 'card' ? '' : `-${mode}`
      await downloadDataUrl(dataUrl, `yuefit-${safeName}${suffix}.png`)
    } catch {
      toast.error('Não foi possível gerar a imagem.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (!summary) return
    setExporting(true)
    try {
      const dataUrl = await generatePng()
      if (!dataUrl) return

      const shareUrl = `https://${siteUrl}`
      const cardioText =
        summary.cardioType && summary.cardioMinutes
          ? ` + ${summary.cardioMinutes}m de ${summary.cardioType}`
          : ''

      await shareOrDownloadPng({
        dataUrl,
        filename: 'yuefit-treino.png',
        title: `Treino Concluído: ${summary.workoutName}`,
        text: `Treino pago! ${summary.totalExercises} exercícios e ${summary.totalSets} séries em ${summary.durationMin} min${cardioText}. Registre seus treinos em ${shareUrl}`,
      })
    } catch {
      // Cancelado pelo usuário
    } finally {
      setExporting(false)
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleCloseModal}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-sm w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra Superior */}
        <div className="p-3.5 border-b border-border/50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                closeCamera()
                setMode('card')
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'card'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Card
            </button>
            <button
              type="button"
              onClick={() => {
                closeCamera()
                setMode('sticker')
              }}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'sticker'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Sticker
            </button>
            <button
              type="button"
              onClick={() => setMode('photo')}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                mode === 'photo'
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> Foto
            </button>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview */}
        <div
          className={`flex-1 overflow-y-auto p-5 flex flex-col items-center justify-center gap-3 ${
            isSticker
              ? 'bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:16px_16px] bg-zinc-950'
              : 'bg-background/60'
          }`}
        >
          {loading ? (
            <div className="w-full py-10 flex flex-col items-center gap-4">
              <Skeleton className="w-full max-w-xs h-80 rounded-3xl" />
              <p className="text-xs font-bold uppercase tracking-widest text-text-secondary animate-pulse">
                Gerando card...
              </p>
            </div>
          ) : summary ? (
            <>
              {/* CÂMERA AO VIVO */}
              {isPhoto && cameraActive ? (
                <div className="w-full space-y-3">
                  <div className="w-full aspect-[4/5] rounded-[1.75rem] relative overflow-hidden bg-black border-2 border-accent/60 shadow-2xl">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75 pointer-events-none" />

                    <button
                      type="button"
                      onClick={toggleFacingMode}
                      className="absolute top-3 right-3 p-2.5 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 hover:bg-black/70 active:scale-95 transition-all"
                      title="Virar câmera"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>

                    <div className="absolute top-4 left-4 pointer-events-none">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
                        <Flame className="w-3.5 h-3.5 fill-current" /> Treino Pago
                      </span>
                    </div>

                    <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6">
                      <button
                        type="button"
                        onClick={closeCamera}
                        className="px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md text-xs font-bold text-white border border-white/20"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleCapturePhoto}
                        className="w-14 h-14 rounded-full bg-white border-4 border-accent shadow-neon active:scale-90 transition-transform"
                        title="Tirar Foto"
                      />
                      <div className="w-16" />
                    </div>
                  </div>
                </div>
              ) : isPhoto && !photoDataUrl ? (
                /* ESCOLHA INICIAL DO MODO FOTO */
                <div className="w-full py-10 px-5 rounded-[1.75rem] border-2 border-dashed border-border/60 bg-surface/40 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center mx-auto">
                    <Camera className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-base text-text-primary">
                      Registro fotográfico privado
                    </p>
                    <p className="text-xs text-text-secondary mt-1">
                      Visível apenas para você{summary.isDuo ? ' e sua dupla' : ''}. Baixe com a moldura se quiser postar nos Stories.
                    </p>
                    {cameraError && (
                      <p className="text-xs font-bold text-red-400 mt-2">{cameraError}</p>
                    )}
                  </div>
                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={openCamera}
                      className="flex-1 py-3 px-3 bg-accent text-[#09090b] rounded-xl font-black text-xs flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition-all"
                    >
                      <Camera className="w-4 h-4" /> Abrir Câmera
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex-1 py-3 px-3 bg-background border border-border rounded-xl font-bold text-xs text-text-primary flex items-center justify-center gap-1.5 hover:bg-surface-hover active:scale-95 transition-all"
                    >
                      <ImageIcon className="w-4 h-4" /> Galeria
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <SessionShareCard
                    cardRef={cardRef}
                    summary={summary}
                    mode={mode}
                    photoDataUrl={photoDataUrl}
                    photoPos={photoPos}
                    photoZoom={photoZoom}
                    isDragging={isDragging}
                    siteUrl={siteUrl}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                  />

                  {isPhoto && photoDataUrl && (
                    <PhotoControls
                      uploadingPhoto={uploadingPhoto}
                      photoSavedFeedback={photoSavedFeedback}
                      photoZoom={photoZoom}
                      hasPhotoTransform={hasPhotoTransform}
                      onZoomChange={setPhotoZoom}
                      onResetTransform={resetPhotoTransform}
                      onOpenCamera={openCamera}
                      onOpenGallery={() => galleryInputRef.current?.click()}
                      onDeletePhoto={handleDeletePhoto}
                    />
                  )}
                </>
              )}
            </>
          ) : (
            <p className="text-sm text-text-secondary">Não foi possível carregar o resumo.</p>
          )}
        </div>

        {/* Ações */}
        <div className="p-4 border-t border-border/50 flex gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={handleDownload}
            disabled={
              loading ||
              exporting ||
              uploadingPhoto ||
              !summary ||
              (isPhoto && (!photoDataUrl || cameraActive))
            }
            className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={
              loading ||
              exporting ||
              uploadingPhoto ||
              !summary ||
              (isPhoto && (!photoDataUrl || cameraActive))
            }
            className="flex-1 py-3 px-4 bg-accent text-[#09090b] rounded-xl font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-neon disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
            Compartilhar
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex items-center justify-center p-1.5 sm:p-2 text-text-secondary/50 hover:text-accent hover:bg-accent/10 rounded-lg transition-all active:scale-95"
        title="Compartilhar / Registro do Dia"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {/* Input da galeria fora do modal para não disparar o fechamento */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onClick={(e) => e.stopPropagation()}
        onChange={handlePhotoChange}
        className="hidden"
      />

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}