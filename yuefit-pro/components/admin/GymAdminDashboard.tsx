'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Dumbbell,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import Header from '@/components/Header'
import StudentIntakeModal from '@/components/students/StudentIntakeModal'
import EditStudentModal from '@/components/students/EditStudentModal'
import type { GymPlanRow } from '@/components/students/GymPlanSelector'
import type { TrainerBillingPlanRow } from '@/components/students/TrainerPlanScheduleSelector'
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard'
import type { BillingPlanRow, GymRow, MembershipRow, UserRow } from './types'
import GymIdentityForm from './GymIdentityForm'
import GymBusinessInfoForm from './GymBusinessInfoForm'
import { formatFrequencyLabel } from './GymPlansManager'
import GymPlansManagerModal from './GymPlansManagerModal'
import MemberPermissionsList from './MemberPermissionsList'

type TabId = 'members' | 'plans' | 'gym' | 'rules'
type GymEditModalMode = 'identity' | 'business' | null

type MembershipWithTrainer = MembershipRow & {
  trainer_id?: string | null
}

type UserWithAvatar = UserRow & {
  avatar_url?: string | null
}

const TABS: { id: TabId; label: string; icon: typeof Users }[] = [
  { id: 'members', label: 'Membros', icon: Users },
  { id: 'plans', label: 'Planos', icon: Tag },
  { id: 'gym', label: 'Academia', icon: Building2 },
  { id: 'rules', label: 'Regras', icon: Settings },
]

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function getMembershipTrainerId(m: MembershipRow): string | null {
  return (m as MembershipWithTrainer).trainer_id ?? null
}

function getUserAvatarUrl(u: UserRow | undefined): string | null {
  if (!u) return null
  return (u as UserWithAvatar).avatar_url ?? null
}

function isAcademyPlan(plan: BillingPlanRow): boolean {
  return !(plan as BillingPlanRow & { trainer_id?: string | null }).trainer_id
}

