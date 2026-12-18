'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  )
}

export default function LinkGoogleButton({
  slug,
  onSkip,
}: {
  slug: string
  onSkip: () => void
}) {
  const supabase = useMemo(() => createClient(), [])
  const toast = useToast()

  const [checking, setChecking] = useState(true)
  const [linked, setLinked] = useState(false)
  const [linking, setLinking] = useState(false)

  useEffect(() => {
    let active = true

    async function loadIdentities() {
      const { data } = await supabase.auth.getUserIdentities()
      if (!active) return
      setLinked(Boolean(data?.identities?.some((i) => i.provider === 'google')))
      setChecking(false)
    }

    loadIdentities()
    return () => {
      active = false
    }
  }, [supabase])

  async function handleLink() {
    setLinking(true)

    const next = `/${slug}/onboarding?step=google`
    const { error } = await supabase.auth.linkIdentity({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    })

    // Em caso de sucesso o navegador é redirecionado ao Google e o código abaixo não roda.
    if (error) {
      setLinking(false)
      const msg = error.message.toLowerCase()
      if (msg.includes('manual linking') || msg.includes('not enabled')) {
        toast.error('Vinculação com Google indisponível no momento. Você pode pular esta etapa.')
      } else if (msg.includes('already')) {
        toast.error('Este Google já está vinculado a outra conta.')
      } else {
        toast.error('Não foi possível iniciar a vinculação com o Google.')
      }
    }
  }

  if (checking) {
    return (
      <div className="flex justify-center py-6">
        <Loader2 className="w-6 h-6 text-accent animate-spin" />
      </div>
    )
  }

  if (linked) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-3 text-sm text-text-primary">
          <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
          Google vinculado ✓
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="w-full py-3 rounded-full bg-accent text-[#030407] text-xs font-black uppercase tracking-wider hover:brightness-110 cursor-pointer shadow-neon"
        >
          Continuar
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-secondary leading-relaxed">
        Opcional. Você poderá entrar com o Google além da sua senha.
      </p>

      <button
        type="button"
        onClick={handleLink}
        disabled={linking}
        className="w-full py-3 rounded-full border border-border bg-background text-sm font-bold flex items-center justify-center gap-2 hover:border-accent/50 disabled:opacity-60 transition cursor-pointer"
      >
        {linking ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark className="w-4 h-4" />}
        Vincular conta Google
      </button>

      <button
        type="button"
        onClick={onSkip}
        disabled={linking}
        className="w-full py-2.5 rounded-full text-xs font-bold text-text-secondary hover:text-text-primary transition cursor-pointer"
      >
        Agora não
      </button>
    </div>
  )
}
