'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Loader2,
  MessageCircle,
  Pencil,
  Percent,
  Ruler,
  Scale,
  Sparkles,
  StickyNote,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { WEEK_DAYS_SHORT } from '@/lib/constants'
import UserAvatar from '@/components/UserAvatar'
import WorkoutCalendar, { type CalendarSession } from '@/components/WorkoutCalendar'
import WeightChart from '@/components/WeightChart'
import AddAssessmentButton, { type AssessmentRow } from './AddAssessmentButton'
import StudentFinancialTab, { type InvoiceRow } from './StudentFinancialTab'
import StudentContractsSection, { type ContractRow } from './StudentContractsSection'
import ReplicateRoutineModal from './ReplicateRoutineModal'
import Header from '../Header'

type StudentInfo = {
  id: string
  name: string
  email: string
  phone: string | null
  avatarUrl: string | null
  currentWeight: number | null
  heightCm: number | null
  bodyFat: number | null
}

export type WorkoutExerciseRow = {
  id: string
  target_sets: number
  target_reps: string
  technique: string | null
  sort_order: number
  notes: string | null
  exercises: {
    name: string
    muscle_group: string | null
  } | null
}

export type WorkoutRow = {
  id: string
  routine_id: string
  name: string
  is_duo: boolean | null
  target_days: number[] | null
  created_at: string
  workout_exercises?: WorkoutExerciseRow[]
}

export type RoutineWithWorkouts = {
  id: string
  name: string
  is_active: boolean
  created_at: string
  workouts: WorkoutRow[]
}

type TabId = 'workouts' | 'frequency' | 'evolution' | 'financial'

const TABS: { id: TabId; label: string; icon: typeof Dumbbell }[] = [
  { id: 'workouts', label: 'Treinos', icon: Dumbbell },
  { id: 'frequency', label: 'Frequência', icon: CalendarDays },
  { id: 'evolution', label: 'Evolução', icon: TrendingUp },
  { id: 'financial', label: 'Financeiro', icon: Wallet },
]

