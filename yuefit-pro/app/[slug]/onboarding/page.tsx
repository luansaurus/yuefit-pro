'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  User,
  Phone,
  Palette,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useGym } from '@/contexts/GymContext'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import ProfileAvatarUpload from '@/components/profile/ProfileAvatarUpload'
import ThemePicker from '@/components/ThemePicker'

export default function OnboardingPage() {
  const router = useRouter()
  const { gym, gymPath } = useGym()
  const { user } = useAuth()
  const toast = useToast()
  const supabase = createClient()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [initialAvatarUrl, setInitialAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user) return

    const metaName =
      user.user_metadata?.name || user.user_metadata?.full_name || ''
    if (metaName) setName(metaName)

    const metaAvatar =
      user.user_metadata?.avatar_url || user.user_metadata?.picture || null
    if (metaAvatar) setInitialAvatarUrl(metaAvatar)
  }, [user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Informe seu nome para continuar.')
      return
    }

    setSaving(true)

    const { error: rpcError } = await supabase.rpc('complete_onboarding', {
      p_gym_id: gym.id,
      p_name: name.trim(),
      p_phone: phone.trim() || null,
      // Se o usuário subiu foto pelo ProfileAvatarUpload, ela já está salva em users.avatar_url.
      // Passamos null para a RPC preservar a foto salva (ou usar a do Google se não houver).
      p_avatar_url: initialAvatarUrl,
    })

    if (rpcError) {
      toast.error('Não foi possível salvar seus dados. Tente novamente.')
      setSaving(false)
      return
    }

    toast.success('Perfil configurado!')
    router.push(gymPath())
    router.refresh()
  }

  return (
    <div className="min-h-screen pb-12 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <main className="max-w-xl mx-auto px-5 pt-8 space-y-5">
        {/* Hero Card (mesma linguagem visual do ProfileHero) */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-8 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center gap-5">
              {user && (
                <ProfileAvatarUpload
                  userId={user.id}
                  userName={name || 'Atleta'}
                  initialAvatarUrl={initialAvatarUrl}
                />
              )}

              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  <Sparkles className="w-3 h-3 text-accent" />
                  {gym.name} • Primeiro acesso
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  {name.trim() || 'Bem-vindo!'}
                </h1>
                <p className="text-xs text-white/70 mt-1.5 truncate">
                  {user?.email || 'Configure seu perfil para começar'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Formulário de dados básicos */}
        <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in-up delay-100">
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-heading font-bold text-text-primary">
                Seus dados
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Você poderá editar essas informações depois no seu perfil.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-accent" />
                Nome completo
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como você quer ser chamado"
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-accent transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-accent" />
                WhatsApp (opcional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(00) 90000-0000"
                className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-text-primary outline-none focus:border-accent transition"
              />
            </div>
          </section>

          {/* Personalização de cores reutilizando o ThemePicker */}
          <section className="space-y-2">
            <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-accent" />
              Escolha seu tema
            </p>
            <ThemePicker />
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-5 rounded-full bg-accent text-[#030407] font-bold text-sm shadow-neon flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Finalizar e entrar
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  )
}