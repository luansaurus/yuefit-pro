'use client';

import { useEffect, useState } from 'react';
import { Dumbbell, Plus, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import StudentIntakeModal from '@/components/students/StudentIntakeModal';
import EditStudentModal from '@/components/students/EditStudentModal';
import ClaimStudentModal from '@/components/students/ClaimStudentModal';
import type { GymPlanRow } from '@/components/students/GymPlanSelector';
import type { TrainerBillingPlanRow } from '@/components/students/TrainerPlanScheduleSelector';
import {
  DEFAULT_TRAINER_TIME_SLOTS,
  getTrainerAvailabilitySummary,
} from '@/lib/data/trainerAvailability';
import StudentCard from './StudentCard';
import type { TrainerStudentItem } from './types';

type StudentsPanelProps = {
  gymId: string;
  gymName: string;
  gymSlug: string;
  currentTrainerId: string;
  initialStudents: TrainerStudentItem[];
  gymPlans: GymPlanRow[];
  trainerPlans: TrainerBillingPlanRow[];
};

export default function StudentsPanel({
  gymId,
  gymName,
  gymSlug,
  currentTrainerId,
  initialStudents,
  gymPlans,
  trainerPlans,
}: StudentsPanelProps) {
  const supabase = createClient();
  const toast = useToast();

  const [students, setStudents] =
    useState<TrainerStudentItem[]>(initialStudents);
  const [subTab, setSubTab] = useState<'my_students' | 'available'>(
    'my_students'
  );
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] =
    useState<TrainerStudentItem | null>(null);
  const [claimingStudent, setClaimingStudent] =
    useState<TrainerStudentItem | null>(null);
  const [deletingStudent, setDeletingStudent] =
    useState<TrainerStudentItem | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);

  const [configuredSlots, setConfiguredSlots] = useState<string[]>(
    DEFAULT_TRAINER_TIME_SLOTS
  );
  const [occupiedSlots, setOccupiedSlots] = useState<string[]>([]);

  const myStudents = students.filter((s) => s.trainerId === currentTrainerId);
  const availableStudents = students.filter(
    (s) => s.trainerId === null && s.userId !== currentTrainerId
  );

  async function refreshOccupiedSlots() {
    const summary = await getTrainerAvailabilitySummary(supabase, {
      gymId,
      trainerId: currentTrainerId,
      configuredSlots,
      configuredDays: ['seg', 'ter', 'qua', 'qui', 'sex'],
    });
    setConfiguredSlots(summary.configuredSlots);
    setOccupiedSlots(Object.keys(summary.occupiedBySlot));
  }

  useEffect(() => {
    refreshOccupiedSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymId, currentTrainerId, students.length]);

  const listToRender = (
    subTab === 'my_students' ? myStudents : availableStudents
  ).filter((s) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q)
    );
  });

  async function applyTrainerClaim(
    studentId: string,
    claim: boolean
  ): Promise<boolean> {
    setBusyStudentId(studentId);
    const { error } = await supabase.rpc('toggle_student_trainer', {
      p_gym_id: gymId,
      p_student_id: studentId,
      p_claim: claim,
    });
    setBusyStudentId(null);

    if (error) {
      toast.error(error.message || 'Não foi possível atualizar o vínculo.');
      return false;
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.userId === studentId
          ? { ...s, trainerId: claim ? currentTrainerId : null }
          : s
      )
    );
    toast.success(
      claim ? 'Aluno vinculado à sua carteira!' : 'Aluno removido da carteira.'
    );
    return true;
  }

  async function handleConfirmDelete() {
    if (!deletingStudent || deletingBusy) return;
    setDeletingBusy(true);
    const ok = await applyTrainerClaim(deletingStudent.userId, false);
    setDeletingBusy(false);
    if (ok) {
      setDeletingStudent(null);
      refreshOccupiedSlots();
    }
  }

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
          >
            <Plus className="w-4 h-4" />
            Novo Aluno
          </button>

          <div
            role="tablist"
            aria-label="Carteira de alunos"
            className="inline-flex p-1 rounded-full bg-background border border-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'my_students'}
              onClick={() => setSubTab('my_students')}
              className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                subTab === 'my_students'
                  ? 'bg-accent text-[#030407]'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Meus ({myStudents.length})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'available'}
              onClick={() => setSubTab('available')}
              className={`py-1.5 px-3 rounded-full text-[11px] font-bold transition cursor-pointer ${
                subTab === 'available'
                  ? 'bg-accent text-[#030407]'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Sem Personal ({availableStudents.length})
            </button>
          </div>
        </div>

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
              {subTab === 'my_students'
                ? 'Nenhum aluno na sua carteira ainda'
                : 'Nenhum aluno disponível sem personal'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {listToRender.map((student) => (
              <StudentCard
                key={student.userId}
                student={student}
                gymSlug={gymSlug}
                isMine={student.trainerId === currentTrainerId}
                isExpanded={Boolean(expandedIds[student.userId])}
                isBusy={busyStudentId === student.userId}
                onToggleExpand={() =>
                  setExpandedIds((prev) => ({
                    ...prev,
                    [student.userId]: !prev[student.userId],
                  }))
                }
                onEdit={() => setEditingStudent(student)}
                onDelete={() => setDeletingStudent(student)}
                onClaim={() => setClaimingStudent(student)}
              />
            ))}
          </div>
        )}
      </section>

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
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        showTrainerSection={true}
        onClaimExisting={(studentId) => applyTrainerClaim(studentId, true)}
        onStudentCreated={(created) => {
          setStudents((prev) => [created, ...prev]);
          setSubTab('my_students');
          refreshOccupiedSlots();
        }}
      />

      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        gymId={gymId}
        currentTrainerId={currentTrainerId}
        isCurrentlyMine={editingStudent?.trainerId === currentTrainerId}
        gymPlans={gymPlans}
        trainerPlans={trainerPlans}
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        onToggleClaim={(studentId, claim) => applyTrainerClaim(studentId, claim)}
        onSaved={(updated) => {
          setStudents((prev) =>
            prev.map((s) => (s.userId === updated.userId ? updated : s))
          );
          refreshOccupiedSlots();
        }}
      />

      <ClaimStudentModal
        student={claimingStudent}
        onClose={() => setClaimingStudent(null)}
        gymId={gymId}
        trainerId={currentTrainerId}
        trainerPlans={trainerPlans}
        configuredTrainerSlots={configuredSlots}
        occupiedTrainerSlots={occupiedSlots}
        onClaimed={(updated) => {
          setStudents((prev) =>
            prev.map((s) => (s.userId === updated.userId ? updated : s))
          );
          refreshOccupiedSlots();
        }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingStudent)}
        title="Remover aluno da carteira"
        itemName={deletingStudent?.name}
        description="O aluno voltará para a lista de disponíveis sem personal."
        confirmLabel="Remover"
        isDeleting={deletingBusy}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}