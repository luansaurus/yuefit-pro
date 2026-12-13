'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Dumbbell,
  FolderPlus,
  Loader2,
  MessageCircle,
  Percent,
  Plus,
  Ruler,
  Scale,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import UserAvatar from '@/components/UserAvatar'
import WorkoutCalendar, { type CalendarSession } from '@/components/WorkoutCalendar'
import WeightChart from '@/components/WeightChart'
import AddMeasurementButton from '@/components/AddMeasurementButton'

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

export type WorkoutRow = {
  id: string
  routine_id: string
  name: string
  is_duo: boolean | null
  target_days: string[] | null
  created_at: string
}

export type RoutineWithWorkouts = {
  id: string
  name: string
  is_active: boolean
  created_at: string
  workouts: WorkoutRow[]
}

type TabId = 'workouts' | 'frequency' | 'evolution'

const TABS: { id: TabId; label: string; icon: typeof Dumbbell }[] = [
  { id: 'workouts', label: 'Treinos', icon: Dumbbell },
  { id: 'frequency', label: 'Frequência', icon: CalendarDays },
  { id: 'evolution', label: 'Evolução', icon: TrendingUp },
]

export default function StudentDetailView({
  gymId,
  gymSlug,
  trainerId,
  student,
  initialRoutines,
  sessions,
  chartData,
}: {
  gymId: string
  gymSlug: string
  trainerId: string
  student: StudentInfo
  initialRoutines: RoutineWithWorkouts[]
  sessions: CalendarSession[]
  chartData: { date: string; weight: number }[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('workouts')
  const [routines, setRoutines] = useState<RoutineWithWorkouts[]>(initialRoutines)

  // Nova rotina
  const [newRoutineName, setNewRoutineName] = useState('')
  const [creatingRoutine, setCreatingRoutine] = useState(false)

  // Novo treino dentro de uma rotina específica
  const [workoutNames, setWorkoutNames] = useState<Record<string, string>>({})
  const [creatingWorkoutFor, setCreatingWorkoutFor] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleCreateRoutine(e: React.FormEvent) {
    e.preventDefault()
    if (!newRoutineName.trim()) return

    setCreatingRoutine(true)
    const { data, error } = await supabase
      .from('routines')
      .insert({
        gym_id: gymId,
        user_id: student.id,
        created_by: trainerId,
        name: newRoutineName.trim(),
        is_active: true,
        is_template: false,
      })
      .select('id, name, is_active, created_at')
      .single()

    setCreatingRoutine(false)

    if (error || !data) {
      toast.error(`Erro ao criar rotina: ${error?.message || ''}`)
      return
    }

    setRoutines((prev) => [{ ...data, workouts: [] }, ...prev])
    setNewRoutineName('')
    toast.success(`Rotina "${data.name}" criada!`)
  }

  async function handleDeleteRoutine(routineId: string) {
    setDeletingId(routineId)
    const { error } = await supabase.from('routines').delete().eq('id', routineId)
    setDeletingId(null)

    if (error) {
      toast.error('Erro ao excluir rotina.')
      return
    }

    setRoutines((prev) => prev.filter((r) => r.id !== routineId))
    toast.success('Rotina removida.')
  }

  async function handleCreateWorkout(e: React.FormEvent, routineId: string) {
    e.preventDefault()
    const name = (workoutNames[routineId] || '').trim()
    if (!name) return

    setCreatingWorkoutFor(routineId)
    const { data, error } = await supabase
      .from('workouts')
      .insert({
        routine_id: routineId,
        name,
        is_duo: false,
      })
      .select('id, routine_id, name, is_duo, target_days, created_at')
      .single()

    setCreatingWorkoutFor(null)

    if (error || !data) {
      toast.error(`Erro ao criar treino: ${error?.message || ''}`)
      return
    }

    setRoutines((prev) =>
      prev.map((r) =>
        r.id === routineId ? { ...r, workouts: [...r.workouts, data] } : r
      )
    )
    setWorkoutNames((prev) => ({ ...prev, [routineId]: '' }))
    toast.success(`Treino "${data.name}" adicionado!`)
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
    toast.success('Treino removido.')
  }

  function cleanPhoneForWhatsApp(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return digits.startsWith('55') ? digits : `55${digits}`
  }

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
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
                {student.currentWeight !== null ? `${student.currentWeight} kg` : '--'}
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
                {student.heightCm !== null ? `${student.heightCm} cm` : '--'}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-accent" />
                Gordura
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {student.bodyFat !== null ? `${student.bodyFat}%` : '--'}
              </span>
            </div>
          </div>
        </section>

        {/* Abas em Pílulas */}
        <div
          role="tablist"
          aria-label="Seções do aluno"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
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
            {/* Criar Nova Rotina */}
            <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-accent" />
                Nova Rotina para {student.name.split(' ')[0]}
              </h2>

              <form onSubmit={handleCreateRoutine} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newRoutineName}
                  onChange={(e) => setNewRoutineName(e.target.value)}
                  placeholder="Ex: Hipertrofia ABC • Dezembro"
                  className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={creatingRoutine}
                  className="px-4 py-2.5 rounded-xl bg-accent text-[#030407] font-bold text-xs flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {creatingRoutine ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Criar
                </button>
              </form>
            </section>

            {/* Lista de Rotinas */}
            {routines.length === 0 ? (
              <section className="rounded-[2rem] bg-surface border border-border p-8 text-center">
                <p className="text-xs text-text-secondary">
                  Nenhuma rotina criada para este aluno ainda.
                </p>
              </section>
            ) : (
              routines.map((routine) => (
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
                      <p className="text-xs text-text-secondary">
                        {routine.workouts.length} treino(s)
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={deletingId === routine.id}
                      onClick={() => handleDeleteRoutine(routine.id)}
                      className="p-2 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                      title="Excluir rotina"
                    >
                      {deletingId === routine.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Treinos da Rotina */}
                  <div className="space-y-2">
                    {routine.workouts.map((w) => (
                      <div
                        key={w.id}
                        className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Dumbbell className="w-4 h-4 text-accent shrink-0" />
                          <span className="text-sm font-semibold truncate">{w.name}</span>
                        </div>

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
                    ))}
                  </div>

                  {/* Adicionar treino nesta rotina */}
                  <form
                    onSubmit={(e) => handleCreateWorkout(e, routine.id)}
                    className="flex gap-2 pt-2 border-t border-border/60"
                  >
                    <input
                      type="text"
                      value={workoutNames[routine.id] || ''}
                      onChange={(e) =>
                        setWorkoutNames((prev) => ({
                          ...prev,
                          [routine.id]: e.target.value,
                        }))
                      }
                      placeholder="Adicionar treino (ex: Treino A — Peito)"
                      className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                    />
                    <button
                      type="submit"
                      disabled={creatingWorkoutFor === routine.id}
                      className="px-3.5 py-2 rounded-xl border border-accent/40 bg-accent/15 text-accent font-bold text-xs flex items-center gap-1 hover:bg-accent/25 transition disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {creatingWorkoutFor === routine.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      Treino
                    </button>
                  </form>
                </section>
              ))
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
                  Registre novas avaliações físicas do aluno
                </p>
              </div>
              <AddMeasurementButton userId={student.id} />
            </div>

            <div className="h-[260px] w-full">
              <WeightChart data={chartData} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}