export default function StudentDetailView({
  gymId,
  gymSlug,
  gymName,
  trainerId,
  student,
  initialRoutines,
  initialAssessments = [],
  initialInvoices = [],
  initialContracts = [],
  sessions,
  chartData,
}: {
  gymId?: string
  gymSlug: string
  gymName?: string
  trainerId?: string
  student: StudentInfo
  initialRoutines: RoutineWithWorkouts[]
  initialAssessments?: AssessmentRow[]
  initialInvoices?: InvoiceRow[]
  initialContracts?: ContractRow[]
  sessions: CalendarSession[]
  chartData: { date: string; weight: number }[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('workouts')
  const [routines, setRoutines] = useState<RoutineWithWorkouts[]>(initialRoutines)
  const [assessments, setAssessments] = useState<AssessmentRow[]>(initialAssessments)
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [routineToReplicate, setRoutineToReplicate] =
    useState<RoutineWithWorkouts | null>(null)

  const liveChartData =
    assessments.length > 0
      ? assessments.map((m) => ({
          date: m.recorded_at
            ? new Date(m.recorded_at).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
              })
            : '--',
          weight: Number(m.weight_kg),
        }))
      : chartData

  const latestAssessment =
    assessments.length > 0 ? assessments[assessments.length - 1] : null

  const displayWeight = latestAssessment
    ? Number(latestAssessment.weight_kg)
    : student.currentWeight
  const displayHeight = latestAssessment?.height_cm ?? student.heightCm
  const displayBodyFat =
    latestAssessment?.body_fat_percentage !== null &&
    latestAssessment?.body_fat_percentage !== undefined
      ? Number(latestAssessment.body_fat_percentage)
      : student.bodyFat

  async function handleDeleteRoutine(routineId: string) {
    setDeletingId(routineId)
    const { error } = await supabase.from('routines').delete().eq('id', routineId)
    setDeletingId(null)

    if (error) {
      toast.error('Erro ao excluir rotina.')
      return
    }

    setRoutines((prev) => prev.filter((r) => r.id !== routineId))
    toast.success('Ficha removida.')
  }

  async function handleDeleteWorkout(routineId: string, workoutId: string) {
    setDeletingId(workoutId)
    const { error } = await supabase.from('workouts').delete().eq('id', workoutId)
    setDeletingId(null)

    if (error) {
      toast.error('Erro ao excluir treino.')
      return
    }

    setRoutines((prev) =>
      prev.map((r) =>
        r.id === routineId
          ? { ...r, workouts: r.workouts.filter((w) => w.id !== workoutId) }
          : r
      )
    )
    if (expandedWorkoutId === workoutId) setExpandedWorkoutId(null)
    toast.success('Treino removido.')
  }

  function cleanPhoneForWhatsApp(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return digits.startsWith('55') ? digits : `55${digits}`
  }

  function formatTargetDays(days: number[] | null) {
    if (!days || days.length === 0) return null
    return days
      .map((d) => WEEK_DAYS_SHORT.find((wd) => wd.value === Number(d))?.label)
      .filter(Boolean)
  }

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background text-text-primary">
      <Header />
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Topo */}
        <div className="flex items-center justify-between">
          <Link
            href={`/${gymSlug}/trainer`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Meus Alunos
          </Link>

          {student.phone && (
            <a
              href={`https://wa.me/${cleanPhoneForWhatsApp(student.phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          )}
        </div>

        {/* Hero Card do Aluno */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center gap-4">
              <UserAvatar
                avatarUrl={student.avatarUrl}
                userName={student.name}
                size="lg"
              />
              <div className="min-w-0">
                <span className="inline-block text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  Ficha do Aluno
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  {student.name}
                </h1>
                <p className="text-xs text-white/70 mt-1 truncate">{student.email}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-accent" />
                Peso Atual
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {displayWeight !== null ? `${displayWeight} kg` : '--'}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Treinos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {sessions.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-accent" />
                Altura
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {displayHeight !== null ? `${displayHeight} cm` : '--'}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-accent" />
                Gordura
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {displayBodyFat !== null ? `${displayBodyFat}%` : '--'}
              </span>
            </div>
          </div>
        </section>

        {/* Abas em Pílulas */}
        <div
          role="tablist"
          aria-label="Seções do aluno"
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

        {/* ABA 1: ROTINAS E TREINOS */}
        {activeTab === 'workouts' && (
          <div className="space-y-5 animate-fade-in-up">
            {/* Montar Ficha Completa (manualmente ou com IA) */}
            <Link
              href={`/${gymSlug}/trainer/students/${student.id}/routines/new`}
              className="w-full p-4 rounded-[2rem] border border-dashed border-accent/40 bg-surface hover:border-accent transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-secondary text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="font-heading font-bold text-sm text-text-primary">
                    Montar Ficha Completa (manualmente ou com IA)
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Importe foto/PDF ou monte treinos, exercícios, séries e técnicas
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shrink-0 shadow-neon">
                Nova Ficha
              </span>
            </Link>

            {/* Lista de Rotinas */}
            {routines.length === 0 ? (
              <section className="rounded-[2rem] bg-surface border border-border p-8 text-center space-y-1">
                <Dumbbell className="w-8 h-8 text-text-secondary/40 mx-auto" />
                <p className="text-sm font-semibold text-text-primary">
                  Nenhuma ficha cadastrada
                </p>
                <p className="text-xs text-text-secondary">
                  Clique em &quot;Nova Ficha&quot; acima para montar ou importar um treino com IA.
                </p>
              </section>
            ) : (
              routines.map((routine) => {
                const sortedWorkouts = [...routine.workouts].sort(
                  (a, b) =>
                    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                )

                return (
                  <section
                    key={routine.id}
                    className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-heading font-bold truncate">
                            {routine.name}
                          </h3>
                          {routine.is_active && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent/15 text-accent">
                              Ativa
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5">
                          {sortedWorkouts.length}{' '}
                          {sortedWorkouts.length === 1 ? 'treino' : 'treinos'} • Clique em um treino para ver os exercícios
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {gymId && (
                          <button
                            type="button"
                            onClick={() => setRoutineToReplicate(routine)}
                            className="p-2 rounded-lg text-text-secondary hover:text-accent hover:bg-accent/10 transition cursor-pointer shrink-0"
                            title="Replicar ficha para outros alunos"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        )}

                        <Link
                          href={`/${gymSlug}/trainer/students/${student.id}/routines/${routine.id}/edit`}
                          className="p-2 rounded-lg text-text-secondary hover:text-accent hover:bg-accent/10 transition shrink-0"
                          title="Editar ficha completa e exercícios"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>

                        <button
                          type="button"
                          disabled={deletingId === routine.id}
                          onClick={() => handleDeleteRoutine(routine.id)}
                          className="p-2 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                          title="Excluir ficha"
                        >
                          {deletingId === routine.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Treinos expansíveis */}
                    <div className="space-y-2.5">
                      {sortedWorkouts.map((w) => {
                        const isExpanded = expandedWorkoutId === w.id
                        const exercises = [...(w.workout_exercises || [])].sort(
                          (a, b) => a.sort_order - b.sort_order
                        )
                        const dayLabels = formatTargetDays(w.target_days)

                        return (
                          <div
                            key={w.id}
                            className={`rounded-2xl border transition overflow-hidden ${
                              isExpanded
                                ? 'border-accent/50 bg-background/90'
                                : 'border-border bg-background/60 hover:border-white/20'
                            }`}
                          >
                            {/* Cabeçalho clicável do Treino */}
                            <div className="p-3.5 flex items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedWorkoutId(isExpanded ? null : w.id)
                                }
                                className="flex-1 flex items-center justify-between gap-3 min-w-0 text-left cursor-pointer group"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-8 h-8 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
                                    <Dumbbell className="w-4 h-4" />
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold truncate group-hover:text-accent transition">
                                      {w.name}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                      <span className="text-[11px] text-text-secondary">
                                        {exercises.length}{' '}
                                        {exercises.length === 1 ? 'exercício' : 'exercícios'}
                                      </span>

                                      {dayLabels && dayLabels.length > 0 && (
                                        <span className="text-[10px] font-bold text-accent/90 bg-accent/10 px-1.5 py-0.5 rounded-md">
                                          {dayLabels.join(' • ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4 text-accent shrink-0" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-text-secondary shrink-0" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={deletingId === w.id}
                                onClick={() => handleDeleteWorkout(routine.id, w.id)}
                                className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                                title="Excluir treino"
                              >
                                {deletingId === w.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            {/* Lista de exercícios expandida */}
                            {isExpanded && (
                              <div className="px-3.5 pb-3.5 pt-2 border-t border-border/60 space-y-2 animate-fade-in-up">
                                {exercises.length === 0 ? (
                                  <p className="text-xs text-text-secondary text-center py-3">
                                    Nenhum exercício cadastrado neste treino.
                                  </p>
                                ) : (
                                  exercises.map((ex, idx) => (
                                    <div
                                      key={ex.id}
                                      className="p-3 rounded-xl bg-surface/80 border border-border/70 flex flex-col gap-1.5"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <p className="text-xs sm:text-sm font-semibold text-text-primary leading-snug">
                                            <span className="text-text-secondary mr-1.5 font-mono text-[11px]">
                                              {idx + 1}.
                                            </span>
                                            {ex.exercises?.name || 'Exercício'}
                                          </p>
                                          {ex.exercises?.muscle_group && (
                                            <p className="text-[10px] text-text-secondary uppercase tracking-wider mt-0.5">
                                              {ex.exercises.muscle_group}
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <span className="px-2 py-0.5 rounded-lg bg-accent/15 text-accent text-[11px] font-bold">
                                            {ex.target_sets} × {ex.target_reps}
                                          </span>
                                          {ex.technique && ex.technique !== 'Padrão' && (
                                            <span className="px-2 py-0.5 rounded-lg bg-secondary/40 text-white text-[10px] font-bold">
                                              {ex.technique}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {ex.notes && (
                                        <p className="text-[11px] text-text-secondary flex items-start gap-1.5 pt-1 border-t border-border/40">
                                          <StickyNote className="w-3 h-3 text-accent shrink-0 mt-0.5" />
                                          <span>{ex.notes}</span>
                                        </p>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </section>
                )
              })
            )}
          </div>
        )}

        {/* ABA 2: FREQUÊNCIA */}
        {activeTab === 'frequency' && (
          <div className="animate-fade-in-up">
            <WorkoutCalendar sessions={sessions} title="Frequência do aluno" />
          </div>
        )}

        {/* ABA 3: EVOLUÇÃO CORPORAL */}
        {activeTab === 'evolution' && (
          <div className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 flex flex-col animate-fade-in-up">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  Evolução de Peso
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Registre novas avaliações físicas completas do aluno
                </p>
              </div>
              <AddAssessmentButton
                userId={student.id}
                trainerId={trainerId}
                onCreated={(row) => setAssessments((prev) => [...prev, row])}
              />
            </div>

            <div className="h-[260px] w-full">
              <WeightChart data={liveChartData} />
            </div>

            {/* Histórico de Avaliações Físicas */}
            {assessments.length > 0 && (
              <div className="mt-6 pt-5 border-t border-border space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Histórico de Avaliações ({assessments.length})
                </h3>

                <div className="space-y-2.5">
                  {[...assessments].reverse().map((a) => {
                    const measures = [
                      a.lean_mass_kg && `Massa Magra: ${a.lean_mass_kg}kg`,
                      a.body_fat_percentage && `Gordura: ${a.body_fat_percentage}%`,
                      a.chest_cm && `Peito: ${a.chest_cm}cm`,
                      a.waist_cm && `Cintura: ${a.waist_cm}cm`,
                      a.abdomen_cm && `Abdômen: ${a.abdomen_cm}cm`,
                      a.hip_cm && `Quadril: ${a.hip_cm}cm`,
                      a.arm_right_cm && `Braço D: ${a.arm_right_cm}cm`,
                      a.arm_left_cm && `Braço E: ${a.arm_left_cm}cm`,
                      a.thigh_right_cm && `Coxa D: ${a.thigh_right_cm}cm`,
                      a.thigh_left_cm && `Coxa E: ${a.thigh_left_cm}cm`,
                      a.calf_right_cm && `Pant. D: ${a.calf_right_cm}cm`,
                      a.calf_left_cm && `Pant. E: ${a.calf_left_cm}cm`,
                    ].filter(Boolean)

                    return (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-text-primary">
                            {Number(a.weight_kg)} kg
                          </span>
                          <span className="text-[11px] text-text-secondary">
                            {new Date(a.recorded_at).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        {measures.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {measures.map((m) => (
                              <span
                                key={m as string}
                                className="px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}

                        {a.notes && (
                          <p className="text-xs text-text-secondary pt-1 border-t border-border/40">
                            {a.notes}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ABA 4: FINANCEIRO */}
        {activeTab === 'financial' && (
          <div className="space-y-5">
            <StudentFinancialTab
              gymId={gymId}
              trainerId={trainerId}
              studentId={student.id}
              studentName={student.name}
              studentPhone={student.phone}
              initialInvoices={initialInvoices}
            />
            <StudentContractsSection
              gymId={gymId}
              gymSlug={gymSlug}
              gymName={gymName}
              trainerId={trainerId}
              studentId={student.id}
              studentName={student.name}
              studentEmail={student.email}
              studentPhone={student.phone}
              initialContracts={initialContracts}
            />
          </div>
        )}
      </main>

      <ReplicateRoutineModal
        isOpen={Boolean(routineToReplicate)}
        onClose={() => setRoutineToReplicate(null)}
        gymId={gymId}
        currentStudentId={student.id}
        routine={routineToReplicate}
      />
    </div>
  )
}