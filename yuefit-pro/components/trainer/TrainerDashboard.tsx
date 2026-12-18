'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Layers,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import UserAvatar from '@/components/UserAvatar'
import StudentIntakeModal from '@/components/students/StudentIntakeModal'
import TrainerSchedulePlansModal from '@/components/students/TrainerSchedulePlansModal'
import EditStudentModal from '@/components/students/EditStudentModal'
import ClaimStudentModal from '@/components/students/ClaimStudentModal'
import BatchRoutinesTab from './BatchRoutinesTab'
import type { GymPlanRow } from '@/components/students/GymPlanSelector'
import type { TrainerBillingPlanRow } from '@/components/students/TrainerPlanScheduleSelector'
import {
  DEFAULT_TRAINER_TIME_SLOTS,
  TRAINER_WEEK_DAYS,
  getTrainerAvailabilitySummary,
} from '@/lib/data/trainerAvailability'

export type TrainerStudentItem = {
  userId: string
  name: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  trainerId: string | null
  workoutsCount: number
  lastWorkoutAt: string | null
  planName?: string | null
  scheduleDays?: string[]
  scheduleTime?: string | null
}

type MainSectionTab = 'students' | 'batch_routines' | 'schedules_plans'
type StudentSubTab = 'my_students' | 'available'

const FALLBACK_GYM_PLANS: GymPlanRow[] = [
  {
    id: 'gym-mensal',
    name: 'Plano Mensal',
    price_cents: 0,
    billing_cycle_days: 30,
    description: null,
  },
  {
    id: 'gym-trimestral',
    name: 'Plano Trimestral',
    price_cents: 0,
    billing_cycle_days: 90,
    description: null,
  },
  {
    id: 'gym-semestral',
    name: 'Plano Semestral',
    price_cents: 0,
    billing_cycle_days: 180,
    description: null,
  },
]

function formatScheduleLabel(
  days?: string[],
  time?: string | null
): string | null {
  const dayLabels = (days || [])
    .map((key) => TRAINER_WEEK_DAYS.find((d) => d.key === key)?.label || key)
    .filter(Boolean)

  if (dayLabels.length === 0 && !time) return null
  if (dayLabels.length > 0 && time) return `${dayLabels.join(', ')} às ${time}`
  if (dayLabels.length > 0) return dayLabels.join(', ')
  return `Horário: ${time}`
}

