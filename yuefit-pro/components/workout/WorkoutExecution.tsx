'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  Loader2,
  Pencil,
  Play,
  Timer,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import PageSkeleton from '@/components/ui/PageSkeleton'
import { useOptionalGym } from '@/contexts/GymContext'
import { useWorkoutSession } from '@/hooks/useWorkoutSession'
import ActiveWorkoutSkeleton from './ActiveWorkoutSkeleton'
import ExerciseCard from './ExerciseCard'
import CancelWorkoutModal from './CancelWorkoutModal'
import WorkoutTimerModal from './WorkoutTimerModal'
import CardioModal from './CardioModal'

export default function WorkoutExecution({ workoutId }: { workoutId: string }) {
  const searchParams = useSearchParams()
  const gymCtx = useOptionalGym()

  const targetStudentId = searchParams.get('studentId')
  const targetStudentName = searchParams.get('studentName')
  const isTrainerTrackingStudent = Boolean(targetStudentId)

  const backHref = isTrainerTrackingStudent
    ? gymCtx
      ? gymCtx.gymPath('/student/workout/start')
      : '/workout/start'
    : gymCtx
      ? gymCtx.gymPath('/student')
      : '/'

  const {
    loading,
    starting,
    saving,
    canceling,
    workout,
    existingSessionId,
    sessionId,
    isDuoMode,
    setIsDuoMode,
    savedExercises,
    savingExercise,
    unlockedReps,
    unlockedSets,
    logs,
    previousLogs,
    hasCardio,
    setHasCardio,
    cardioType,
    setCardioType,
    cardioMinutes,
    setCardioMinutes,
    cardioDistance,
    setCardioDistance,
    handleStartWorkout,
    handleCancelWorkout,
    handleFinishWorkout,
    updateLog,
    handleBlurSet,
    handleSaveExercise,
    unlockSavedExercise,
    toggleUnlockReps,
    toggleUnlockSet,
    moveExercise,
  } = useWorkoutSession(workoutId, {
    targetUserId: targetStudentId,
    redirectTo: backHref,
  })

  const effectiveDuoMode = !isTrainerTrackingStudent && isDuoMode

  const [expandedExercises, setExpandedExercises] = useState<Record<string, boolean>>({})
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showTimerModal, setShowTimerModal] = useState(false)
  const [showCardioModal, setShowCardioModal] = useState(false)

  useEffect(() => {
    setShowCancelModal(false)
    setShowTimerModal(false)
    setShowCardioModal(false)
    setExpandedExercises({})
    return () => {
      setShowCancelModal(false)
      setShowTimerModal(false)
      setShowCardioModal(false)
    }
  }, [workoutId, targetStudentId])

  const toggleExercise = (exerciseId: string) => {
    setExpandedExercises((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }))
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      const inputs = Array.from(
        document.querySelectorAll('.workout-input:not(:disabled)')
      ) as HTMLInputElement[]
      const currentIndex = inputs.indexOf(e.currentTarget)
      if (currentIndex > -1 && currentIndex < inputs.length - 1) {
        inputs[currentIndex + 1].focus()
      }
    }
  }

  const onSaveExercise = async (exerciseId: string) => {
    const ok = await handleSaveExercise(exerciseId)
    if (ok) {
      setExpandedExercises((prev) => ({ ...prev, [exerciseId]: false }))
    }
  }

  const onConfirmCancel = async () => {
    const ok = await handleCancelWorkout()
    if (ok) {
      setShowCancelModal(false)
    }
  }

  if (loading) return <PageSkeleton variant="workout" />
  if (!workout) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <p className="text-lg font-heading font-bold text-text-primary mb-3">
          Treino não encontrado.
        </p>
        <Link
          href={backHref}
          className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs shadow-neon"
        >
          Voltar para seleção
        </Link>
      </div>
    )
  }

  const totalExercises = workout.exercises.length
  const savedCount = workout.exercises.filter((ex) => savedExercises[ex.id]).length
  const progressPct = totalExercises > 0 ? Math.round((savedCount / totalExercises) * 100) : 0
  const hasSavedCardio =
    hasCardio && cardioType.trim().length > 0 && parseInt(cardioMinutes, 10) > 0

  return (
    <div className="min-h-screen bg-background text-text-primary pb-32 relative selection:bg-accent/30 selection:text-accent overflow-x-clip">
      <CancelWorkoutModal
        isOpen={showCancelModal}
        canceling={canceling}
        onClose={() => setShowCancelModal(false)}
        onConfirm={onConfirmCancel}
      />

      <WorkoutTimerModal
        isOpen={showTimerModal}
        onClose={() => setShowTimerModal(false)}
      />

      <CardioModal
        isOpen={showCardioModal}
        hasCardio={hasSavedCardio}
        cardioType={cardioType}
        cardioMinutes={cardioMinutes}
        cardioDistance={cardioDistance}
        onClose={() => setShowCardioModal(false)}
        onSave={({ type, minutes, distance }) => {
          setCardioType(type)
          setCardioMinutes(minutes)
          setCardioDistance(distance)
          setHasCardio(true)
        }}
        onRemove={() => {
          setHasCardio(false)
          setCardioType('')
          setCardioMinutes('')
          setCardioDistance('')
        }}
      />

      <div className="relative z-10">
        <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30">
          <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href={backHref}
                title="Voltar (mantém o treino em andamento)"
                aria-label="Voltar"
                className="p-2 rounded-full bg-surface border border-border text-text-secondary hover:text-text-primary hover:border-white/15 active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-secondary flex items-center gap-1">
                  <Timer
                    className={`w-3 h-3 shrink-0 ${
                      sessionId ? 'text-accent animate-pulse' : 'text-text-secondary'
                    }`}
                  />
                  {sessionId ? 'Em andamento' : 'Pré-treino'}
                </p>
                <h1 className="font-heading font-bold text-base sm:text-lg tracking-tight text-text-primary truncate">
                  {workout.name}
                </h1>
              </div>
            </div>

            {sessionId && (
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                title="Cancelar e descartar treino"
                aria-label="Cancelar treino"
                className="p-2 rounded-full bg-surface border border-border text-text-secondary hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        <main className="max-w-xl mx-auto px-5 mt-6 space-y-5">
          {/* Banner de acompanhamento do Personal */}
          {isTrainerTrackingStudent && (
            <div className="rounded-2xl bg-accent/15 border border-accent/40 px-4 py-3 flex items-center justify-between gap-3 animate-fade-in-up">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-accent text-[#030407] flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    Modo Personal
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-text-primary truncate">
                    Acompanhando treino de {targetStudentName || 'Aluno'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {starting ? (
            <ActiveWorkoutSkeleton count={Math.min(totalExercises || 4, 6)} />
          ) : !sessionId ? (
            <div className="space-y-5 animate-fade-in-up">
              {/* Lobby Banner */}
              <div className="relative rounded-[2rem] bg-surface border border-border p-6 overflow-hidden space-y-6">
                <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

                <div className="relative z-10 space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-white text-[11px] font-bold">
                    <Dumbbell className="w-3.5 h-3.5 text-accent" />
                    <span className="metric-numeral">{totalExercises}</span>{' '}
                    {totalExercises === 1 ? 'exercício' : 'exercícios'}
                  </span>

                  <h2 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary">
                    {existingSessionId ? 'Retomar sessão?' : 'Pronto para treinar?'}
                  </h2>
                  <p className="text-xs sm:text-sm text-text-secondary">
                    {existingSessionId
                      ? 'Já existem séries em aberto para este treino. Continue de onde parou.'
                      : isTrainerTrackingStudent
                        ? `As cargas anteriores de ${targetStudentName || 'seu aluno'} serão carregadas automaticamente.`
                        : 'Configure o modo dupla abaixo e inicie o registro das séries.'}
                  </p>
                </div>

                <div className="relative z-10 space-y-4">
                  {!isTrainerTrackingStudent && (
                    <div
                      onClick={() => setIsDuoMode(!isDuoMode)}
                      className="rounded-2xl bg-background/75 border border-border p-4 flex items-center justify-between gap-4 cursor-pointer select-none hover:border-white/15 transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            isDuoMode
                              ? 'bg-secondary text-white'
                              : 'bg-surface border border-border text-text-secondary'
                          }`}
                        >
                          <Users className={`w-5 h-5 ${isDuoMode ? 'text-accent' : ''}`} />
                        </div>
                        <div>
                          <span className="font-heading font-bold text-sm text-text-primary block">
                            Treinar em Dupla
                          </span>
                          <span className="text-xs text-text-secondary">
                            Habilitar colunas de carga para o parceiro
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setIsDuoMode(!isDuoMode)
                        }}
                        aria-pressed={isDuoMode}
                        aria-label="Alternar modo dupla"
                        className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 shrink-0 cursor-pointer ${
                          isDuoMode ? 'bg-accent' : 'bg-surface-hover border border-border'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full transition-transform duration-200 shadow-sm ${
                            isDuoMode
                              ? 'translate-x-5 bg-[#030407]'
                              : 'translate-x-0 bg-text-secondary'
                          }`}
                        />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleStartWorkout}
                    disabled={starting}
                    className="w-full py-4 px-6 rounded-full bg-accent text-[#030407] font-black text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 shadow-neon transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {existingSessionId ? 'Continuar Treino em Andamento' : 'Iniciar Treino'}
                  </button>
                </div>
              </div>

              {/* Preview rápido dos exercícios */}
              <div className="rounded-[2rem] bg-surface border border-border p-5 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary px-1">
                  Sequência do treino
                </p>
                {workout.exercises.map((ex, idx) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-background/60 border border-border px-3.5 py-2.5"
                  >
                    <p className="text-sm font-bold text-text-primary truncate">
                      <span className="metric-numeral text-xs text-accent mr-2">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {ex.name}
                    </p>
                    <span className="metric-numeral text-xs text-text-secondary bg-surface px-2.5 py-1 rounded-full border border-border shrink-0">
                      {ex.target_sets}x {ex.target_reps}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in-up">
              {/* Barra de Progresso */}
              <div className="rounded-3xl bg-surface border border-border p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
                    Progresso da Sessão
                  </span>
                  <span className="metric-numeral text-sm text-text-primary">
                    <span className="text-accent">{savedCount}</span>/{totalExercises} salvos
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Card resumo do Cardio (só aparece quando preenchido) */}
              {hasSavedCardio && (
                <button
                  type="button"
                  onClick={() => setShowCardioModal(true)}
                  className="w-full rounded-[1.5rem] bg-surface border border-secondary/60 px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-surface-hover/50 transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-secondary text-white flex items-center justify-center shrink-0">
                      <HeartPulse className="w-4 h-4 text-accent" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary">
                        Cardio registrado
                      </p>
                      <p className="text-sm font-heading font-bold text-text-primary truncate">
                        {cardioType}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="metric-numeral text-xs text-accent bg-background px-2.5 py-1 rounded-full border border-border">
                      {cardioMinutes} min
                      {cardioDistance ? ` • ${cardioDistance} km` : ''}
                    </span>
                    <Pencil className="w-3.5 h-3.5 text-text-secondary" />
                  </div>
                </button>
              )}

              {/* Exercícios */}
              {workout.exercises.map((exercise, exIndex) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  exIndex={exIndex}
                  totalExercises={totalExercises}
                  isSaved={!!savedExercises[exercise.id]}
                  isSaving={!!savingExercise[exercise.id]}
                  isExpanded={!!expandedExercises[exercise.id]}
                  isDuoMode={effectiveDuoMode}
                  previousLog={previousLogs[exercise.id]}
                  exerciseLogs={logs[exercise.id]}
                  unlockedReps={unlockedReps[exercise.id]}
                  unlockedSets={unlockedSets[exercise.id]}
                  onToggleExpand={() => toggleExercise(exercise.id)}
                  onMove={(direction) => moveExercise(exIndex, direction)}
                  onUpdateLog={(setIndex, field, value) =>
                    updateLog(exercise.id, setIndex, field, value)
                  }
                  onBlurSet={(setIndex, isPartner) =>
                    handleBlurSet(exercise.id, setIndex, isPartner)
                  }
                  onKeyDown={handleKeyDown}
                  onToggleUnlockReps={(setIndex) => toggleUnlockReps(exercise.id, setIndex)}
                  onToggleUnlockSet={(setIndex) => toggleUnlockSet(exercise.id, setIndex)}
                  onSaveExercise={() => onSaveExercise(exercise.id)}
                  onEditExercise={() => unlockSavedExercise(exercise.id)}
                />
              ))}
            </div>
          )}
        </main>

        {/* Barra inferior unificada: Atalhos (Timer, Dupla, Cardio) + Finalizar */}
        {sessionId && !starting && (
          <div className="fixed bottom-0 inset-x-0 z-30 bg-background/90 backdrop-blur-xl border-t border-border p-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
            <div className="max-w-xl mx-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTimerModal(true)}
                title="Timer / Cronômetro"
                aria-label="Abrir Timer ou Cronômetro"
                className="p-3.5 rounded-full bg-surface border border-border text-text-secondary hover:text-accent hover:border-accent/40 active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Timer className="w-5 h-5" />
              </button>

              {!isTrainerTrackingStudent && (
                <button
                  type="button"
                  onClick={() => setIsDuoMode(!isDuoMode)}
                  title={isDuoMode ? 'Desativar modo dupla' : 'Ativar modo dupla'}
                  aria-label="Alternar modo dupla"
                  aria-pressed={isDuoMode}
                  className={`p-3.5 rounded-full border active:scale-95 transition-all cursor-pointer shrink-0 ${
                    isDuoMode
                      ? 'bg-secondary border-white/15 text-accent'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Users className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowCardioModal(true)}
                title={hasSavedCardio ? 'Editar cardio' : 'Adicionar cardio'}
                aria-label="Adicionar ou editar cardio"
                aria-pressed={hasSavedCardio}
                className={`p-3.5 rounded-full border active:scale-95 transition-all cursor-pointer shrink-0 ${
                  hasSavedCardio
                    ? 'bg-secondary border-white/15 text-accent'
                    : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                <HeartPulse className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleFinishWorkout}
                disabled={saving}
                className="flex-1 py-3.5 px-5 rounded-full bg-accent text-[#030407] font-black text-sm sm:text-base flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-60 shadow-neon transition-all cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                    Finalizar
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}