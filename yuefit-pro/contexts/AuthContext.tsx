'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

type AuthContextType = {
  session: Session | null
  user: User | null
  isInitializing: boolean
  isInviteFlow: boolean
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  isInitializing: true,
  isInviteFlow: false,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const [isInviteFlow, setIsInviteFlow] = useState(false)

  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    let mounted = true

    async function redirectToOnboardingIfNeeded(currentUser: User, forceInvite = false) {
      if (pathname?.endsWith('/onboarding')) return

      const { data: userRow } = await supabase
        .from('users')
        .select('last_gym_id, onboarding_completed')
        .eq('id', currentUser.id)
        .maybeSingle()

      const needsOnboarding = forceInvite || userRow?.onboarding_completed === false
      if (!needsOnboarding) return

      // Descobre o slug da academia vinculada
      let targetSlug: string | null = null

      if (userRow?.last_gym_id) {
        const { data: gym } = await supabase
          .from('gyms')
          .select('slug')
          .eq('id', userRow.last_gym_id)
          .maybeSingle()
        targetSlug = gym?.slug || null
      }

      if (!targetSlug) {
        const { data: membership } = await supabase
          .from('gym_members')
          .select('gym_id')
          .eq('user_id', currentUser.id)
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
          targetSlug = gym?.slug || null
        }
      }

      if (targetSlug && mounted) {
        router.replace(`/${targetSlug}/onboarding?invite=1`)
      }
    }

    async function initAuth() {
      // Verifica se veio fragmento de convite/recovery no hash (#access_token=...&type=invite)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1))
        const accessToken = hashParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token')
        const hashType = hashParams.get('type')

        if (accessToken && refreshToken) {
          const inviteDetected = hashType === 'invite' || hashType === 'recovery'
          if (inviteDetected && mounted) setIsInviteFlow(true)

          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })

          // Limpa o hash sensível da barra de endereços
          window.history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search
          )

          if (!error && data.session && mounted) {
            setSession(data.session)
            setUser(data.session.user)
            setIsInitializing(false)
            await redirectToOnboardingIfNeeded(data.session.user, inviteDetected)
            return
          }
        }
      }

      const {
        data: { session: existingSession },
      } = await supabase.auth.getSession()

      if (!mounted) return
      setSession(existingSession)
      setUser(existingSession?.user || null)
      setIsInitializing(false)

      if (existingSession?.user) {
        await redirectToOnboardingIfNeeded(existingSession.user, false)
      }
    }

    initAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, nextSession: Session | null) => {
        if (!mounted) return
        setSession(nextSession)
        setUser(nextSession?.user || null)
        setIsInitializing(false)

        if (
          nextSession?.user &&
          (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY')
        ) {
          const isRecovery = event === 'PASSWORD_RECOVERY'
          if (isRecovery) setIsInviteFlow(true)
          await redirectToOnboardingIfNeeded(nextSession.user, isRecovery)
        }
      }
    )

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase, router, pathname])

  return (
    <AuthContext.Provider value={{ session, user, isInitializing, isInviteFlow }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)