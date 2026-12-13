'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  FolderOpen,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { WEEK_DAYS_SHORT } from '@/lib/constants'
import { useOptionalGym } from '@/contexts/GymContext'
import { useRoutineForm } from '@/hooks/useRoutineForm'
import ImportRoutineModal from '@/components/routine/ImportRoutineModal'
import WorkoutTabs from '@/components/routine/WorkoutTabs'
import ExerciseEditor from '@/components/routine/ExerciseEditor'
import PageSkeleton from './ui/PageSkeleton'

export default function RoutineForm({
  routineId,
  targetUserId,
  gymId,
  studentName,
  backHref,
  redirectTo,
}: {
  routineId?: string
  targetUserId?: string
  gymId?: string
  studentName?: string
  backHref?: string
  redirectTo?: string
}) {
  const gymCtx = useOptionalGym()
  const resolvedBackHref =
    backHref || (gymCtx ? gymCtx.gymPath('/student/routines') : '/routines')

  const {
    isEditing,
    fetching,
    loading,
    routineName,
    setRoutineName,
    workouts,
    activeWorkoutId,
    setActiveWorkoutId,
    activeWorkout,
    dbExercises,
    draggedExerciseId,
    applyImportedRoutine,
    handleAddWorkout,
    handleRemoveWorkout,
    updateWorkout,
    toggleDay,
    handleAddExercise,
    handleRemoveExercise,
    updateExercise,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    handleSubmit,
  } = useRoutineForm({
    routineId,
    targetUserId,
    gymId,
    redirectTo: redirectTo || resolvedBackHref,
  })

  const [showImportModal, setShowImportModal] = useState(false)
  const [importedBanner, setImportedBanner] = useState(false)
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null)

  if (fetching) return <PageSkeleton variant="form" />

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <ImportRoutineModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImported={(name, importedWorkouts) => {
          applyImportedRoutine(name, importedWorkouts)
          setImportedBanner(true)
        }}
      />

      <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
          <Link
            href={resolvedBackHref}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary hover:border-white/15 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {studentName ? 'Voltar ao Aluno' : 'Fichas'}
          </Link>

          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-text-secondary">
            {isEditing ? 'Editar Ficha' : 'Nova Ficha'}
          </span>

          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-5 mt-6 relative z-10">
        <div className="mb-6 animate-fade-in-up">
          <h1 className="font-display-dramatic text-4xl text-text-primary">
            {isEditing ? 'Editar Ficha' : 'Montar Ficha'}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {studentName
              ? `Montando ficha para ${studentName} — organize treinos, séries e técnicas.`
              : 'Organize os treinos da semana, séries e técnicas.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in-up delay-100">
          {!isEditing && (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="w-full p-4 rounded-3xl border border-dashed border-accent/40 bg-surface hover:border-accent transition-all flex items-center justify-between gap-3 text-left group active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-secondary text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="font-heading font-bold text-sm text-text-primary">
                    Importar ficha com IA
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Foto, PDF ou texto para preencher tudo automaticamente
                  </p>
                </div>
              </div>
              <span className="px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shrink-0 shadow-neon">
                Importar
              </span>
            </button>
          )}

          {importedBanner && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-secondary/25 border border-secondary/50 text-text-primary text-xs font-bold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Ficha preenchida pela IA! Revise os treinos abaixo antes de salvar.
              </span>
              <button
                type="button"
                onClick={() => setImportedBanner(false)}
                className="p-1 hover:bg-white/10 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Nome do Pacote */}
          <div className="rounded-[2rem] bg-surface border border-border p-5 focus-within:border-accent/60 transition-colors">
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-[0.16em] mb-2 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 text-accent" />
              Nome do Pacote
            </label>
            <input
              type="text"
              required
              value={routineName}
              onChange={(e) => setRoutineName(e.target.value)}
              placeholder="Ex: Hipertrofia ABC"
              className="w-full bg-transparent text-2xl font-heading font-bold text-text-primary placeholder:text-text-secondary/30 focus:outline-none"
            />
          </div>

          <WorkoutTabs
            workouts={workouts}
            activeWorkoutId={activeWorkoutId}
            onSelect={setActiveWorkoutId}
            onAdd={handleAddWorkout}
          />

          {activeWorkout && (
            <div className="space-y-5">
              <div className="rounded-[2rem] bg-surface border border-border p-5 relative space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    required
                    value={activeWorkout.name}
                    onChange={(e) => updateWorkout(activeWorkout.id, 'name', e.target.value)}
                    className="flex-1 bg-transparent text-xl font-heading font-bold text-text-primary focus:outline-none border-b border-transparent focus:border-accent/50 pb-1"
                    placeholder="Nome deste Treino"
                  />

                  {workouts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveWorkout(activeWorkout.id)}
                      aria-label="Remover treino"
                      className="p-2 rounded-full text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-text-secondary uppercase tracking-[0.16em] mb-3 block">
                    Dias da Semana
                  </label>
                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEK_DAYS_SHORT.map((day) => {
                      const isSelected = activeWorkout.targetDays.includes(day.value)
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => toggleDay(activeWorkout.id, day.value)}
                          className={`aspect-square rounded-full font-bold text-xs transition-all flex items-center justify-center cursor-pointer ${
                            isSelected
                              ? 'bg-accent text-[#030407] shadow-neon font-black'
                              : 'bg-background border border-border text-text-secondary hover:border-white/20 hover:text-text-primary'
                          }`}
                        >
                          {day.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-[11px] font-bold text-text-secondary uppercase tracking-[0.16em] flex items-center gap-1.5">
                    <Dumbbell className="w-3.5 h-3.5 text-accent" />
                    Exercícios
                  </h3>
                  <span className="text-xs font-semibold text-text-secondary">
                    {activeWorkout.exercises.length}{' '}
                    {activeWorkout.exercises.length === 1 ? 'exercício' : 'exercícios'}
                  </span>
                </div>

                {activeWorkout.exercises.map((ex) => (
                  <ExerciseEditor
                    key={ex.id}
                    exercise={ex}
                    canRemove={activeWorkout.exercises.length > 1}
                    dbExercises={dbExercises}
                    isSearchOpen={activeSearchId === ex.id}
                    isDragged={draggedExerciseId === ex.id}
                    onUpdate={(field, value) =>
                      updateExercise(activeWorkout.id, ex.id, field, value)
                    }
                    onRemove={() => handleRemoveExercise(activeWorkout.id, ex.id)}
                    onSearchFocus={() => setActiveSearchId(ex.id)}
                    onSearchBlur={() => setActiveSearchId(null)}
                    onDragStart={(e) => handleDragStart(e, ex.id)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, ex.id, activeWorkout.id)}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleAddExercise(activeWorkout.id)}
                className="w-full py-3.5 rounded-full border border-dashed border-border text-text-secondary text-xs font-bold hover:border-accent/50 hover:text-accent hover:bg-accent/5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Adicionar Exercício
              </button>
            </div>
          )}
        </form>
      </main>

      <div className="fixed bottom-0 inset-x-0 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-background/90 backdrop-blur-xl border-t border-border z-30">
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-4 px-6 bg-accent text-[#030407] rounded-full font-black text-base flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon disabled:opacity-60 transition-all cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                {isEditing ? 'Salvar Alterações' : 'Finalizar e Salvar'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}