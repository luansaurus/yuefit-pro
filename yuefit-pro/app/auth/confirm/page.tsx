'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { EmailOtpType } from '@supabase/supabase-js'
import { Loader2, AlertCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function AuthConfirmPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function resolveGymSlugAndRedirect(userId: string, linkSlug: string | null) {
      // O slug vem do link (?gym=) ou, se o link o perdeu, dos metadados do convite.
      let preferredSlug = linkSlug
      if (!preferredSlug) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser()
        const metaSlug = authUser?.user_metadata?.invite_gym_slug
        if (typeof metaSlug === 'string' && /^[a-z0-9-]+$/i.test(metaSlug)) {
          preferredSlug = metaSlug
        }
      }

      if (preferredSlug) {
        router.replace(`/${preferredSlug}/onboarding?invite=1`)
        return
      }

      const { data: userRow } = await supabase
        .from('users')
        .select('last_gym_id')
        .eq('id', userId)
        .maybeSingle()

      if (userRow?.last_gym_id) {
        const { data: gym } = await supabase
          .from('gyms')
          .select('slug')
          .eq('id', userRow.last_gym_id)
          .maybeSingle()
        if (gym?.slug) {
          router.replace(`/${gym.slug}/onboarding?invite=1`)
          return
        }
      }

      const { data: membership } = await supabase
        .from('gym_members')
        .select('gym_id')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (membership?.gym_id) {
        const { data: gym } = await supabase
          .from('gyms')
          .select('slug')
          .eq('id', membership.gym_id)
          .maybeSingle()
        if (gym?.slug) {
          router.replace(`/${gym.slug}/onboarding?invite=1`)
          return
        }
      }

      if (active) {
        setErrorMessage(
          'Seu acesso foi validado, mas não encontramos a academia do seu convite. Peça ao administrador para reenviar o convite.'
        )
      }
    }

    async function processInviteLink() {
      const preferredSlug = searchParams.get('gym')
      const code = searchParams.get('code')
      const tokenHash = searchParams.get('token_hash')
      const otpType = searchParams.get('type') as EmailOtpType | null

      // 1. Verifica erro vindo no hash (#error=access_denied&error_code=otp_expired...)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1))
        const hashErrorDesc = hashParams.get('error_description')
        if (hashErrorDesc) {
          if (active) {
            setErrorMessage(
              'Este link de convite expirou ou já foi utilizado. Solicite um novo envio ao seu personal ou academia.'
            )
          }
          return
        }

        const accessToken = hashParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token')

        if (accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })

          if (error || !data.session?.user) {
            if (active) {
              setErrorMessage('Não foi possível validar sua sessão de convite.')
            }
            return
          }

          await resolveGymSlugAndRedirect(data.session.user.id, preferredSlug)
          return
        }
      }

      // 2. Caso venha por token_hash na query
      if (tokenHash && otpType) {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        })

        if (error || !data.user) {
          if (active) {
            setErrorMessage('Link inválido ou expirado. Peça um novo convite.')
          }
          return
        }

        await resolveGymSlugAndRedirect(data.user.id, preferredSlug)
        return
      }

      // 3. Caso venha por PKCE code
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (error || !data.session?.user) {
          if (active) {
            setErrorMessage('Não foi possível concluir a autenticação.')
          }
          return
        }

        await resolveGymSlugAndRedirect(data.session.user.id, preferredSlug)
        return
      }

      // 4. Sessão já ativa
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        await resolveGymSlugAndRedirect(session.user.id, preferredSlug)
        return
      }

      if (active) {
        setErrorMessage('Nenhum token de acesso encontrado no link.')
      }
    }

    processInviteLink()

    return () => {
      active = false
    }
  }, [router, searchParams, supabase])

  return (
    <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-[2rem] bg-surface border border-border p-6 text-center space-y-4">
        {errorMessage ? (
          <>
            <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-heading font-bold">
              Link de convite inválido
            </h1>
            <p className="text-xs text-text-secondary leading-relaxed">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="px-5 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-bold cursor-pointer"
            >
              Voltar ao início
            </button>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 text-accent animate-spin mx-auto" />
            <h1 className="text-base font-heading font-bold">
              Validando seu acesso...
            </h1>
            <p className="text-xs text-text-secondary">
              Estamos preparando sua tela para criar sua senha.
            </p>
          </>
        )}
      </div>
    </div>
  )
}