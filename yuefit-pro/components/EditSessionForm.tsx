'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Calendar,
  Dumbbell,
  HeartPulse,
  Loader2,
  Save,
  Trash2,
  Users,
} from 'lucide-react'
import PageSkeleton from '@/components/ui/PageSkeleton'
import { CARDIO_OPTIONS } from '@/lib/constants'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'

type EditableLog = {
  id: string
  exercise_id: string
  exercise_name: string
  set_number: number
  weight: string
  reps: string
  is_partner: boolean
}

export default function EditSessionForm({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const toast = useToast()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [workoutName, setWorkoutName] = useState('Treino')
  const [startedAt, setStartedAt] = useState('')
  const [isSessionOwner, setIsSessionOwner] = useState(true)
  const [logs, setLogs] = useState<EditableLog[]>([])
  const [deletedLogIds, setDeletedLogIds] = useState<string[]>([])

  const [hasCardio, setHasCardio] = useState(false)
  const [cardioType, setCardioType] = useState('')
  const [cardioMinutes, setCardioMinutes] = useState('')
  const [cardioDistance, setCardioDistance] = useState('')

  useEffect(() => {
    async function loadSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data, error } = await supabase
        .from('workout_sessions')
        .select(`
          id,
          user_id,
          custom_name,
          started_at,
          cardio_type,
          cardio_minutes,
          cardio_distance,
          workouts ( name ),
          workout_logs (
            id,
            exercise_id,
            set_number,
            weight,
            reps,
            is_partner,
            exercises ( name )
          )
        `)
        .eq('id', sessionId)
        .single()

      if (error || !data) {
        router.push('/history')
        return
      }

      const workoutObj: any = Array.isArray(data.workouts) ? data.workouts[0] : data.workouts
      setWorkoutName(data.custom_name || workoutObj?.name || 'Treino Livre')
      setStartedAt(data.started_at || '')
      setIsSessionOwner(data.user_id === user.id)

      if (data.cardio_type || data.cardio_minutes || data.cardio_distance) {
        setHasCardio(true)
        setCardioType(data.cardio_type || '')
        setCardioMinutes(data.cardio_minutes ? String(data.cardio_minutes) : '')
        setCardioDistance(data.cardio_distance ? String(data.cardio_distance) : '')
      }

      const formattedLogs: EditableLog[] = (data.workout_logs || [])
        .map((log: any) => ({
          id: log.id,
          exercise_id: log.exercise_id,
          exercise_name: log.exercises?.name || 'Exercício',
          set_number: log.set_number,
          weight: String(log.weight ?? ''),
          reps: String(log.reps ?? ''),
          is_partner: !!log.is_partner,
        }))
        .sort((a: EditableLog, b: EditableLog) => a.set_number - b.set_number)

      setLogs(formattedLogs)
      setLoading(false)
    }

    loadSession()
  }, [sessionId, supabase, router])

  const updateLogField = (logId: string, field: 'weight' | 'reps', value: string) => {
    setLogs((prev) =>
      prev.map((log) => (log.id === logId ? { ...log, [field]: value } : log))
    )
  }

  const removeLog = (logId: string) => {
    setLogs((prev) => prev.filter((log) => log.id !== logId))
    setDeletedLogIds((prev) => [...prev, logId])
  }

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      if (deletedLogIds.length > 0) {
        const { error: deleteError } = await supabase
          .from('workout_logs')
          .delete()
          .in('id', deletedLogIds)
        if (deleteError) throw deleteError
      }

      const validRows = logs
        .filter((log) => log.weight !== '' && log.reps !== '')
        .map((log) => ({
          id: log.id,
          session_id: sessionId,
          exercise_id: log.exercise_id,
          set_number: log.set_number,
          weight: parseFloat(log.weight),
          reps: parseInt(log.reps, 10),
          is_partner: log.is_partner,
        }))

      if (validRows.length > 0) {
        const { error: upsertError } = await supabase
          .from('workout_logs')
          .upsert(validRows, { onConflict: 'id' })
        if (upsertError) throw upsertError
      }

      const parsedMinutes = parseInt(cardioMinutes, 10)
      const parsedDistance = parseFloat(cardioDistance.replace(',', '.'))

      const cardioPayload =
        hasCardio && cardioType.trim() && parsedMinutes > 0
          ? {
              cardio_type: cardioType.trim(),
              cardio_minutes: parsedMinutes,
              cardio_distance:
                !Number.isNaN(parsedDistance) && parsedDistance > 0 ? parsedDistance : null,
            }
          : {
              cardio_type: null,
              cardio_minutes: null,
              cardio_distance: null,
            }

      const { error: sessionError } = await supabase
        .from('workout_sessions')
        .update(cardioPayload)
        .eq('id', sessionId)
      if (sessionError) throw sessionError

      router.replace('/history')
      router.refresh()
    } catch (err: any) {
      toast.error('Erro ao salvar alterações: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <PageSkeleton variant="form" />

  const groupedExercises = logs.reduce((acc, log) => {
    if (!acc[log.exercise_id]) {
      acc[log.exercise_id] = { name: log.exercise_name, items: [] }
    }
    acc[log.exercise_id].items.push(log)
    return acc
  }, {} as Record<string, { name: string; items: EditableLog[] }>)

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative overflow-hidden">
      <header className="h-18 bg-background/85 backdrop-blur-xl border-b border-border sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-5 h-full flex items-center gap-3">
          <Link
            href="/history"
            aria-label="Voltar ao histórico"
            className="p-2 rounded-full bg-surface border border-border text-text-secondary hover:text-text-primary hover:border-white/15 active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-secondary">
              Editar Sessão
            </p>
            <h1 className="font-heading font-bold text-base sm:text-lg text-text-primary truncate">
              {workoutName}
            </h1>
            {startedAt && (
              <p className="text-[11px] text-text-secondary flex items-center gap-1">
                <Calendar className="w-3 h-3 text-accent shrink-0" />
                {new Date(startedAt).toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-5 mt-6 relative z-10">
        <form onSubmit={handleSaveChanges} className="space-y-4">
          {Object.entries(groupedExercises).map(([exId, group]) => (
            <div
              key={exId}
              className="rounded-[1.75rem] bg-surface border border-border overflow-hidden"
            >
              <div className="px-4 py-3 bg-background/50 border-b border-border flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-accent shrink-0" />
                <h2 className="font-heading font-bold text-sm sm:text-base text-text-primary">
                  {group.name}
                </h2>
              </div>

              <div className="p-4 space-y-2.5">
                {group.items.map((log) => {
                  const isMyLog = isSessionOwner ? !log.is_partner : log.is_partner

                  return (
                    <div
                      key={log.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-2xl border ${
                        isMyLog
                          ? 'bg-background/70 border-border'
                          : 'bg-secondary/20 border-secondary/40'
                      }`}
                    >
                      <div className="w-16 shrink-0 flex flex-col items-center">
                        <span className="metric-numeral text-[11px] font-bold text-text-secondary">
                          {log.set_number}ª Série
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 mt-0.5 ${
                            isMyLog ? 'text-text-secondary' : 'text-accent'
                          }`}
                        >
                          {!isMyLog && <Users className="w-2.5 h-2.5" />}
                          {isMyLog ? 'Você' : 'Dupla'}
                        </span>
                      </div>

                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="number"
                          step="0.5"
                          required
                          value={log.weight}
                          onChange={(e) => updateLogField(log.id, 'weight', e.target.value)}
                          placeholder="Kg"
                          className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
                        />
                        <span className="text-text-secondary/40 text-xs">✕</span>
                        <input
                          type="number"
                          required
                          value={log.reps}
                          onChange={(e) => updateLogField(log.id, 'reps', e.target.value)}
                          placeholder="Reps"
                          className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-center metric-numeral text-sm text-text-primary focus:border-accent outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeLog(log.id)}
                        className="p-2 rounded-full text-text-secondary/60 hover:text-red-400 hover:bg-red-500/10 transition-colors active:scale-95 cursor-pointer"
                        title="Remover série"
                        aria-label="Remover série"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {/* Cardio da Sessão */}
          <div
            className={`rounded-[1.75rem] bg-surface border overflow-hidden transition-colors ${
              hasCardio ? 'border-secondary/60' : 'border-border'
            }`}
          >
            <div
              onClick={() => setHasCardio((prev) => !prev)}
              className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-surface-hover/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    hasCardio
                      ? 'bg-secondary text-white'
                      : 'bg-background border border-border text-text-secondary'
                  }`}
                >
                  <HeartPulse className={`w-5 h-5 ${hasCardio ? 'text-accent' : ''}`} />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm sm:text-base text-text-primary">
                    Cardio da Sessão
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {hasCardio ? 'Registrado nesta sessão' : 'Opcional • Adicionar ou editar cardio'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setHasCardio((prev) => !prev)
                }}
                aria-pressed={hasCardio}
                aria-label="Alternar cardio da sessão"
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 shrink-0 cursor-pointer ${
                  hasCardio ? 'bg-accent' : 'bg-surface-hover border border-border'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full transition-transform duration-200 shadow-sm ${
                    hasCardio ? 'translate-x-5 bg-[#030407]' : 'translate-x-0 bg-text-secondary'
                  }`}
                />
              </button>
            </div>

            {hasCardio && (
              <div className="p-4 pt-4 space-y-3.5 border-t border-border bg-background/50">
                <div className="flex flex-wrap gap-2">
                  {CARDIO_OPTIONS.map((option) => {
                    const active = cardioType === option
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setCardioType(option)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-accent text-[#030407] border-accent shadow-neon'
                            : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-white/20'
                        }`}
                      >
                        {option}
                      </button>
                    )
                  })}
                </div>

                <input
                  type="text"
                  value={cardioType}
                  onChange={(e) => setCardioType(e.target.value)}
                  placeholder="Qual cardio? (Ex: Esteira)"
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-2xl text-sm font-bold text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
                />

                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={cardioMinutes}
                      onChange={(e) => setCardioMinutes(e.target.value)}
                      placeholder="20"
                      className="w-full px-3 py-2.5 pr-11 bg-background border border-border rounded-2xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                      min
                    </span>
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={cardioDistance}
                      onChange={(e) => setCardioDistance(e.target.value)}
                      placeholder="Opcional"
                      className="w-full px-3 py-2.5 pr-10 bg-background border border-border rounded-2xl text-center metric-numeral text-sm text-text-primary placeholder:text-text-secondary/40 focus:border-accent outline-none"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-text-secondary">
                      km
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {logs.length === 0 && !hasCardio && (
            <div className="text-center py-10 rounded-[1.75rem] bg-surface border border-border text-sm text-text-secondary">
              Nenhuma série ou cardio restante nesta sessão.
            </div>
          )}

          <div className="fixed bottom-0 inset-x-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-background/90 backdrop-blur-xl border-t border-border z-30">
            <div className="max-w-xl mx-auto">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 px-6 bg-accent text-[#030407] rounded-full font-black text-base flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Salvar Alterações
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}