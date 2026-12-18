'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Dumbbell,
  FolderOpen,
  Loader2,
  Lock,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { WEEK_DAYS_SHORT } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import { useOptionalGym } from '@/contexts/GymContext';
import { useRoutineForm } from '@/hooks/useRoutineForm';
import ImportRoutineModal from '@/components/routine/ImportRoutineModal';
import WorkoutTabs from '@/components/routine/WorkoutTabs';
import ExerciseEditor from '@/components/routine/ExerciseEditor';
import PageSkeleton from './ui/PageSkeleton';

type ExtraStudentOption = {
  id: string;
  name: string;
  email: string | null;
};

export default function RoutineForm({
  routineId,
  targetUserId,
  gymId,
  studentName,
  backHref,
  redirectTo,
  aiImportAllowed = false,
}: {
  routineId?: string;
  targetUserId?: string;
  gymId?: string;
  studentName?: string;
  backHref?: string;
  redirectTo?: string;
  aiImportAllowed?: boolean;
}) {
  const gymCtx = useOptionalGym();
  const effectiveGymId = gymId ?? gymCtx?.gym.id;
  const resolvedBackHref =
    backHref || (gymCtx ? gymCtx.gymPath('/student/routines') : '/routines');

  const [extraStudentIds, setExtraStudentIds] = useState<string[]>([]);
  const [availableStudents, setAvailableStudents] = useState<
    ExtraStudentOption[]
  >([]);
  const [loadingExtraStudents, setLoadingExtraStudents] = useState(false);
  const [showExtraStudents, setShowExtraStudents] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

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
    extraTargetUserIds: extraStudentIds,
    gymId: effectiveGymId,
    redirectTo: redirectTo || resolvedBackHref,
  });

  const [showImportModal, setShowImportModal] = useState(false);
  const [importedBanner, setImportedBanner] = useState(false);
  const [activeSearchId, setActiveSearchId] = useState<string | null>(null);

  const canAssignMultiple =
    !isEditing && Boolean(targetUserId && effectiveGymId);

  useEffect(() => {
    if (!canAssignMultiple || !effectiveGymId || !targetUserId) return;
    const currentGymId = effectiveGymId;
    const currentTargetUserId = targetUserId;
    let active = true;

    async function loadOtherStudents() {
      setLoadingExtraStudents(true);
      const supabase = createClient();

      const { data: members } = await supabase
        .from('gym_members')
        .select('user_id')
        .eq('gym_id', currentGymId)
        .eq('is_student', true);

      const ids = (members || [])
        .map((m) => m.user_id)
        .filter((id) => id !== currentTargetUserId);

      if (!active) return;

      if (ids.length === 0) {
        setAvailableStudents([]);
        setLoadingExtraStudents(false);
        return;
      }

      const { data: usersData } = await supabase
        .from('users')
        .select('id, name, email')
        .in('id', ids);

      if (!active) return;

      const sorted = ((usersData || []) as ExtraStudentOption[]).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      setAvailableStudents(sorted);
      setLoadingExtraStudents(false);
    }

    loadOtherStudents();
    return () => {
      active = false;
    };
  }, [canAssignMultiple, effectiveGymId, targetUserId]);

  const filteredExtraStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return availableStudents;
    return availableStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
    );
  }, [availableStudents, studentSearch]);

  function toggleExtraStudent(id: string) {
    setExtraStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSelectAllFilteredStudents() {
    const ids = filteredExtraStudents.map((s) => s.id);
    setExtraStudentIds((prev) => Array.from(new Set([...prev, ...ids])));
  }

  if (fetching) return <PageSkeleton variant="form" />;

  return (
    <div className="min-h-screen pb-32 bg-background text-text-primary relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      {effectiveGymId && aiImportAllowed && (
        <ImportRoutineModal
          isOpen={showImportModal}
          gymId={effectiveGymId}
          onClose={() => setShowImportModal(false)}
          onImported={(name, importedWorkouts) => {
            applyImportedRoutine(name, importedWorkouts);
            setImportedBanner(true);
          }}
        />
      )}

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

        <form
          onSubmit={handleSubmit}
          className="space-y-6 animate-fade-in-up delay-100"
        >
          {!isEditing &&
            (aiImportAllowed && effectiveGymId ? (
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
            ) : (
              <button
                type="button"
                disabled
                title="Fale com o suporte para ativar"
                className="w-full p-4 rounded-3xl border border-dashed border-border bg-surface/60 opacity-65 flex items-center justify-between gap-3 text-left cursor-not-allowed"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-background border border-border text-text-secondary flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-sm text-text-primary">
                      Módulo de IA não contratado
                    </p>
                    <p className="text-xs text-text-secondary truncate mt-0.5">
                      Fale com o suporte para ativar
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-background border border-border text-text-secondary text-[11px] font-bold shrink-0">
                  Indisponível
                </span>
              </button>
            ))}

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

          {/* Atribuir também a outros alunos (opcional, cópia independente) */}
          {canAssignMultiple && (
            <div className="rounded-[2rem] bg-surface border border-border overflow-hidden">
              <button
                type="button"
                onClick={() => setShowExtraStudents((prev) => !prev)}
                className="w-full p-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-surface-hover/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-heading font-bold text-text-primary flex items-center gap-2 flex-wrap">
                      Atribuir também a outros alunos
                      {extraStudentIds.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-accent text-[#030407] text-[10px] font-black">
                          +{extraStudentIds.length}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-text-secondary truncate mt-0.5">
                      Opcional — cada aluno recebe uma cópia independente
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-text-secondary shrink-0 transition-transform ${
                    showExtraStudents ? 'rotate-180 text-accent' : ''
                  }`}
                />
              </button>

              {showExtraStudents && (
                <div className="px-5 pb-5 pt-2 border-t border-border/60 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Buscar aluno por nome ou e-mail..."
                      className="w-full rounded-full border border-border bg-background pl-9 pr-4 py-2 text-xs outline-none focus:border-accent"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAllFilteredStudents}
                        disabled={filteredExtraStudents.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-bold hover:bg-accent/25 transition cursor-pointer disabled:opacity-50"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        Selecionar todos
                      </button>

                      {extraStudentIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExtraStudentIds([])}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary text-[11px] font-bold transition cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5" />
                          Limpar
                        </button>
                      )}
                    </div>

                    <span className="text-[11px] text-text-secondary">
                      Selecionados:{' '}
                      <strong className="text-accent">
                        {extraStudentIds.length}
                      </strong>
                    </span>
                  </div>

                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                    {loadingExtraStudents ? (
                      <div className="py-5 flex items-center justify-center gap-2 text-xs text-text-secondary">
                        <Loader2 className="w-4 h-4 animate-spin text-accent" />
                        Carregando alunos...
                      </div>
                    ) : filteredExtraStudents.length === 0 ? (
                      <p className="py-4 text-center text-xs text-text-secondary">
                        Nenhum outro aluno encontrado nesta academia.
                      </p>
                    ) : (
                      filteredExtraStudents.map((st) => {
                        const checked = extraStudentIds.includes(st.id);
                        return (
                          <label
                            key={st.id}
                            className={`p-2.5 rounded-xl border flex items-center gap-3 cursor-pointer transition ${
                              checked
                                ? 'border-accent/50 bg-accent/10'
                                : 'border-border bg-background/60 hover:border-white/20'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExtraStudent(st.id)}
                              className="rounded accent-accent shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-text-primary truncate">
                                {st.name}
                              </p>
                              {st.email && (
                                <p className="text-[11px] text-text-secondary truncate">
                                  {st.email}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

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
                    onChange={(e) =>
                      updateWorkout(activeWorkout.id, 'name', e.target.value)
                    }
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
                      const isSelected = activeWorkout.targetDays.includes(
                        day.value
                      );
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
                      );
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
                    {activeWorkout.exercises.length === 1
                      ? 'exercício'
                      : 'exercícios'}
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
                    onRemove={() =>
                      handleRemoveExercise(activeWorkout.id, ex.id)
                    }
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
                {isEditing
                  ? 'Salvar Alterações'
                  : extraStudentIds.length > 0
                    ? `Salvar para ${extraStudentIds.length + 1} Alunos`
                    : 'Finalizar e Salvar'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}