'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Users, Loader2, CheckCircle, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const handleAccept = async () => {
    setLoading(true)
    setError('')

    // Verifica se a pessoa já está logada
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push(`/login?next=/invite/${token}`)
      return
    }

    // Aciona a nossa função do banco
    const { error: rpcError } = await supabase.rpc('accept_invite', { token })

    if (rpcError) {
      setError(rpcError.message || 'Este convite é inválido ou você já está vinculado a outra dupla.')
    } else {
      setSuccess(true)
      setTimeout(() => router.push('/'), 2000)
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 relative">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0" />

      <div className="bg-surface border border-border/50 p-8 rounded-3xl max-w-sm w-full shadow-2xl relative z-10 text-center">
        {success ? (
          <div className="animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-accent/20 text-accent rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-heading font-bold text-text-primary mb-2">Parceria Formada!</h2>
            <p className="text-text-secondary mb-6">Redirecionando para o seu novo Dashboard compartilhado...</p>
          </div>
        ) : (
          <>
            <div className="w-20 h-20 bg-accent/10 border border-accent/20 text-accent rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10" />
            </div>

            <h1 className="text-2xl font-heading font-bold text-text-primary mb-3">
              Convite de Dupla
            </h1>

            {error ? (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-6 flex flex-col items-center text-red-500">
                <AlertTriangle className="w-6 h-6 mb-2" />
                <p className="text-sm font-medium">{error}</p>
              </div>
            ) : (
              <p className="text-sm text-text-secondary mb-8">
                Você foi convidado para sincronizar seus treinos. Ao aceitar, vocês compartilharão a mesma biblioteca de fichas e poderão realizar treinos no modo Dupla.
              </p>
            )}

            <div className="space-y-3">
              <button
                onClick={handleAccept}
                disabled={loading}
                className="w-full py-4 bg-accent text-background rounded-2xl font-bold text-lg flex justify-center items-center gap-2 hover:brightness-110 transition-all disabled:opacity-70 shadow-[0_0_20px_rgba(var(--theme-accent-rgb),0.3)]"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Aceitar e Conectar'}
              </button>
              <Link
                href="/"
                className="block w-full py-4 text-text-secondary font-bold hover:text-text-primary transition-colors"
              >
                Recusar
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}