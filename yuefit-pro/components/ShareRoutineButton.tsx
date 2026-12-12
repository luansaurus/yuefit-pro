'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Share2, Download, Printer, Moon, X, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { exportElementToPng, downloadDataUrl, shareOrDownloadPng } from '@/lib/shareImage'
import RoutineShareCard, { type RoutineShareDetails } from '@/components/share/RoutineShareCard'
import { useToast } from '@/contexts/ToastContext'
import { Skeleton } from './ui/Skeleton'

export default function ShareRoutineButton({ routineId }: { routineId: string }) {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [printMode, setPrintMode] = useState(false)
  const [routine, setRoutine] = useState<RoutineShareDetails | null>(null)

  const cardRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()
  const toast = useToast()
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleOpen = async () => {
    setShowModal(true)
    if (routine) return

    setLoading(true)
    const { data, error } = await supabase
      .from('routines')
      .select(`
        name,
        workouts (
          id, name, target_days, created_at,
          workout_exercises (
            target_sets, target_reps, technique, sort_order, notes,
            exercises ( name )
          )
        )
      `)
      .eq('id', routineId)
      .single()

    if (!error && data) {
      const sortedWorkouts = (data.workouts || [])
        .sort(
          (a: any, b: any) =>
            new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
        )
        .map((w: any) => ({
          id: w.id,
          name: w.name,
          target_days: w.target_days || [],
          exercises: (w.workout_exercises || [])
            .sort((a: any, b: any) => a.sort_order - b.sort_order)
            .map((we: any) => ({
              name: we.exercises?.name || 'Exercício',
              target_sets: we.target_sets,
              target_reps: we.target_reps,
              technique: we.technique,
              notes: we.notes,
            })),
        }))

      setRoutine({ name: data.name, workouts: sortedWorkouts })
    }
    setLoading(false)
  }

  const generatePngDataUrl = () =>
    exportElementToPng(cardRef.current, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: printMode ? '#ffffff' : '#09090b',
    })

  const handleDownload = async () => {
    if (!routine) return
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return

      const safeName = routine.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
      await downloadDataUrl(dataUrl, `ficha-${safeName}${printMode ? '-impressao' : ''}.png`)
    } catch {
      toast.error('Não foi possível gerar a imagem.')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (!routine) return
    setExporting(true)
    try {
      const dataUrl = await generatePngDataUrl()
      if (!dataUrl) return

      await shareOrDownloadPng({
        dataUrl,
        filename: `ficha-${routine.name}.png`,
        title: `Ficha: ${routine.name}`,
        text: `Confira minha ficha de treino: ${routine.name}`,
      })
    } catch {
      // Usuário cancelou o compartilhamento nativo
    } finally {
      setExporting(false)
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => setShowModal(false)}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior do Modal */}
        <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrintMode(false)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                !printMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Card
            </button>
            <button
              type="button"
              onClick={() => setPrintMode(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                printMode
                  ? 'bg-accent text-[#09090b]'
                  : 'bg-background text-text-secondary border border-border/50 hover:text-text-primary'
              }`}
            >
              <Printer className="w-3.5 h-3.5" /> Impressão
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Área de Preview (Scrollável) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-background/50">
          {loading ? (
            <div className="w-full py-10 flex flex-col items-center gap-4">
              <Skeleton className="w-full max-w-xs h-72 rounded-3xl" />
              <p className="text-xs font-bold uppercase tracking-widest text-text-secondary animate-pulse">
                Montando ficha...
              </p>
            </div>
          ) : routine ? (
            <RoutineShareCard cardRef={cardRef} routine={routine} printMode={printMode} />
          ) : (
            <p className="text-center text-sm text-text-secondary py-10">
              Não foi possível carregar os dados da ficha.
            </p>
          )}
        </div>

        {/* Rodapé com Ações */}
        <div className="p-4 sm:p-5 border-t border-border/50 flex gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={handleDownload}
            disabled={loading || exporting || !routine}
            className="flex-1 py-3 px-4 bg-background border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar PNG
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            disabled={loading || exporting || !routine}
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
        className="p-2 text-text-secondary hover:text-accent transition-all active:scale-95 bg-background rounded-lg border border-border/50 shadow-sm"
        title="Compartilhar / Imprimir Ficha"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}