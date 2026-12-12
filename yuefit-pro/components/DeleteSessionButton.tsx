'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'



export default function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const toast = useToast()
  const supabase = createClient()

  const handleDelete = async () => {
    setIsDeleting(true)
    const { error } = await supabase.from('workout_sessions').delete().eq('id', sessionId)
    if (!error) {
      setShowModal(false)
      router.refresh()
    } else {
      toast.error("Erro ao excluir o treino: " + error.message)
    }
    setIsDeleting(false)
  }

  return (
    <>
      <button 
        onClick={(e) => { e.preventDefault(); setShowModal(true) }}
        className="p-1.5 text-text-secondary/50 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
        title="Excluir Treino do Histórico"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface border border-border/50 p-6 rounded-3xl max-w-sm w-full shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            
            <div className="flex flex-col items-center text-center relative z-10">
              <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-4 border border-red-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              
              <h3 className="text-xl font-heading font-bold text-text-primary mb-2">Excluir do Histórico?</h3>
              <p className="text-sm text-text-secondary mb-6">
                Este treino será apagado permanentemente dos seus registros. Isso não pode ser desfeito.
              </p>
              
              <div className="flex gap-3 w-full">
                <button 
                  onClick={() => setShowModal(false)}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-background border border-border rounded-xl font-bold text-text-primary hover:bg-surface-hover transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-red-600 transition-colors shadow-sm"
                >
                  {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Excluir'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}