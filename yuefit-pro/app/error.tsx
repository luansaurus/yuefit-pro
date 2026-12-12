'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Erro inesperado na aplicação:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-6">
      <div className="glass max-w-sm w-full p-8 rounded-[2rem] border border-border/60 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div>
          <h2 className="text-xl font-heading font-extrabold text-text-primary mb-1.5">
            Algo deu errado
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            Ocorreu um erro inesperado ao carregar esta tela. Tente novamente ou volte para o início.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={reset}
            className="w-full py-3.5 bg-accent text-[#09090b] rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
          >
            <RotateCcw className="w-4 h-4" /> Tentar novamente
          </button>

          <Link
            href="/"
            className="w-full py-3 bg-surface border border-border rounded-xl font-bold text-sm text-text-primary hover:bg-surface-hover transition-all flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" /> Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  )
}