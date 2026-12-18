'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Dumbbell,
  FolderOpen,
  Layers,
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
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { WEEK_DAYS_SHORT } from '@/lib/constants';
import ImportRoutineModal from '@/components/routine/ImportRoutineModal';
import type { ExerciseInput, WorkoutInput } from '@/types';
import type { TrainerStudentItem } from '@/features/students/types';

function createEmptyExercise(): ExerciseInput {
  return {
    id: crypto.randomUUID(),
    name: '',
    sets: '4',
    reps: '10-12',
    technique: 'Padrão',
    notes: '',
  };
}

function createInitialWorkout(): WorkoutInput {
  return {
    id: 'temp-' + crypto.randomUUID(),
    name: 'Treino A',
    targetDays: [],
    isDuo: false,
    exercises: [createEmptyExercise()],
  };
}

export default function BatchRoutinesTab({
  gymId,
  students,
  aiImportAllowed = false,
}: {
  gymId: string;
  students: TrainerStudentItem[];
  aiImportAllowed?: boolean;
}) {
  const supabase = createClient();
  const toast = useToast();

  const [routineName, setRoutineName] = useState('');
  const [workouts, setWorkouts] = useState<WorkoutInput[]>(() => [
    createInitialWorkout(),
  ]);
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>(
    () => workouts[0]?.id || ''
  );

  const [showImportModal, setShowImportModal] = useState(false);
  const [importedBanner, setImportedBanner] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const activeWorkout =
    workouts.find((w) => w.id === activeWorkoutId) || workouts[0];

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  function handleImportedRoutine(
    name: string,
    importedWorkouts: WorkoutInput[]
  ) {
    setRoutineName(name);
    setWorkouts(importedWorkouts);
    if (importedWorkouts.length > 0) {
      setActiveWorkoutId(importedWorkouts[0].id);
    }
    setImportedBanner(true);
  }

  function handleAddWorkout() {
    const nextLetter = String.fromCharCode(65 + workouts.length);
    const next: WorkoutInput = {
      id: 'temp-' + crypto.randomUUID(),
      name: `Treino ${nextLetter}`,
      targetDays: [],
      isDuo: false,
      exercises: [createEmptyExercise()],
    };
    setWorkouts((prev) => [...prev, next]);
    setActiveWorkoutId(next.id);
  }

  function handleRemoveWorkout(id: string) {
    if (workouts.length <= 1) return;
    const remaining = workouts.filter((w) => w.id !== id);
    setWorkouts(remaining);
    if (activeWorkoutId === id) {
      setActiveWorkoutId(remaining[0].id);
    }
  }

  function updateWorkout(id: string, field: keyof WorkoutInput, value: unknown) {
    setWorkouts((prev) =>
      prev.map((w) => (w.id === id ? { ...w, [field]: value } : w))
    );
  }

  function toggleDay(workoutId: string, dayValue: number) {
    setWorkouts((prev) =>
      prev.map((w) => {
        if (w.id !== workoutId) return w;
        const days = w.targetDays.includes(dayValue)
          ? w.targetDays.filter((d) => d !== dayValue)
          : [...w.targetDays, dayValue].sort();
        return { ...w, targetDays: days };
      })
    );
  }

  function handleAddExercise(workoutId: string) {
    setWorkouts((prev) =>
      prev.map((w) =>
        w.id === workoutId
          ? { ...w, exercises: [...w.exercises, createEmptyExercise()] }
          : w
      )
    );
  }

  function handleRemoveExercise(workoutId: string, exerciseId: string) {
    setWorkouts((prev) =>
      prev.map((w) =>
        w.id === workoutId && w.exercises.length > 1
          ? { ...w, exercises: w.exercises.filter((e) => e.id !== exerciseId) }
          : w
      )
    );
  }

  function updateExercise(
    workoutId: string,
    exerciseId: string,
    field: keyof ExerciseInput,
    value: string
  ) {
    setWorkouts((prev) =>
      prev.map((w) =>
        w.id === workoutId
          ? {
              ...w,
              exercises: w.exercises.map((e) =>
                e.id === exerciseId ? { ...e, [field]: value } : e
              ),
            }
          : w
      )
    );
  }

  function toggleStudent(userId: string) {
    setSelectedStudentIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function handleSelectAllFiltered() {
    const ids = filteredStudents.map((s) => s.userId);
    setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...ids])));
  }

  async function handleAssignBatch(e: React.FormEvent) {
    e.preventDefault();

    if (!routineName.trim()) {
      toast.error('Informe o nome da ficha.');
      return;
    }
    if (selectedStudentIds.length === 0) {
      toast.error('Selecione pelo menos um aluno.');
      return;
    }

    const hasEmptyExercise = workouts.some((w) =>
      w.exercises.some((ex) => !ex.name.trim())
    );
    if (hasEmptyExercise) {
      toast.error('Preencha o nome de todos os exercícios antes de atribuir.');
      return;
    }

    setSaving(true);
    try {
      for (const targetUserId of selectedStudentIds) {
        const clonedPayload = workouts.map((w) => ({
          id: 'temp-' + crypto.randomUUID(),
          name: w.name.trim() || 'Treino',
          targetDays: w.targetDays,
          isDuo: w.isDuo,
          exercises: w.exercises.map(
            ({ name, sets, reps, technique, notes }) => ({
              name: name.trim(),
              sets,
              reps,
              technique,
              notes,
            })
          ),
        }));

        const { error } = await supabase.rpc('save_routine_for_student', {
          p_routine_id: null as unknown as string,
          p_target_user_id: targetUserId,
          p_gym_id: gymId,
          p_name: routineName.trim(),
          p_workouts: clonedPayload,
        });

        if (error) throw error;
      }

      toast.success(
        `Ficha "${routineName.trim()}" atribuída para ${selectedStudentIds.length} aluno(s)! Cada um recebeu uma cópia independente.`
      );

      const fresh = createInitialWorkout();
      setRoutineName('');
      setWorkouts([fresh]);
      setActiveWorkoutId(fresh.id);
      setSelectedStudentIds([]);
      setImportedBanner(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      toast.error('Erro ao atribuir em lote: ' + msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {aiImportAllowed && (
        <ImportRoutineModal
          isOpen={showImportModal}
          gymId={gymId}
          onClose={() => setShowImportModal(false)}
          onImported={handleImportedRoutine}
        />
      )}

      <form
        onSubmit={handleAssignBatch}
        className="space-y-5 animate-fade-in-up"
      >
        {/* Cabeçalho + Editor da Ficha */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
              <Layers className="w-4 h-4 text-accent" />
              Criar e Atribuir Ficha em Lote
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Cada aluno selecionado recebe uma cópia independente — depois você pode editar exercícios individualmente na ficha de cada um.
            </p>
          </div>

          {/* Botão Importar com IA */}
          {aiImportAllowed ? (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="w-full p-4 rounded-3xl border border-dashed border-accent/40 bg-background/50 hover:border-accent transition-all flex items-center justify-between gap-3 text-left group active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-secondary text-white flex items-center justify-center shrink-0">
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
              className="w-full p-4 rounded-3xl border border-dashed border-border bg-background/40 opacity-65 flex items-center justify-between gap-3 text-left cursor-not-allowed"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-surface border border-border text-text-secondary flex items-center justify-center shrink-0">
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
              <span className="px-3 py-1.5 rounded-full bg-surface border border-border text-text-secondary text-[11px] font-bold shrink-0">
                Indisponível
              </span>
            </button>
          )}

          {importedBanner && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-secondary/25 border border-secondary/50 text-text-primary text-xs font-bold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                Ficha preenchida pela IA! Revise os treinos e selecione os alunos abaixo.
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

          {/* Nome da Ficha */}
          <div className="rounded-2xl bg-background/60 border border-border p-4 focus-within:border-accent/60 transition-colors">
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 text-accent" />
              Nome da Ficha
            </label>
            <input
              type="text"
              required
              value={routineName}
              onChange={(e) => setRoutineName(e.target.value)}
              placeholder="Ex: Hipertrofia ABC — Iniciante"
              className="w-full bg-transparent text-lg font-heading font-bold text-text-primary placeholder:text-text-secondary/40 focus:outline-none"
            />
          </div>

          {/* Abas de Treinos (A, B, C...) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {workouts.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setActiveWorkoutId(w.id)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                  activeWorkout?.id === w.id
                    ? 'bg-accent text-[#030407] border-accent'
                    : 'bg-background border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {w.name || 'Treino'}
              </button>
            ))}

            <button
              type="button"
              onClick={handleAddWorkout}
              className="shrink-0 px-3 py-2 rounded-full text-xs font-bold border border-dashed border-border text-text-secondary hover:border-accent hover:text-accent transition flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Treino
            </button>
          </div>

          {/* Editor do Treino Ativo */}
          {activeWorkout && (
            <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  required
                  value={activeWorkout.name}
                  onChange={(e) =>
                    updateWorkout(activeWorkout.id, 'name', e.target.value)
                  }
                  placeholder="Nome do treino (ex: Treino A - Peito e Tríceps)"
                  className="flex-1 bg-transparent text-sm font-bold text-text-primary border-b border-border focus:border-accent pb-1 outline-none"
                />

                {workouts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveWorkout(activeWorkout.id)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    title="Remover treino"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Dias da semana */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary block mb-2">
                  Dias da semana (opcional)
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEK_DAYS_SHORT.map((day) => {
                    const picked = activeWorkout.targetDays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleDay(activeWorkout.id, day.value)}
                        className={`py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                          picked
                            ? 'bg-accent text-[#030407]'
                            : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exercícios */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                    <Dumbbell className="w-3.5 h-3.5 text-accent" />
                    Exercícios ({activeWorkout.exercises.length})
                  </span>
                </div>

                {activeWorkout.exercises.map((ex, idx) => (
                  <div
                    key={ex.id}
                    className="p-3 rounded-xl bg-surface border border-border space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-text-secondary">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        required
                        value={ex.name}
                        onChange={(e) =>
                          updateExercise(
                            activeWorkout.id,
                            ex.id,
                            'name',
                            e.target.value
                          )
                        }
                        placeholder="Nome do exercício (ex: Supino reto)"
                        className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-accent"
                      />
                      {activeWorkout.exercises.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveExercise(activeWorkout.id, ex.id)
                          }
                          className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={ex.sets}
                        onChange={(e) =>
                          updateExercise(
                            activeWorkout.id,
                            ex.id,
                            'sets',
                            e.target.value
                          )
                        }
                        placeholder="Séries (4)"
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={ex.reps}
                        onChange={(e) =>
                          updateExercise(
                            activeWorkout.id,
                            ex.id,
                            'reps',
                            e.target.value
                          )
                        }
                        placeholder="Reps (10-12)"
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={ex.technique}
                        onChange={(e) =>
                          updateExercise(
                            activeWorkout.id,
                            ex.id,
                            'technique',
                            e.target.value
                          )
                        }
                        placeholder="Técnica"
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => handleAddExercise(activeWorkout.id)}
                  className="w-full py-2.5 rounded-xl border border-dashed border-border text-text-secondary hover:border-accent hover:text-accent text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Exercício
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Seleção de Alunos */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-heading font-bold text-text-primary flex items-center gap-2">
              <Users className="w-4 h-4 text-accent" />
              Selecionar Alunos ({selectedStudentIds.length})
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-bold hover:bg-accent/25 transition cursor-pointer disabled:opacity-50"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Todos
              </button>

              {selectedStudentIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary text-[11px] font-bold transition cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Limpar
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Filtrar alunos da sua carteira..."
              className="w-full pl-9 pr-4 py-2 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
            />
          </div>

          {filteredStudents.length === 0 ? (
            <p className="text-xs text-text-secondary text-center py-6">
              Nenhum aluno encontrado na sua carteira.
            </p>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {filteredStudents.map((st) => {
                const checked = selectedStudentIds.includes(st.userId);
                return (
                  <label
                    key={st.userId}
                    className={`p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition ${
                      checked
                        ? 'border-accent/50 bg-accent/10'
                        : 'border-border bg-background/60 hover:border-white/20'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudent(st.userId)}
                      className="rounded accent-accent shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">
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
              })}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || selectedStudentIds.length === 0}
            className="w-full py-3.5 px-5 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Atribuir Ficha para {selectedStudentIds.length} Aluno(s)
          </button>
        </section>
      </form>
    </>
  );
}