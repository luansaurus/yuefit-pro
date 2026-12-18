'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import LinkGoogleButton from '@/components/auth/LinkGoogleButton'
import { formatPhoneMask } from '@/components/students/StudentInfoFields'

export default function StudentOnboardingPage() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug || ''
  const router = useRouter()
  const supabase = createClient()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<'password' | 'google'>('password')
  const [saving, setSaving] = useState(false)

  const [gymId, setGymId] = useState<string | null>(null)
  const [gymName, setGymName] = useState<string>('Academia')
  const [email, setEmail] = useState<string>('')
  const [name, setName] = useState<string>('')
  const [phone, setPhone] = useState<string>('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    let active = true

    async function loadOnboardingData() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace(`/${slug}/login`)
        return
      }

      const [{ data: gym }, { data: profile }] = await Promise.all([
        supabase
          .from('gyms')
          .select('id, name')
          .eq('slug', slug)
          .maybeSingle(),
        supabase
          .from('users')
          .select('name, email, phone')
          .eq('id', user.id)
          .maybeSingle(),
      ])

      if (!active) return

      if (!gym) {
        router.replace('/')
        return
      }

      // Volta do Google (vinculação): abre direto na etapa 2, sem pedir a senha de novo
      const query = new URLSearchParams(window.location.search)
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      if (query.get('step') === 'google') {
        setStep('google')
        if (
          query.get('google') === 'error' ||
          hash.get('error') ||
          hash.get('error_description')
        ) {
          toast.error('Não foi possível vincular o Google. Você pode pular esta etapa.')
        }
      }

      setGymId(gym.id)
      setGymName(gym.name)
      setEmail(profile?.email || user.email || '')
      setName(profile?.name || (user.user_metadata?.name as string) || '')
      setPhone(profile?.phone ? formatPhoneMask(profile.phone) : '')
      setLoading(false)
    }

    loadOnboardingData()

    return () => {
      active = false
    }
  }, [router, slug, supabase, toast])

  async function handleFinishOnboarding(e: React.FormEvent) {
    e.preventDefault()
    if (saving || !gymId) return

    if (!name.trim()) {
      toast.error('Informe seu nome completo.')
      return
    }

    if (password.length < 6) {
      toast.error('Crie uma senha com pelo menos 6 caracteres.')
      return
    }

    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem.')
      return
    }

    setSaving(true)

    try {
      // 1. Define a senha do aluno no Supabase Auth
      const { error: passwordError } = await supabase.auth.updateUser({
        password,
        data: { name: name.trim() },
      })

      if (passwordError) {
        toast.error(passwordError.message || 'Não foi possível definir a senha.')
        setSaving(false)
        return
      }

      // 2. Finaliza o onboarding na academia (RPC complete_onboarding)
      const { error: rpcError } = await supabase.rpc('complete_onboarding', {
        p_gym_id: gymId,
        p_name: name.trim(),
        p_phone: phone.trim() || undefined,
      })

      if (rpcError) {
        toast.error(rpcError.message || 'Erro ao concluir seu cadastro.')
        setSaving(false)
        return
      }

      toast.success('Senha criada e cadastro concluído! Bem-vindo!')
      setSaving(false)
      setStep('google')
    } catch {
      toast.error('Erro de conexão ao salvar sua senha.')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    )
  }

  if (step === 'google') {
    return (
      <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-[2rem] bg-surface border border-border overflow-hidden">
          <div className="bg-secondary/90 px-6 py-6">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-accent" />
              Quase lá • {gymName}
            </span>
            <h1 className="font-display-dramatic text-2xl sm:text-3xl text-white">
              Entrar com o Google também?
            </h1>
          </div>
          <div className="p-6">
            <LinkGoogleButton
              slug={slug}
              onSkip={() => router.replace(`/${slug}`)}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-[2rem] bg-surface border border-border overflow-hidden">
        <div className="bg-secondary/90 px-6 py-6">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
            <KeyRound className="w-3.5 h-3.5 text-accent" />
            Primeiro Acesso • {gymName}
          </span>
          <h1 className="font-display-dramatic text-2xl sm:text-3xl text-white">
            Crie sua senha
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Confirme seus dados e defina uma senha para acessar seus treinos.
          </p>
        </div>

        <form onSubmit={handleFinishOnboarding} className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
              E-mail confirmado
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background/50 text-sm text-text-secondary"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
              Seu nome <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome completo"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
              Telefone / WhatsApp
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
              placeholder="(43)99999-9999"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
              Nova senha <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
              Confirmar senha <span className="text-red-400">*</span>
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full bg-accent text-[#030407] text-xs font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer shadow-neon"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Salvar senha e continuar
          </button>
        </form>
      </div>
    </div>
  )
}