export default function GymAdminDashboard({
  initialGym,
  initialUsers,
  initialMemberships,
  initialPlans = [],
  trainerPlans = [],
}: {
  initialGym: GymRow
  initialUsers: UserRow[]
  initialMemberships: MembershipRow[]
  initialPlans?: BillingPlanRow[]
  trainerPlans?: TrainerBillingPlanRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const listTopRef = useRef<HTMLDivElement | null>(null)

  const [activeTab, setActiveTab] = useState<TabId>('members')
  const [gym, setGym] = useState<GymRow>(initialGym)
  const [users, setUsers] = useState<UserRow[]>(initialUsers)
  const [memberships, setMemberships] =
    useState<MembershipRow[]>(initialMemberships)
  const [plans, setPlans] = useState<BillingPlanRow[]>(() =>
    initialPlans
      .filter(isAcademyPlan)
      .sort((a, b) => Number(a.amount) - Number(b.amount))
  )
  const [savingSetting, setSavingSetting] = useState<string | null>(null)
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null)

  // Modais
  const [isNewMemberModalOpen, setIsNewMemberModalOpen] = useState(false)
  const [enableTrainerSectionInModal, setEnableTrainerSectionInModal] =
    useState(false)
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<BillingPlanRow | null>(null)
  const [gymModalMode, setGymModalMode] = useState<GymEditModalMode>(null)
  const [editingStudent, setEditingStudent] = useState<TrainerStudentItem | null>(
    null
  )

  function scrollToListTop() {
    requestAnimationFrame(() => {
      listTopRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      })
    })
  }

  function handleTabChange(nextTab: TabId) {
    setActiveTab(nextTab)
    scrollToListTop()
  }

  // Nunca exibir ou contabilizar super_admin na tela de admin da academia
  const superAdminIds = new Set(
    users.filter((u) => u.is_super_admin).map((u) => u.id)
  )
  const visibleMemberships = memberships.filter(
    (m) => !superAdminIds.has(m.user_id)
  )
  const visibleUsers = users.filter((u) => !u.is_super_admin)

  const totalMembers = visibleMemberships.length
  const totalStudents = visibleMemberships.filter((m) => m.is_student).length
  const totalPersonals = visibleMemberships.filter((m) => m.is_personal).length
  const totalAdmins = visibleMemberships.filter((m) => m.is_admin).length

  const currentSettings = (gym.settings || {}) as Record<string, boolean>
  const hasFinancialModule = currentSettings.enable_financial !== false
  const hasAiModule = Boolean(currentSettings.enable_ai_import)

  const gymPlanSelectorRows: GymPlanRow[] = plans
    .filter((p) => p.is_active)
    .map((p) => ({
      id: p.id,
      name: p.name,
      price_cents: Math.round(Number(p.amount ?? 0) * 100),
      billing_cycle_days: p.billing_cycle_days,
      description: p.description,
    }))

  const availableStudentsForIntake: TrainerStudentItem[] = visibleMemberships
    .filter((m) => m.is_student && !getMembershipTrainerId(m))
    .map((m) => {
      const u = visibleUsers.find((usr) => usr.id === m.user_id)
      return {
        userId: m.user_id,
        name: u?.name || u?.email || 'Aluno',
        email: u?.email || null,
        phone: u?.phone || null,
        avatarUrl: getUserAvatarUrl(u),
        trainerId: getMembershipTrainerId(m),
        workoutsCount: 0,
        lastWorkoutAt: null,
      }
    })

  function openNewMemberModal() {
    setEnableTrainerSectionInModal(false)
    setIsNewMemberModalOpen(true)
  }

  function openPlansModal(plan: BillingPlanRow | null = null) {
    setEditingPlan(plan)
    setIsPlansModalOpen(true)
  }

  function closePlansModal() {
    setIsPlansModalOpen(false)
    setEditingPlan(null)
  }

  async function handleTogglePlanActive(plan: BillingPlanRow) {
    setBusyPlanId(plan.id)
    const { error } = await supabase
      .from('billing_plans')
      .update({ is_active: !plan.is_active })
      .eq('id', plan.id)
      .eq('gym_id', gym.id)
      .is('trainer_id', null)
    setBusyPlanId(null)

    if (error) {
      toast.error('Erro ao atualizar status do plano.')
      return
    }

    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id ? { ...p, is_active: !p.is_active } : p
      )
    )
    toast.success(plan.is_active ? 'Plano inativado.' : 'Plano ativado.')
  }

  async function handleDeletePlan(planId: string) {
    setBusyPlanId(planId)
    const { error } = await supabase
      .from('billing_plans')
      .delete()
      .eq('id', planId)
      .eq('gym_id', gym.id)
      .is('trainer_id', null)
    setBusyPlanId(null)

    if (error) {
      toast.error('Erro ao excluir plano.')
      return
    }

    setPlans((prev) => prev.filter((p) => p.id !== planId))
    toast.success('Plano excluído.')
  }

  function handleStudentCreatedInModal(created: TrainerStudentItem) {
    setUsers((prev) => {
      if (prev.some((u) => u.id === created.userId)) return prev
      const newUser = {
        id: created.userId,
        name: created.name,
        email: created.email || '',
        phone: created.phone,
        is_super_admin: false,
      } as UserRow
      return [newUser, ...prev]
    })

    setMemberships((prev) => {
      if (
        prev.some((m) => m.user_id === created.userId && m.gym_id === gym.id)
      ) {
        return prev
      }
      const newMembership = {
        id: `${gym.id}-${created.userId}`,
        gym_id: gym.id,
        user_id: created.userId,
        is_student: true,
        is_personal: false,
        is_admin: false,
      } as MembershipRow
      return [...prev, newMembership]
    })

    scrollToListTop()
  }

  async function handleClaimExistingMember(studentId: string): Promise<boolean> {
    setMemberships((prev) =>
      prev.map((m) =>
        m.gym_id === gym.id && m.user_id === studentId
          ? ({ ...m, is_student: true } as MembershipRow)
          : m
      )
    )
    toast.success('Aluno vinculado à academia!')
    return true
  }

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
              <span className="metric-numeral text-2xl text-text-primary">
                {totalMembers}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-accent" />
                Alunos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {totalStudents}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Personais
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {totalPersonals}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-accent" />
                Admins
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {totalAdmins}
              </span>
            </div>
          </div>
        </section>

        {/* Acesso Rápido: Financeiro & Contratos */}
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
          ref={listTopRef}
          role="tablist"
          aria-label="Seções do painel admin"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-3xl sm:rounded-full bg-surface border border-border scroll-mt-6"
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
                onClick={() => handleTabChange(tab.id)}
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
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 min-h-[260px] animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-sm font-heading font-bold text-text-primary">
                  Membros da Academia
                </h2>
                <p className="text-xs text-text-secondary">
                  Cadastre novos membros ou gerencie permissões e vínculos
                </p>
              </div>

              <button
                type="button"
                onClick={openNewMemberModal}
                className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
              >
                <Plus className="w-4 h-4" />
                Novo
              </button>
            </div>

            <div className="min-h-[200px]">
              <MemberPermissionsList
                gymId={gym.id}
                gymSlug={gym.slug}
                gymName={gym.name}
                users={visibleUsers}
                memberships={visibleMemberships}
                onMembershipUpdated={(updated) =>
                  setMemberships((prev) => {
                    const idx = prev.findIndex(
                      (m) =>
                        m.gym_id === updated.gym_id &&
                        m.user_id === updated.user_id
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
          </section>
        )}

        {/* ABA 2: PLANOS DA ACADEMIA (ações de Editar, Ativar/Inativar e Excluir direto na tela) */}
        {activeTab === 'plans' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 min-h-[240px] animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-sm font-heading font-bold text-text-primary">
                  Planos da Academia
                </h2>
                <p className="text-xs text-text-secondary">
                  {plans.length} plano(s) cadastrado(s) para a unidade
                </p>
              </div>

              <button
                type="button"
                onClick={() => openPlansModal(null)}
                className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
              >
                <Plus className="w-4 h-4" />
                Gerenciar Planos
              </button>
            </div>

            {plans.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-6">
                Nenhum plano da academia cadastrado ainda. Clique em &ldquo;Gerenciar Planos&rdquo; para criar.
              </p>
            ) : (
              <div className="space-y-2.5">
                {plans.map((plan) => {
                  const isBusy = busyPlanId === plan.id

                  return (
                    <div
                      key={plan.id}
                      className={`p-3.5 rounded-2xl border bg-background/60 flex items-center justify-between gap-3 text-xs transition ${
                        plan.is_active
                          ? 'border-border'
                          : 'border-border/50 opacity-70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-text-primary truncate">
                            {plan.name}
                          </p>
                          <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-bold">
                            {formatFrequencyLabel(plan.days_per_week)}
                          </span>
                          {!plan.is_active && (
                            <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-bold text-text-secondary">
                              Inativo
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          A cada {plan.billing_cycle_days} dias
                          {plan.description ? ` • ${plan.description}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-accent mr-1">
                          {formatBRL(Number(plan.amount))}
                        </span>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openPlansModal(plan)}
                          aria-label={`Editar ${plan.name}`}
                          title="Editar plano"
                          className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer disabled:opacity-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePlanActive(plan)}
                          title={plan.is_active ? 'Inativar plano' : 'Ativar plano'}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer disabled:opacity-50 ${
                            plan.is_active
                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                              : 'border-border bg-surface text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : plan.is_active ? (
                            'Inativar'
                          ) : (
                            'Ativar'
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeletePlan(plan.id)}
                          aria-label={`Excluir ${plan.name}`}
                          title="Excluir plano"
                          className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-red-400 hover:border-red-400/50 transition cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {/* ABA 3: ACADEMIA (MODALIZADO) */}
        {activeTab === 'gym' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 min-h-[240px] animate-fade-in-up">
            <div>
              <h2 className="text-sm font-heading font-bold text-text-primary">
                Dados &amp; Operação da Academia
              </h2>
              <p className="text-xs text-text-secondary">
                Edite identidade visual, horários, redes sociais e aparelhos em modais separados
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGymModalMode('identity')}
                className="p-4 rounded-2xl border border-border bg-background/60 hover:border-accent/50 transition text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">
                    Identidade da Academia
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Nome, slug e cores do tema
                  </p>
                </div>
                <Pencil className="w-4 h-4 text-accent shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setGymModalMode('business')}
                className="p-4 rounded-2xl border border-border bg-background/60 hover:border-accent/50 transition text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">
                    Horários, Redes &amp; Aparelhos
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Funcionamento, contato e equipamentos
                  </p>
                </div>
                <Pencil className="w-4 h-4 text-accent shrink-0" />
              </button>
            </div>
          </section>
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

      {/* Botão flutuante para alternar seção de personal dentro do StudentIntakeModal */}
      {isNewMemberModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-end sm:justify-center pointer-events-none p-0 sm:p-4">
          <div className="pointer-events-auto mb-3 sm:mb-0 mr-3 sm:mr-0">
            <button
              type="button"
              onClick={() => setEnableTrainerSectionInModal((prev) => !prev)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold border shadow-lg transition flex items-center gap-1.5 cursor-pointer ${
                enableTrainerSectionInModal
                  ? 'bg-accent text-[#030407] border-accent'
                  : 'bg-surface text-text-primary border-border hover:border-accent/60'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              {enableTrainerSectionInModal
                ? 'Ocultar plano & horários de personal'
                : 'Habilitar plano & horários de personal'}
            </button>
          </div>
        </div>
      )}

      <StudentIntakeModal
        isOpen={isNewMemberModalOpen}
        onClose={() => {
          setIsNewMemberModalOpen(false)
          setEnableTrainerSectionInModal(false)
        }}
        gymId={gym.id}
        gymName={gym.name}
        gymSlug={gym.slug}
        trainerId=""
        availableStudents={availableStudentsForIntake}
        gymPlans={gymPlanSelectorRows}
        trainerPlans={trainerPlans}
        showTrainerSection={enableTrainerSectionInModal}
        onClaimExisting={handleClaimExistingMember}
        onStudentCreated={handleStudentCreatedInModal}
      />

      {/* Modal de Edição de Aluno */}
      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        gymId={gym.id}
        currentTrainerId=""
        isCurrentlyMine={false}
        gymPlans={gymPlanSelectorRows}
        trainerPlans={trainerPlans}
        onToggleClaim={async () => true}
        onSaved={() => {}}
      />

      {/* Modal: Gerenciar / Editar Planos da Academia */}
      <GymPlansManagerModal
        isOpen={isPlansModalOpen}
        onClose={closePlansModal}
        gymId={gym.id}
        gymName={gym.name}
        initialPlans={plans}
        editingPlan={editingPlan}
        onPlansChange={(nextPlans) =>
          setPlans(
            nextPlans
              .filter(isAcademyPlan)
              .sort((a, b) => Number(a.amount) - Number(b.amount))
          )
        }
      />

      {/* Modal: Identidade ou Operação da Academia */}
      {gymModalMode && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setGymModalMode(null)}
        >
          <div
            className="w-full max-w-xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
              <div>
                <h2 className="text-base font-heading font-bold text-text-primary">
                  {gymModalMode === 'identity'
                    ? 'Identidade da Academia'
                    : 'Horários, Redes & Aparelhos'}
                </h2>
                <p className="text-xs text-text-secondary">{gym.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setGymModalMode(null)}
                className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {gymModalMode === 'identity' ? (
                <GymIdentityForm
                  gym={gym}
                  onUpdated={(updated) => {
                    setGym(updated)
                    setGymModalMode(null)
                  }}
                />
              ) : (
                <GymBusinessInfoForm
                  gym={gym}
                  onUpdated={(updated) => {
                    setGym(updated)
                    setGymModalMode(null)
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}