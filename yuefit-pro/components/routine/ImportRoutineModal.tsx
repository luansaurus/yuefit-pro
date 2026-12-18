'use client'

import { useState, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  Camera,
  FileText,
  Loader2,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
} from 'lucide-react'
import { useCamera } from '@/hooks/useCamera'
import type { WorkoutInput } from '@/types'

type ParsedExercise = {
  name: string
  sets: string
  reps: string
  technique?: string
  notes?: string
}

type ParsedWorkout = {
  name: string
  targetDays?: number[]
  exercises?: ParsedExercise[]
}

type ParseRoutineResponse = {
  routineName?: string
  workouts?: ParsedWorkout[]
  error?: string
}

type ImportRoutineModalProps = {
  isOpen: boolean
  gymId: string
  onClose: () => void
  onImported: (routineName: string, workouts: WorkoutInput[]) => void
}

const emptySubscribe = () => () => {}

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}

export default function ImportRoutineModal({
  isOpen,
  gymId,
  onClose,
  onImported,
}: ImportRoutineModalProps) {
  const mounted = useIsMounted()
  const [importText, setImportText] = useState('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [parsing, setParsing] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const {
    cameraActive,
    cameraError,
    videoRef,
    openCamera,
    closeCamera,
    toggleFacingMode,
    capturePhoto,
  } = useCamera(isOpen)

  const handleCaptureSheetPhoto = async () => {
    const file = await capturePhoto('foto-ficha.jpg', 0.9)
    if (file) {
      setImportFile(file)
    }
  }

  const handleCancelImport = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    closeCamera()
    setParsing(false)
    setImportError(null)
    onClose()
  }

  const handleParseRoutine = async () => {
    if (!importText.trim() && !importFile) {
      setImportError('Cole o texto da ficha ou selecione uma imagem/PDF.')
      return
    }

    const controller = new AbortController()
    abortControllerRef.current = controller

    setParsing(true)
    setImportError(null)

    try {
      const formData = new FormData()
      formData.append('gymId', gymId)
      if (importText.trim()) formData.append('text', importText.trim())
      if (importFile) formData.append('file', importFile)

      const res = await fetch('/api/routines/parse', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })

      const data = (await res.json()) as ParseRoutineResponse
      if (!res.ok) throw new Error(data.error || 'Erro ao interpretar ficha.')

      if (!data.workouts || data.workouts.length === 0) {
        throw new Error('Nenhum treino foi encontrado no conteúdo enviado.')
      }

      const mappedWorkouts: WorkoutInput[] = data.workouts.map((w) => ({
        id: 'temp-' + crypto.randomUUID(),
        name: w.name,
        targetDays: w.targetDays || [],
        isDuo: false,
        exercises:
          w.exercises && w.exercises.length > 0
            ? w.exercises.map((ex) => ({
                id: crypto.randomUUID(),
                name: ex.name,
                sets: ex.sets,
                reps: ex.reps,
                technique: ex.technique || 'Padrão',
                notes: ex.notes || '',
              }))
            : [
                {
                  id: crypto.randomUUID(),
                  name: '',
                  sets: '4',
                  reps: '10-12',
                  technique: 'Padrão',
                  notes: '',
                },
              ],
      }))

      onImported(data.routineName || 'Ficha Importada', mappedWorkouts)
      setImportText('')
      setImportFile(null)
      closeCamera()
      onClose()
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      if (err instanceof Error && err.name === 'AbortError') return
      setImportError(
        err instanceof Error ? err.message : 'Erro ao ler a ficha.'
      )
    } finally {
      abortControllerRef.current = null
      setParsing(false)
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleCancelImport}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-base text-text-primary leading-tight">
                Importar Ficha com IA
              </h2>
              <p className="text-xs text-text-secondary">
                Foto, PDF ou texto colado do WhatsApp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelImport}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {cameraActive ? (
            <div className="w-full aspect-[3/4] rounded-2xl relative overflow-hidden bg-black border-2 border-accent/60 shadow-xl">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                onClick={toggleFacingMode}
                className="absolute top-3 right-3 p-2.5 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 hover:bg-black/70 active:scale-95 transition-all"
                title="Virar câmera"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6">
                <button
                  type="button"
                  onClick={closeCamera}
                  className="px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md text-xs font-bold text-white border border-white/20"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={handleCaptureSheetPhoto}
                  className="w-14 h-14 rounded-full bg-white border-4 border-accent shadow-neon active:scale-90 transition-transform"
                  title="Fotografar ficha"
                />
                <div className="w-14" />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-2">
                  Foto ou PDF da Ficha
                </label>
                {importFile ? (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-accent/10 border border-accent/30">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-accent shrink-0" />
                      <span className="text-xs font-bold text-text-primary truncate">
                        {importFile.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={parsing}
                      onClick={() => setImportFile(null)}
                      className="p-1 text-text-secondary hover:text-red-500 transition-colors shrink-0 disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={parsing}
                      onClick={openCamera}
                      className="py-5 px-3 rounded-2xl border-2 border-dashed border-accent/40 bg-accent/5 hover:border-accent hover:bg-accent/10 transition-all flex flex-col items-center gap-1.5 text-accent disabled:opacity-50"
                    >
                      <Camera className="w-5 h-5" />
                      <span className="text-xs font-bold">Tirar Foto</span>
                      <span className="text-[10px] opacity-70">Abrir câmera</span>
                    </button>

                    <button
                      type="button"
                      disabled={parsing}
                      onClick={() => fileInputRef.current?.click()}
                      className="py-5 px-3 rounded-2xl border-2 border-dashed border-border/60 bg-background/40 hover:border-accent/50 hover:bg-accent/5 transition-all flex flex-col items-center gap-1.5 text-text-secondary hover:text-accent disabled:opacity-50"
                    >
                      <Upload className="w-5 h-5" />
                      <span className="text-xs font-bold">Arquivo / PDF</span>
                      <span className="text-[10px] opacity-70">PNG, JPG ou PDF</span>
                    </button>
                  </div>
                )}

                {cameraError && (
                  <p className="text-xs font-bold text-red-400 mt-2">{cameraError}</p>
                )}
              </div>

              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-text-secondary/50">
                <div className="flex-1 h-px bg-border/50" />
                <span>ou cole o texto</span>
                <div className="flex-1 h-px bg-border/50" />
              </div>

              <div>
                <textarea
                  rows={5}
                  disabled={parsing}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={
                    'Ex:\nTreino A - Peito e Tríceps (Seg/Qui)\nSupino Reto 4x10\nCrucifixo Inclinado 3x12 (Drop Set)\nTríceps Corda 4x12'
                  }
                  className="w-full p-3.5 bg-background border border-border rounded-xl text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none resize-none disabled:opacity-50"
                />
              </div>

              {importError && (
                <p className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                  {importError}
                </p>
              )}
            </>
          )}
        </div>

        {!cameraActive && (
          <div className="p-4 border-t border-border/50 bg-surface flex gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCancelImport}
              className="flex-1 py-3 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover transition-all"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={parsing || (!importText.trim() && !importFile)}
              onClick={handleParseRoutine}
              className="flex-1 py-3 bg-accent text-[#09090b] rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-neon disabled:opacity-50"
            >
              {parsing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Lendo ficha...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Preencher Ficha
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          const selected = e.target.files?.[0]
          if (selected) setImportFile(selected)
          e.target.value = ''
        }}
        className="hidden"
      />
      {isOpen && mounted && createPortal(modalContent, document.body)}
    </>
  )
}