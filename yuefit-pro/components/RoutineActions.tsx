'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertTriangle, Edit2, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import ShareRoutineButton from '@/components/ShareRoutineButton'
import { useToast } from '@/contexts/ToastContext'
import { useOptionalGym } from '@/contexts/GymContext'
import { createClient } from '@/lib/supabase/client'

export default function RoutineActions({
  routineId,
  isPrescribed = false,
}: {
  routineId: string
  isPrescribed?: boolean
}) {
  const router = useRouter()
  const toast = useToast()
  const gymCtx = useOptionalGym()
  const supabase = createClient()

  const [isDeleting, setIsDeleting] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!showModal) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) setShowModal(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showModal, isDeleting])

  const editHref = gymCtx
    ? gymCtx.gymPath(`/student/routines/${routineId}/edit`)
    : `/routines/${routineId}/edit`

  const confirmDelete = async () => {
    setIsDeleting(true)

    const { error } = await supabase.from('routines').delete().eq('id', routineId)

    if (error) {
      toast.error('Erro ao excluir: ' + error.message)
      setIsDeleting(false)
      setShowModal(false)
    } else {
      toast.success('Ficha excluída com sucesso.')
      setShowModal(false)
      router.refresh()
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/80 backdrop-blur-sm"
      onClick={() => !isDeleting && setShowModal(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Excluir ficha"
    >
      <div
        className="bg-surface border border-white/10 p-6 rounded-[2rem] max-w-sm w-full shadow-2xl animate-fade-in-up text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 mx-auto mb-4 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <h3 className="text-xl font-heading font-bold text-text-primary mb-2">
          Excluir Ficha?
        </h3>
        <p className="text-xs sm:text-sm text-text-secondary mb-6 leading-relaxed">
          Esta ação não pode ser desfeita. Todos os treinos e exercícios vinculados a esta ficha serão removidos permanentemente.
        </p>

        <div className="flex gap-3 w-full">
          <button
            type="button"
            onClick={() => setShowModal(false)}
            disabled={isDeleting}
            className="flex-1 py-3 bg-surface-hover border border-border rounded-full font-bold text-xs text-text-primary hover:border-white/20 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={isDeleting}
            className="flex-1 py-3 bg-red-500 text-white rounded-full font-bold text-xs flex justify-center items-center gap-2 hover:bg-red-600 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Excluir'}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="flex items-center gap-1.5 shrink-0">
        {isPrescribed && (
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-[10px] font-bold uppercase tracking-wider"
            title="Ficha prescrita pelo seu Personal"
          >
            <ShieldCheck className="w-3 h-3" />
            Personal
          </span>
        )}

        <ShareRoutineButton routineId={routineId} />

        {!isPrescribed && (
          <>
            <Link
              href={editHref}
              className="p-2 rounded-full bg-background border border-border text-text-secondary hover:text-accent hover:border-accent/40 active:scale-95 transition-all"
              title="Editar Ficha"
              aria-label="Editar Ficha"
            >
              <Edit2 className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="p-2 rounded-full bg-background border border-border text-text-secondary hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 active:scale-95 transition-all cursor-pointer"
              title="Excluir Ficha"
              aria-label="Excluir Ficha"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}