export default function TrainerDashboard({
  gymId,
  gymName,
  gymSlug,
  currentTrainerId,
  isAdmin,
  initialStudents,
  gymPlans = FALLBACK_GYM_PLANS,
  trainerPlans = [],
}: {
  gymId: string
  gymName: string
  gymSlug: string
  currentTrainerId: string
  isAdmin: boolean
  initialStudents: TrainerStudentItem[]
  gymPlans?: GymPlanRow[]
  trainerPlans?: TrainerBillingPlanRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  // Abas principais: "Alunos" (padrão), "Fichas em Lote" e "Planos e Horários"
  const [mainTab, setMainTab] = useState<MainSectionTab>('students')

  // Dentro da aba "Alunos": abre com "Pesquisar" ativo e "Meus" selecionado
  const [activeStudentTab, setActiveStudentTab] =
    useState<StudentSubTab>('my_students')
  const [students, setStudents] = useState<TrainerStudentItem[]>(initialStudents)
  const [isSearchOpen, setIsSearchOpen] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  // Planos da academia, planos do personal e grade de horários
  const [currentGymPlans, setCurrentGymPlans] = useState<GymPlanRow[]>(gymPlans)
  const [currentTrainerPlans, setCurrentTrainerPlans] =
    useState<TrainerBillingPlanRow[]>(trainerPlans)
  const [configuredSlots, setConfiguredSlots] = useState<string[]>(
    DEFAULT_TRAINER_TIME_SLOTS
  )
  const [configuredDays, setConfiguredDays] = useState<string[]>([
    'seg',
    'ter',
    'qua',
    'qui',
    'sex',
  ])
  const [occupiedSlots, setOccupiedSlots] = useState<string[]>([])
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)

  // Modal "Novo" aluno
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)

  // Modal "Editar" (dados, plano do personal e horários)
  const [editingStudent, setEditingStudent] = useState<TrainerStudentItem | null>(
    null
  )

  // Modal "Vincular / Assumir" (agenda + plano + 1ª mensalidade)
  const [claimingStudent, setClaimingStudent] =
    useState<TrainerStudentItem | null>(null)

  // Modal "Confirmar exclusão / desvínculo"
  const [deletingStudent, setDeletingStudent] = useState<TrainerStudentItem | null>(
    null
  )
  const [deletingBusy, setDeletingBusy] = useState(false)

  const [busyStudentId, setBusyStudentId] = useState<string | null>(null)

  const myStudents = students.filter((s) => s.trainerId === currentTrainerId)
  const availableStudents = students.filter(
    (s) => s.trainerId === null && s.userId !== currentTrainerId
  )

  const totalWorkoutsMyStudents = myStudents.reduce(
    (acc, s) => acc + s.workoutsCount,
    0
  )

  async function refreshOccupiedSlots(slotsToCheck = configuredSlots) {
    const summary = await getTrainerAvailabilitySummary(supabase, {
      gymId,
      trainerId: currentTrainerId,
      configuredSlots: slotsToCheck,
      configuredDays,
    })
    setConfiguredSlots(summary.configuredSlots)
    setOccupiedSlots(Object.keys(summary.occupiedBySlot))
  }

  function toggleExpand(userId: string) {
    setExpandedIds((prev) => ({ ...prev, [userId]: !prev[userId] }))
  }

  async function refreshGymPlans() {
    const { data, error } = await supabase
      .from('billing_plans')
      .select('id, name, amount, billing_cycle_days, description')
      .eq('gym_id', gymId)
      .is('trainer_id', null)
      .eq('is_active', true)
      .order('amount', { ascending: true })

    if (error) {
      console.error('Erro ao buscar planos da academia:', error.message)
      return
    }

    if (data && data.length > 0) {
      const mapped: GymPlanRow[] = data.map((p) => ({
        id: p.id,
        name: p.name,
        price_cents: Math.round(Number(p.amount ?? 0) * 100),
        billing_cycle_days: p.billing_cycle_days,
        description: p.description,
      }))
      setCurrentGymPlans(mapped)
    } else {
      setCurrentGymPlans([])
    }
  }

  async function refreshTrainerPlans() {
    const { data, error } = await supabase
      .from('billing_plans')
      .select(
        'id, gym_id, trainer_id, name, amount, billing_cycle_days, days_per_week, description, is_active'
      )
      .eq('gym_id', gymId)
      .eq('trainer_id', currentTrainerId)
      .eq('is_active', true)
      .order('amount', { ascending: false })

    if (error) {
      console.error('Erro ao buscar billing_plans:', error.message)
      return
    }

    if (data) {
      setCurrentTrainerPlans(data as TrainerBillingPlanRow[])
    }
  }

  useEffect(() => {
    refreshOccupiedSlots()
    refreshGymPlans()
    refreshTrainerPlans()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymId, currentTrainerId, students.length])

  async function applyTrainerClaim(
    studentId: string,
    claim: boolean
  ): Promise<boolean> {
    setBusyStudentId(studentId)

    const { error } = await supabase.rpc('toggle_student_trainer', {
      p_gym_id: gymId,
      p_student_id: studentId,
      p_claim: claim,
    })

    setBusyStudentId(null)

    if (error) {
      toast.error(error.message || 'Não foi possível atualizar o vínculo.')
      return false
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.userId === studentId
          ? { ...s, trainerId: claim ? currentTrainerId : null }
          : s
      )
    )

    toast.success(
      claim ? 'Aluno vinculado à sua carteira!' : 'Aluno removido da sua carteira.'
    )
    return true
  }

  function handleStudentCreated(created: TrainerStudentItem) {
    setStudents((prev) => [created, ...prev])
    setMainTab('students')
    setActiveStudentTab('my_students')
    setIsSearchOpen(true)
    refreshOccupiedSlots()
  }

  async function handleConfirmDelete() {
    if (!deletingStudent || deletingBusy) return
    setDeletingBusy(true)

    const ok = await applyTrainerClaim(deletingStudent.userId, false)

    setDeletingBusy(false)
    if (ok) {
      setDeletingStudent(null)
      refreshOccupiedSlots()
    }
  }

  const listToRender = (
    activeStudentTab === 'my_students' ? myStudents : availableStudents
  ).filter((s) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q)
    )
  })

  function formatLastWorkout(dateStr: string | null) {
    if (!dateStr) return 'Sem treinos ainda'
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    })
  }

  function cleanPhoneForWhatsApp(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return digits.startsWith('55') ? digits : `55${digits}`
  }

  const vacantCount = configuredSlots.filter(
    (slot) => !occupiedSlots.includes(slot)
  ).length

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Hero Card */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  <ClipboardList className="w-3.5 h-3.5 text-accent" />
                  Área do Personal
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  {gymName}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <Link
                    href={`/${gymSlug}/admin`}
                    className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition hidden sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href={`/${gymSlug}/student`}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  App Aluno
                </Link>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-3 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Meus Alunos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {myStudents.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-accent" />
                Disponíveis
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {availableStudents.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Treinos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {totalWorkoutsMyStudents}
              </span>
            </div>
          </div>
        </section>

        {/* Seletor de Abas Principais: "Alunos", "Fichas em Lote" e "Planos e Horários" */}
        <div
          role="tablist"
          aria-label="Seções da área do personal"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'students'}
            onClick={() => setMainTab('students')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mainTab === 'students'
                ? 'bg-accent text-[#030407]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Alunos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'batch_routines'}
            onClick={() => setMainTab('batch_routines')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mainTab === 'batch_routines'
                ? 'bg-accent text-[#030407]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Fichas em Lote</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'schedules_plans'}
            onClick={() => {
              refreshOccupiedSlots()
              setMainTab('schedules_plans')
            }}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mainTab === 'schedules_plans'
                ? 'bg-accent text-[#030407]'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Planos</span>
          </button>
        </div>

        {/* ABA 1: ALUNOS */}
        {mainTab === 'students' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(true)}
                  className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
                >
                  <Plus className="w-4 h-4" />
                  Novo
                </button>

                <button
                  type="button"
                  onClick={() => setIsSearchOpen((prev) => !prev)}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                    isSearchOpen
                      ? 'bg-surface-hover border-accent/60 text-accent'
                      : 'bg-background/60 border-border text-text-primary hover:border-white/20'
                  }`}
                >
                  <Search className="w-4 h-4" />
                  Pesquisar
                </button>
              </div>

              {isSearchOpen && (
                <div
                  role="tablist"
                  aria-label="Carteira de alunos"
                  className="inline-flex p-1 rounded-full bg-background border border-border"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeStudentTab === 'my_students'}
                    onClick={() => setActiveStudentTab('my_students')}
                    className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      activeStudentTab === 'my_students'
                        ? 'bg-accent text-[#030407]'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Meus ({myStudents.length})
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeStudentTab === 'available'}
                    onClick={() => setActiveStudentTab('available')}
                    className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      activeStudentTab === 'available'
                        ? 'bg-accent text-[#030407]'
                        : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    Sem Personal ({availableStudents.length})
                  </button>
                </div>
              )}
            </div>

            {isSearchOpen && (
              <div className="pt-2 space-y-4 border-t border-border/70">
                <div className="relative">
                  <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar aluno por nome, e-mail ou telefone..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
                  />
                </div>

                {listToRender.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <Dumbbell className="w-8 h-8 text-text-secondary/50 mx-auto" />
                    <p className="text-sm font-semibold text-text-primary">
                      {activeStudentTab === 'my_students'
                        ? 'Nenhum aluno na sua carteira ainda'
                        : 'Nenhum aluno disponível sem personal'}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {activeStudentTab === 'my_students'
                        ? 'Clique em "Novo" para vincular ou cadastrar um aluno.'
                        : 'Todos os alunos ativos já possuem acompanhamento.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {listToRender.map((student) => {
                      const isBusy = busyStudentId === student.userId
                      const isExpanded = !!expandedIds[student.userId]
                      const isMine = student.trainerId === currentTrainerId
                      const scheduleLabel = formatScheduleLabel(
                        student.scheduleDays,
                        student.scheduleTime
                      )

                      return (
                        <div
                          key={student.userId}
                          className="rounded-2xl border border-border bg-background/60 overflow-hidden transition-colors hover:border-white/15"
                        >
                          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => toggleExpand(student.userId)}
                              className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                            >
                              <UserAvatar
                                avatarUrl={student.avatarUrl}
                                userName={student.name}
                                size="sm"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-sm truncate">
                                  {student.name}
                                </p>
                                <p className="text-xs text-text-secondary truncate">
                                  {student.workoutsCount} treinos • Último:{' '}
                                  {formatLastWorkout(student.lastWorkoutAt)}
                                </p>
                              </div>
                              <ChevronDown
                                className={`w-4 h-4 text-text-secondary shrink-0 transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180 text-accent' : ''
                                }`}
                              />
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {student.phone && (
                                <a
                                  href={`https://wa.me/${cleanPhoneForWhatsApp(student.phone)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-xl border border-border bg-surface text-emerald-400 hover:border-emerald-400/50 transition"
                                  title="Chamar no WhatsApp"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() => setEditingStudent(student)}
                                aria-label={`Editar ${student.name}`}
                                title="Editar"
                                className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => setDeletingStudent(student)}
                                  aria-label={`Excluir vínculo de ${student.name}`}
                                  title="Excluir da carteira"
                                  className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-red-400 hover:border-red-400/50 transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {isMine ? (
                                <Link
                                  href={`/${gymSlug}/trainer/students/${student.userId}`}
                                  className="px-3 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1"
                                >
                                  Ficha
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setClaimingStudent(student)}
                                  className="px-3 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer"
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <UserPlus className="w-3.5 h-3.5" />
                                  )}
                                  Assumir
                                </button>
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="px-4 pb-4 pt-3 border-t border-border bg-surface/50 text-xs text-text-secondary space-y-1.5">
                              <p className="flex items-center gap-2">
                                <CreditCard className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span>
                                  Plano:{' '}
                                  <strong className="text-text-primary">
                                    {student.planName || 'Sem plano vinculado'}
                                  </strong>
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <CalendarClock className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span>
                                  Dias e horário:{' '}
                                  <strong className="text-text-primary">
                                    {scheduleLabel || 'Não definido'}
                                  </strong>
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span>
                                  {student.email || 'E-mail não informado'}
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span>
                                  {student.phone || 'Telefone não informado'}
                                </span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Activity className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span>
                                  Total de treinos registrados:{' '}
                                  {student.workoutsCount} • Último treino:{' '}
                                  {formatLastWorkout(student.lastWorkoutAt)}
                                </span>
                              </p>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ABA 2: FICHAS EM LOTE */}
        {mainTab === 'batch_routines' && (
          <BatchRoutinesTab gymId={gymId} students={myStudents} />
        )}

        {/* ABA 3: PLANOS E HORÁRIOS */}
        {mainTab === 'schedules_plans' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-sm font-heading font-bold text-text-primary">
                  Planos e Grade de Horários
                </h2>
                <p className="text-xs text-text-secondary">
                  {currentTrainerPlans.length} plano(s) ativo(s) • {vacantCount}{' '}
                  horário(s) vago(s)
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(true)}
                className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
              >
                <Plus className="w-4 h-4" />
                Adicionar / Gerenciar
              </button>
            </div>

            <div className="space-y-2">
              {currentTrainerPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-text-primary truncate">
                      {plan.name}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {plan.days_per_week
                        ? `${plan.days_per_week}x/semana • `
                        : ''}
                      Ciclo {plan.billing_cycle_days} dias
                    </p>
                  </div>
                  <span className="font-bold text-accent shrink-0">
                    R$ {Number(plan.amount).toFixed(2).replace('.', ',')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Modal reutilizável de Novo Aluno */}
      <StudentIntakeModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        gymId={gymId}
        gymName={gymName}
        gymSlug={gymSlug}
        trainerId={currentTrainerId}
        availableStudents={availableStudents}
        gymPlans={currentGymPlans}
        trainerPlans={currentTrainerPlans}
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        showTrainerSection={true}
        onClaimExisting={(studentId) => applyTrainerClaim(studentId, true)}
        onStudentCreated={handleStudentCreated}
      />

      {/* Módulo plugável de Planos e Grade de Horários do Personal */}
      <TrainerSchedulePlansModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        gymId={gymId}
        gymName={gymName}
        trainerId={currentTrainerId}
        initialPlans={currentTrainerPlans}
        initialSlots={configuredSlots}
        initialDays={configuredDays}
        onUpdated={({ plans, slots, days }) => {
          setCurrentTrainerPlans(plans)
          setConfiguredSlots(slots)
          setConfiguredDays(days)
          refreshOccupiedSlots(slots)
        }}
      />

      {/* Modal modular de Edição (dados, plano do personal e horários) */}
      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        gymId={gymId}
        currentTrainerId={currentTrainerId}
        isCurrentlyMine={editingStudent?.trainerId === currentTrainerId}
        gymPlans={currentGymPlans}
        trainerPlans={currentTrainerPlans}
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        onToggleClaim={(studentId, claim) => applyTrainerClaim(studentId, claim)}
        onSaved={(updatedStudent) => {
          setStudents((prev) =>
            prev.map((s) =>
              s.userId === updatedStudent.userId ? updatedStudent : s
            )
          )
          refreshOccupiedSlots()
        }}
      />

      {/* Modal de Vínculo (dias da semana, horário na agenda e plano/mensalidade) */}
      <ClaimStudentModal
        student={claimingStudent}
        onClose={() => setClaimingStudent(null)}
        gymId={gymId}
        trainerId={currentTrainerId}
        trainerPlans={currentTrainerPlans}
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        onClaimed={(updatedStudent) => {
          setStudents((prev) =>
            prev.map((s) =>
              s.userId === updatedStudent.userId ? updatedStudent : s
            )
          )
          refreshOccupiedSlots()
        }}
      />

      {/* Modal de Confirmação de Exclusão / Desvínculo */}
      {deletingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          onClick={() => !deletingBusy && setDeletingStudent(null)}
        >
          <div
            className="w-full max-w-md rounded-[2rem] bg-surface border border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setDeletingStudent(null)}
                  disabled={deletingBusy}
                  className="p-1.5 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <h3 className="text-base font-heading font-bold text-text-primary">
                  Confirmar exclusão da carteira
                </h3>
                <p className="text-sm font-bold text-text-primary mt-1">
                  “{deletingStudent.name}”
                </p>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  O aluno deixará a sua carteira e voltará para a lista de disponíveis sem personal.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingStudent(null)}
                  disabled={deletingBusy}
                  className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deletingBusy}
                  className="px-4 py-2.5 rounded-full text-xs font-bold bg-red-500 hover:bg-red-600 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {deletingBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserMinus className="w-3.5 h-3.5" />
                  )}
                  Confirmar exclusão
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}