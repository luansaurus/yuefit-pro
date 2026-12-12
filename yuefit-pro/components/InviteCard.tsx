'use client'

import { useState } from 'react'
import { Check, Copy, Link2, Users } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'

export default function InviteCard({
  inviteToken,
  hasPartner,
}: {
  inviteToken: string
  hasPartner: boolean
}) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()

  const handleCopy = async () => {
    const fullLink = `${window.location.origin}/invite/${inviteToken}`
    try {
      await navigator.clipboard.writeText(fullLink)
      setCopied(true)
      toast.success('Link de convite copiado!')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  if (hasPartner) {
    return (
      <div className="rounded-3xl bg-surface border border-secondary/50 p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-secondary text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h3 className="text-sm font-heading font-bold text-text-primary">
              Dupla Conectada
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Suas fichas e treinos em dupla estão sincronizados.
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-accent/15 text-accent text-[10px] font-bold uppercase tracking-wider shrink-0">
          Ativo
        </span>
      </div>
    )
  }

  return (
    <div className="rounded-3xl bg-surface border border-border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-secondary/20 text-white flex items-center justify-center shrink-0">
          <Users className="w-5 h-5 text-accent" />
        </div>
        <div>
          <h3 className="text-sm font-heading font-bold text-text-primary">
            Conectar Dupla
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Envie seu link para compartilhar fichas e registrar treinos juntos.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-secondary hover:bg-secondary-hover text-white text-xs font-bold shrink-0 transition-all cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-accent" />
            Link copiado
          </>
        ) : (
          <>
            <Link2 className="w-3.5 h-3.5 text-accent" />
            <Copy className="w-3.5 h-3.5" />
            Copiar convite
          </>
        )}
      </button>
    </div>
  )
}