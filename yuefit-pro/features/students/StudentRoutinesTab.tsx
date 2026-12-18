'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Dumbbell,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import ReplicateRoutineModal from '@/components/trainer/ReplicateRoutineModal';

export type RoutineWithWorkouts = {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  workouts: {
    id: string;
    routine_id: string;
    name: string;
    is_duo: boolean | null;
    target_days: number[] | null;
    created_at: string;
    workout_exercises?: {
      id: string;
      target_sets: number;
      target_reps: string;
      technique: string | null;
      sort_order: number;
      notes: string | null;
      exercises: { name: string; muscle_group: string | null } | null;
    }[];
  }[];
};

export default function StudentRoutinesTab({
  gymId,
  gymSlug,
  studentId,
  initialRoutines,
}: {
  gymId: string;
  gymSlug: string;
  studentId: string;
  initialRoutines: RoutineWithWorkouts[];
}) {
  const supabase = createClient();
  const toast = useToast();

  const [routines, setRoutines] =
    useState<RoutineWithWorkouts[]>(initialRoutines);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [routineToReplicate, setRoutineToReplicate] =
    useState<RoutineWithWorkouts | null>(null);

  async function handleDeleteRoutine(routineId: string) {
    setDeletingId(routineId);
    const { error } = await supabase
      .from('routines')
      .delete()
      .eq('id', routineId);
    setDeletingId(null);
    if (error) {
      toast.error('Erro ao excluir rotina.');
      return;
    }
    setRoutines((prev) => prev.filter((r) => r.id !== routineId));
    toast.success('Ficha removida.');
  }

  return (
    <div className="space-y-4 animate-fade-in-up">
      <Link
        href={`/${gymSlug}/trainer/students/${studentId}/routines/new`}
        className="w-full p-4 rounded-[2rem] border border-dashed border-accent/40 bg-surface hover:border-accent transition-all flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-secondary text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div className="min-w-0">
            <p className="font-heading font-bold text-sm text-text-primary">
              Montar Ficha Completa
            </p>
            <p className="text-xs text-text-secondary truncate">
              Manualmente ou importando foto/PDF com IA
            </p>
          </div>
        </div>
        <span className="px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shrink-0 shadow-neon">
          Nova Ficha
        </span>
      </Link>

      {routines.length === 0 ? (
        <section className="rounded-[2rem] bg-surface border border-border p-8 text-center">
          <Dumbbell className="w-8 h-8 text-text-secondary/40 mx-auto mb-2" />
          <p className="text-sm font-semibold">Nenhuma ficha cadastrada</p>
        </section>
      ) : (
        routines.map((routine) => (
          <section
            key={routine.id}
            className="rounded-[2rem] bg-surface border border-border p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-heading font-bold truncate">
                  {routine.name}
                </h3>
                <p className="text-xs text-text-secondary">
                  {routine.workouts.length} treino(s)
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setRoutineToReplicate(routine)}
                  className="p-2 rounded-lg text-text-secondary hover:text-accent cursor-pointer"
                  title="Replicar ficha"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <Link
                  href={`/${gymSlug}/trainer/students/${studentId}/routines/${routine.id}/edit`}
                  className="p-2 rounded-lg text-text-secondary hover:text-accent"
                  title="Editar ficha"
                >
                  <Pencil className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  disabled={deletingId === routine.id}
                  onClick={() => handleDeleteRoutine(routine.id)}
                  className="p-2 rounded-lg text-text-secondary hover:text-red-400 cursor-pointer"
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

            <div className="space-y-2">
              {routine.workouts.map((w) => {
                const isExpanded = expandedWorkoutId === w.id;
                const exercises = [...(w.workout_exercises ?? [])].sort(
                  (a, b) => a.sort_order - b.sort_order
                );
                return (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-border bg-background/60 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedWorkoutId(isExpanded ? null : w.id)
                      }
                      className="w-full p-3.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-sm font-semibold truncate">
                        {w.name} ({exercises.length})
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-accent" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-text-secondary" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-border/60 space-y-1.5 text-xs">
                        {exercises.map((ex, idx) => (
                          <div
                            key={ex.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface/80"
                          >
                            <span className="truncate">
                              {idx + 1}. {ex.exercises?.name || 'Exercício'}
                            </span>
                            <span className="font-bold text-accent shrink-0">
                              {ex.target_sets} × {ex.target_reps}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}

      <ReplicateRoutineModal
        isOpen={Boolean(routineToReplicate)}
        onClose={() => setRoutineToReplicate(null)}
        gymId={gymId}
        currentStudentId={studentId}
        routine={routineToReplicate}
      />
    </div>
  );
}