'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  Dumbbell,
  Loader2,
  Lock,
  Settings,
  Shield,
  Sparkles,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import Header from '@/components/Header'
import type { BillingPlanRow, GymRow, MembershipRow, UserRow } from './types'
import GymIdentityForm from './GymIdentityForm'
import GymBusinessInfoForm from './GymBusinessInfoForm'
import GymPlansManager from './GymPlansManager'
import CreateUserForm from './CreateUserForm'
import MemberPermissionsList from './MemberPermissionsList'

type TabId = 'members' | 'plans' | 'gym' | 'rules'

const TABS: { id: TabId; label: string; icon: typeof Users }[] = [
  { id: 'members', label: 'Membros', icon: Users },
  { id: 'plans', label: 'Planos', icon: Tag },
  { id: 'gym', label: 'Academia', icon: Building2 },
  { id: 'rules', label: 'Regras', icon: Settings },
]

export default function GymAdminDashboard({
  initialGym,
  initialUsers,
  initialMemberships,
  initialPlans = [],
}: {
  initialGym: GymRow
  initialUsers: UserRow[]
  initialMemberships: MembershipRow[]
  initialPlans?: BillingPlanRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('members')
  const [gym, setGym] = useState<GymRow>(initialGym)
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [memberships, setMemberships] = useState<MembershipRow[]>(initialMemberships)
  const [plans, setPlans] = useState<BillingPlanRow[]>(initialPlans)
  const [savingSetting, setSavingSetting] = useState<string | null>(null)

  const totalMembers = memberships.length
  const superAdminIds = new Set(users.filter((u) => u.is_super_admin).map((u) => u.id))
  const totalStudents = memberships.filter(
    (m) => m.is_student && !superAdminIds.has(m.user_id)
  ).length
  const totalPersonals = memberships.filter((m) => m.is_personal).length
  const totalAdmins = memberships.filter((m) => m.is_admin).length

  const currentSettings = (gym.settings || {}) as Record<string, boolean>
  const hasFinancialModule = currentSettings.enable_financial !== false
  const hasAiModule = Boolean(currentSettings.enable_ai_import)

  async function toggleGymRule(key: 'allow_student_edit_routine') {
    setSavingSetting(key)
    const nextSettings = {
      ...currentSettings,
      [key]: !currentSettings[key],
    }

    const { error } = await supabase
      .from('gyms')
      .update({ settings: nextSettings })
      .eq('id', gym.id)

    setSavingSetting(null)

    if (error) {
      toast.error('Erro ao atualizar regra.')
      return
    }

    setGym((prev) => ({ ...prev, settings: nextSettings }))
    toast.success('Regra salva!')
  }

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background text-text-primary">
      <Header />

      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Hero Card */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  <Shield className="w-3.5 h-3.5 text-accent" />
                  Painel Administrativo
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  {gym.name}
                </h1>
              </div>

              <Link
                href={`/${gym.slug}/student`}
                className="shrink-0 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                App Aluno
              </Link>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Total
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{totalMembers}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-accent" />
                Alunos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{totalStudents}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Personais
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{totalPersonals}</span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-accent" />
                Admins
              </span>
              <span className="metric-numeral text-2xl text-text-primary">{totalAdmins}</span>
            </div>
          </div>
        </section>

        {/* Acesso Rápido: Financeiro & Contratos (respeita o módulo liberado pelo Super Admin) */}
        {hasFinancialModule && (
          <Link
            href={`/${gym.slug}/admin/financial`}
            className="p-4 rounded-3xl bg-surface border border-border hover:border-accent/50 transition-all flex items-center justify-between gap-3 group animate-fade-in-up"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-heading font-bold text-text-primary">
                  Financeiro &amp; Contratos
                </p>
                <p className="text-xs text-text-secondary truncate mt-0.5">
                  Gerencie mensalidades, baixas e contratos dos alunos
                </p>
              </div>
            </div>

            <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
          </Link>
        )}

        {/* Abas em Pílulas */}
        <div
          role="tablist"
          aria-label="Seções do painel admin"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-3xl sm:rounded-full bg-surface border border-border"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-accent text-[#030407] shadow-neon'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* ABA 1: MEMBROS */}
        {activeTab === 'members' && (
          <div className="space-y-5 animate-fade-in-up">
            <CreateUserForm
              gymId={gym.id}
              gymName={gym.name}
              onCreated={(newUser, newMembership) => {
                setUsers((prev) => [newUser, ...prev])
                if (newMembership) setMemberships((prev) => [...prev, newMembership])
              }}
            />

            <MemberPermissionsList
              gymId={gym.id}
              gymSlug={gym.slug}
              gymName={gym.name}
              users={users}
              memberships={memberships}
              onMembershipUpdated={(updated) =>
                setMemberships((prev) => {
                  const idx = prev.findIndex(
                    (m) => m.gym_id === updated.gym_id && m.user_id === updated.user_id
                  )
                  if (idx >= 0) {
                    const copy = [...prev]
                    copy[idx] = updated
                    return copy
                  }
                  return [...prev, updated]
                })
              }
            />
          </div>
        )}

        {/* ABA 2: PLANOS DA ACADEMIA */}
        {activeTab === 'plans' && (
          <div className="animate-fade-in-up">
            <GymPlansManager
              gymId={gym.id}
              initialPlans={plans}
              onPlansChange={setPlans}
            />
          </div>
        )}

        {/* ABA 3: ACADEMIA (IDENTIDADE + HORÁRIOS, REDES E APARELHOS) */}
        {activeTab === 'gym' && (
          <div className="space-y-5 animate-fade-in-up">
            <GymIdentityForm gym={gym} onUpdated={(updated) => setGym(updated)} />
            <GymBusinessInfoForm gym={gym} onUpdated={(updated) => setGym(updated)} />
          </div>
        )}

        {/* ABA 4: REGRAS DA ACADEMIA + RECURSOS DO PLANO */}
        {activeTab === 'rules' && (
          <div className="space-y-5 animate-fade-in-up">
            <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
                  <Settings className="w-5 h-5 text-accent" />
                  Regras da Academia
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Defina como os alunos podem interagir com o aplicativo.
                </p>
              </div>

              <button
                type="button"
                disabled={savingSetting === 'allow_student_edit_routine'}
                onClick={() => toggleGymRule('allow_student_edit_routine')}
                className="w-full p-4 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-4 text-left hover:border-white/20 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary">
                    Alunos podem editar os próprios treinos
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Quando desativado, apenas personais e admins podem criar ou alterar fichas.
                  </p>
                </div>

                <div
                  className={`shrink-0 w-10 h-6 rounded-full flex items-center px-1 transition-colors ${
                    currentSettings.allow_student_edit_routine
                      ? 'bg-accent justify-end'
                      : 'bg-surface border border-border justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-[#030407] flex items-center justify-center">
                    {savingSetting === 'allow_student_edit_routine' ? (
                      <Loader2 className="w-2.5 h-2.5 text-white animate-spin" />
                    ) : currentSettings.allow_student_edit_routine ? (
                      <Check className="w-2.5 h-2.5 text-accent stroke-[3]" />
                    ) : null}
                  </span>
                </div>
              </button>
            </section>

            {/* Recursos contratados na plataforma (somente leitura) */}
            <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
              <div>
                <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
                  <Lock className="w-4 h-4 text-accent" />
                  Módulos do Plano YueFit Pro
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Liberados conforme o plano contratado da academia. Para alterar, fale com o suporte.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="p-4 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Sparkles className="w-4 h-4 text-accent shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary">
                        Importação de Treinos com IA
                      </p>
                      <p className="text-xs text-text-secondary">
                        Leitura automática de fichas via foto ou PDF.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      hasAiModule
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    {hasAiModule ? 'Ativo' : 'Indisponível'}
                  </span>
                </div>

                <div className="p-4 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Wallet className="w-4 h-4 text-accent shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary">
                        Módulo Financeiro &amp; Contratos
                      </p>
                      <p className="text-xs text-text-secondary">
                        Mensalidades, cobrança no WhatsApp e assinatura eletrônica.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                      hasFinancialModule
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-surface border border-border text-text-secondary'
                    }`}
                  >
                    {hasFinancialModule ? 'Ativo' : 'Indisponível'}
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}