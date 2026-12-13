'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Dumbbell,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'
import FreeExerciseCard, {
  type FreeExercise,
  type FreeSet,
} from '@/components/workout/FreeExerciseCard'

const DURATION_PRESETS = ['30', '45', '60']

export default function FreeWorkoutPage() {
  const router = useRouter()
  const toast = useToast()
  const supabase = createClient()

  const [saving, setSaving] = useState(false)
  const [savingText, setSavingText] = useState('')
  const [customName, setCustomName] = useState('')
  const [durationMin, setDurationMin] = useState('45')
  const [isDuoMode, setIsDuoMode] = useState(false)
  const [exercises, setExercises] = useState<FreeExercise[]>([
    {
      id: crypto.randomUUID(),
      name: '',
      sets: [
        {
          id: crypto.randomUUID(),
          weight: '0',
          reps: '15',
          partnerWeight: '0',
          partnerReps: '15',
        },
      ],
    },
  ])

  const [dbExercises, setDbExercises] = useState<
    { id: string; name: string; muscle_group: string | null }[]
  >([])
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null)

  useEffect(() => {
    async function loadExercises() {
      const { data } = await supabase
        .from('exercises')
        .select('id, name, muscle_group')
        .order('name')
      if (data) setDbExercises(data)
    }
    loadExercises()
  }, [supabase])

  const addExercise = () => {
    setExercises((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        sets: [
          {
            id: crypto.randomUUID(),
            weight: '0',
            reps: '15',
            partnerWeight: '0',
            partnerReps: '15',
          },
        ],
      },
    ])
  }

  const removeExercise = (exId: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== exId))
  }

  const updateExerciseName = (exId: string, name: string) => {
    setExercises((prev) => prev.map((ex) => (ex.id === exId ? { ...ex, name } : ex)))
  }

  const addSet = (exId: string) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex
        const last = ex.sets[ex.sets.length - 1]
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: crypto.randomUUID(),
              weight: last?.weight || '0',
              reps: last?.reps || '15',
              partnerWeight: last?.partnerWeight || '0',
              partnerReps: last?.partnerReps || '15',
            },
          ],
        }
      })
    )
  }

  const removeSet = (exId: string, setId: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId && ex.sets.length > 1
          ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
          : ex
      )
    )
  }

  const updateSet = (exId: string, setId: string, field: keyof FreeSet, value: string) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId
          ? {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: value } : s)),
            }
          : ex
      )
    )
  }

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavingText('Salvando treino livre...')

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const minutes = Math.max(1, parseInt(durationMin, 10) || 30)
      const completedAt = new Date()
      const startedAt = new Date(completedAt.getTime() - minutes * 60000)

      const { data: session, error: sessionError } = await supabase
        .from('workout_sessions')
        .insert({
          user_id: user.id,
          workout_id: null,
          custom_name: customName.trim() || 'Treino Livre',
          started_at: startedAt.toISOString(),
          completed_at: completedAt.toISOString(),
        })
        .select('id')
        .single()

      if (sessionError || !session) throw sessionError || new Error('Erro ao criar sessão')

      const validExercises = exercises.filter((ex) => ex.name.trim() !== '')

      if (validExercises.length > 0) {
        const { data: ensuredExercises, error: ensureError } = await supabase.rpc(
          'ensure_exercises',
          {
            p_names: validExercises.map((ex) => ex.name.trim()),
          }
        )

        if (ensureError) throw ensureError

        const exerciseIdMap = new Map<string, string>()
        ;(ensuredExercises || []).forEach(
          (row: { exercise_id: string; exercise_name: string }) => {
            exerciseIdMap.set(row.exercise_name.trim().toLowerCase(), row.exercise_id)
          }
        )

        const logRows: {
          session_id: string
          exercise_id: string
          set_number: number
          weight: number
          reps: number
          is_partner: boolean
        }[] = []

        for (const ex of validExercises) {
          const exerciseId = exerciseIdMap.get(ex.name.trim().toLowerCase())
          if (!exerciseId) continue

          for (let i = 0; i < ex.sets.length; i++) {
            const s = ex.sets[i]
            logRows.push({
              session_id: session.id,
              exercise_id: exerciseId,
              set_number: i + 1,
              weight: parseFloat(s.weight) || 0,
              reps: parseInt(s.reps, 10) || 0,
              is_partner: false,
            })

            if (isDuoMode) {
              logRows.push({
                session_id: session.id,
                exercise_id: exerciseId,
                set_number: i + 1,
                weight: parseFloat(s.partnerWeight) || 0,
                reps: parseInt(s.partnerReps, 10) || 0,
                is_partner: true,
              })
            }
          }
        }

        if (logRows.length > 0) {
          const { error: logsError } = await supabase.from('workout_logs').insert(logRows)
          if (logsError) throw logsError
        }
      }

      setSavingText('Treino salvo! Voltando ao início...')
      router.push('/')
      router.refresh()
    } catch (err: any) {
      toast.error('Erro ao salvar treino livre: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      
      <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary hover:border-white/15 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Início
          </Link>

          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-text-secondary flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Treino Livre
          </span>

          <button
            type="button"
            onClick={() => setIsDuoMode(!isDuoMode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all active:scale-95 cursor-pointer ${
              isDuoMode
                ? 'bg-secondary border-white/15 text-white'
                : 'bg-surface border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            <Users className={`w-3.5 h-3.5 ${isDuoMode ? 'text-accent' : ''}`} />
            Dupla
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-5 mt-6 relative z-10">
        <div className="mb-6 animate-fade-in-up">
          <h1 className="font-display-dramatic text-4xl text-text-primary">
            Registrar Atividade
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Treino fora da ficha, corrida, caminhada ou sessão rápida.
          </p>
        </div>

        <form onSubmit={handleFinish} className="space-y-6 animate-fade-in-up delay-100">
          {/* Nome + Duração */}
          <div className="rounded-[2rem] bg-surface border border-border p-5 space-y-5">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary block mb-2">
                Nome da Atividade
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ex: Corrida no parque, Abdominais em casa..."
                className="w-full px-4 py-3 bg-background border border-border rounded-2xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-accent" />
                  Duração aproximada
                </span>

                <div className="relative w-24">
                  <input
                    type="number"
                    min="1"
                    required
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    className="w-full px-3 py-2 pr-9 bg-background border border-border rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-text-secondary">
                    min
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {DURATION_PRESETS.map((preset) => {
                  const active = durationMin === preset
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDurationMin(preset)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-secondary text-white border-white/15'
                          : 'bg-background border-border text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      <span className="metric-numeral">{preset}</span> min
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Lista de Exercícios */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-accent" />
                Exercícios (Opcional)
              </h2>
              <span className="text-xs font-semibold text-text-secondary">
                {exercises.length} {exercises.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

            {exercises.map((ex, idx) => (
              <FreeExerciseCard
                key={ex.id}
                exercise={ex}
                index={idx}
                isDuoMode={isDuoMode}
                isSearchActive={activeSearchId === ex.id}
                dbExercises={dbExercises}
                onFocusSearch={() => setActiveSearchId(ex.id)}
                onBlurSearch={() => setTimeout(() => setActiveSearchId(null), 200)}
                onUpdateName={(name) => updateExerciseName(ex.id, name)}
                onRemoveExercise={() => removeExercise(ex.id)}
                onAddSet={() => addSet(ex.id)}
                onRemoveSet={(setId) => removeSet(ex.id, setId)}
                onUpdateSet={(setId, field, value) => updateSet(ex.id, setId, field, value)}
              />
            ))}

            <button
              type="button"
              onClick={addExercise}
              className="w-full py-3.5 rounded-full border border-dashed border-border text-xs font-bold text-text-secondary hover:border-accent/50 hover:text-accent hover:bg-accent/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar Exercício
            </button>
          </div>

          {/* Botão fixo inferior */}
          <div className="fixed bottom-0 inset-x-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-background/90 backdrop-blur-xl border-t border-border z-30">
            <div className="max-w-xl mx-auto">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 px-6 bg-accent text-[#030407] rounded-full font-black text-base flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                Salvar Treino Livre
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}