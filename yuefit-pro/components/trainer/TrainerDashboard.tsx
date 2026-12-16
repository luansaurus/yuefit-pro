'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Dumbbell,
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
import Header from '../Header'
import StudentIntakeModal from '@/components/students/StudentIntakeModal'
import type { GymPlanRow } from '@/components/students/GymPlanSelector'
import type { TrainerBillingPlanRow } from '@/components/students/TrainerPlanScheduleSelector'

export type TrainerStudentItem = {
  userId: string
  name: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  trainerId: string | null
  workoutsCount: number
  lastWorkoutAt: string | null
}

type TabId = 'my_students' | 'available'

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

const FALLBACK_TRAINER_PLANS: TrainerBillingPlanRow[] = [
  {
    id: 'pt-2x',
    name: 'Acompanhamento 2x / semana',
    amount: 0,
    billing_cycle_days: 30,
    days_per_week: 2,
    description: null,
  },
  {
    id: 'pt-3x',
    name: 'Acompanhamento 3x / semana',
    amount: 0,
    billing_cycle_days: 30,
    days_per_week: 3,
    description: null,
  },
  {
    id: 'pt-mensal',
    name: 'Consultoria / Personal Mensal',
    amount: 0,
    billing_cycle_days: 30,
    days_per_week: null,
    description: null,
  },
]

export default function TrainerDashboard({
  gymId,
  gymName,
  gymSlug,
  currentTrainerId,
  isAdmin,
  initialStudents,
  gymPlans = FALLBACK_GYM_PLANS,
  trainerPlans = FALLBACK_TRAINER_PLANS,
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

  const [activeTab, setActiveTab] = useState<TabId>('my_students')
  const [students, setStudents] = useState<TrainerStudentItem[]>(initialStudents)

  // Barra principal: "Novo" e "Pesquisar"
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})

  // Modal "Novo" compartilhado
  const [isNewModalOpen, setIsNewModalOpen] = useState(false)

  // Modal "Editar"
  const [editingStudent, setEditingStudent] = useState<TrainerStudentItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editClaimToMe, setEditClaimToMe] = useState(true)
  const [savingEdit, setSavingEdit] = useState(false)

  // Modal "Confirmar exclusão / desvínculo"
  const [deletingStudent, setDeletingStudent] = useState<TrainerStudentItem | null>(null)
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

  function toggleExpand(userId: string) {
    setExpandedIds((prev) => ({ ...prev, [userId]: !prev[userId] }))
  }

  async function applyTrainerClaim(studentId: string, claim: boolean): Promise<boolean> {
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
    setActiveTab('my_students')
    setIsSearchOpen(true)
  }

  function openEditModal(student: TrainerStudentItem) {
    setEditingStudent(student)
    setEditName(student.name)
    setEditPhone(student.phone || '')
    setEditClaimToMe(student.trainerId === currentTrainerId)
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingStudent || savingEdit) return

    setSavingEdit(true)

    const { error } = await supabase
      .from('users')
      .update({
        name: editName.trim() || editingStudent.name,
        phone: editPhone.trim() || null,
      })
      .eq('id', editingStudent.userId)

    if (error) {
      toast.error('Erro ao atualizar dados: ' + error.message)
      setSavingEdit(false)
      return
    }

    const currentlyMine = editingStudent.trainerId === currentTrainerId
    let nextTrainerId = editingStudent.trainerId

    if (editClaimToMe && !currentlyMine) {
      const ok = await applyTrainerClaim(editingStudent.userId, true)
      if (ok) nextTrainerId = currentTrainerId
    } else if (!editClaimToMe && currentlyMine) {
      const ok = await applyTrainerClaim(editingStudent.userId, false)
      if (ok) nextTrainerId = null
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.userId === editingStudent.userId
          ? {
              ...s,
              name: editName.trim() || s.name,
              phone: editPhone.trim() || null,
              trainerId: nextTrainerId,
            }
          : s
      )
    )

    toast.success('Informações do aluno atualizadas!')
    setSavingEdit(false)
    setEditingStudent(null)
  }

  async function handleConfirmDelete() {
    if (!deletingStudent || deletingBusy) return
    setDeletingBusy(true)

    const ok = await applyTrainerClaim(deletingStudent.userId, false)

    setDeletingBusy(false)
    if (ok) {
      setDeletingStudent(null)
    }
  }

  const listToRender = (
    activeTab === 'my_students' ? myStudents : availableStudents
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

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <Header />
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

        {/* Barra principal: apenas "Novo" e "Pesquisar" */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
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
                  aria-selected={activeTab === 'my_students'}
                  onClick={() => setActiveTab('my_students')}
                  className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    activeTab === 'my_students'
                      ? 'bg-accent text-[#030407]'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Meus ({myStudents.length})
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'available'}
                  onClick={() => setActiveTab('available')}
                  className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    activeTab === 'available'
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
                    {activeTab === 'my_students'
                      ? 'Nenhum aluno na sua carteira ainda'
                      : 'Nenhum aluno disponível sem personal'}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {activeTab === 'my_students'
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
                              onClick={() => openEditModal(student)}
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
                                onClick={() =>
                                  applyTrainerClaim(student.userId, true)
                                }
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
                              <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span>{student.email || 'E-mail não informado'}</span>
                            </p>
                            <p className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span>{student.phone || 'Telefone não informado'}</span>
                            </p>
                            <p className="flex items-center gap-2">
                              <Activity className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span>
                                Total de treinos registrados: {student.workoutsCount} •
                                Último treino: {formatLastWorkout(student.lastWorkoutAt)}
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
        gymPlans={gymPlans}
        trainerPlans={trainerPlans}
        showTrainerSection={true}
        onClaimExisting={(studentId) => applyTrainerClaim(studentId, true)}
        onStudentCreated={handleStudentCreated}
      />

      {/* Modal de Edição */}
      {editingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => !savingEdit && setEditingStudent(null)}
        >
          <div
            className="w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-background/50">
              <div>
                <h2 className="text-base font-heading font-bold text-text-primary">
                  Editar Aluno
                </h2>
                <p className="text-xs text-text-secondary truncate">
                  {editingStudent.email || editingStudent.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                disabled={savingEdit}
                className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Nome
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="(43)99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-background/50 text-xs text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={editClaimToMe}
                  onChange={(e) => setEditClaimToMe(e.target.checked)}
                  className="rounded accent-accent"
                />
                <span>Manter este aluno vinculado à minha carteira</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  disabled={savingEdit}
                  className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
                >
                  {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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