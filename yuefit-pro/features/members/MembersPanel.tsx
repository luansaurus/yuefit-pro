'use client';

import { useState } from 'react';
import { CalendarClock, Dumbbell, Plus, Shield, Users } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import MemberPermissionsList from '@/components/admin/MemberPermissionsList';
import StudentIntakeModal from '@/components/students/StudentIntakeModal';
import type { MembershipRow, UserRow } from '@/components/admin/types';
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard';

type MembershipWithTrainer = MembershipRow & {
  trainer_id?: string | null;
};

type UserWithAvatar = UserRow & {
  avatar_url?: string | null;
};

function getMembershipTrainerId(m: MembershipRow): string | null {
  return (m as MembershipWithTrainer).trainer_id ?? null;
}

function getUserAvatarUrl(u: UserRow | undefined): string | null {
  if (!u) return null;
  return (u as UserWithAvatar).avatar_url ?? null;
}

type MembersPanelProps = {
  gymId: string;
  gymSlug: string;
  gymName: string;
  initialUsers: UserRow[];
  initialMemberships: MembershipRow[];
};

export default function MembersPanel({
  gymId,
  gymSlug,
  gymName,
  initialUsers,
  initialMemberships,
}: MembersPanelProps) {
  const toast = useToast();

  const [users, setUsers] = useState<UserRow[]>(initialUsers);
  const [memberships, setMemberships] =
    useState<MembershipRow[]>(initialMemberships);
  const [isNewMemberModalOpen, setIsNewMemberModalOpen] = useState(false);
  const [enableTrainerSectionInModal, setEnableTrainerSectionInModal] =
    useState(false);

  // Nunca exibir ou contabilizar super_admin na tela de admin da academia
  const superAdminIds = new Set(
    users.filter((u) => u.is_super_admin).map((u) => u.id)
  );
  const visibleMemberships = memberships.filter(
    (m) => !superAdminIds.has(m.user_id)
  );
  const visibleUsers = users.filter((u) => !u.is_super_admin);

  const totalMembers = visibleMemberships.length;
  const totalStudents = visibleMemberships.filter((m) => m.is_student).length;
  const totalPersonals = visibleMemberships.filter((m) => m.is_personal).length;
  const totalAdmins = visibleMemberships.filter((m) => m.is_admin).length;

  const availableStudentsForIntake: TrainerStudentItem[] = visibleMemberships
    .filter((m) => m.is_student && !getMembershipTrainerId(m))
    .map((m) => {
      const u = visibleUsers.find((usr) => usr.id === m.user_id);
      return {
        userId: m.user_id,
        name: u?.name || u?.email || 'Aluno',
        email: u?.email || null,
        phone: u?.phone || null,
        avatarUrl: getUserAvatarUrl(u),
        trainerId: getMembershipTrainerId(m),
        workoutsCount: 0,
        lastWorkoutAt: null,
      };
    });

  function openNewMemberModal() {
    setEnableTrainerSectionInModal(false);
    setIsNewMemberModalOpen(true);
  }

  function handleStudentCreatedInModal(created: TrainerStudentItem) {
    setUsers((prev) => {
      if (prev.some((u) => u.id === created.userId)) return prev;
      const newUser: UserRow = {
        id: created.userId,
        name: created.name,
        email: created.email || '',
        phone: created.phone,
        is_super_admin: false,
      };
      return [newUser, ...prev];
    });

    setMemberships((prev) => {
      if (
        prev.some((m) => m.user_id === created.userId && m.gym_id === gymId)
      ) {
        return prev;
      }
      const newMembership: MembershipRow = {
        id: `${gymId}-${created.userId}`,
        gym_id: gymId,
        user_id: created.userId,
        is_student: true,
        is_personal: false,
        is_admin: false,
        status: 'active',
      };
      return [...prev, newMembership];
    });
  }

  async function handleClaimExistingMember(
    studentId: string
  ): Promise<boolean> {
    setMemberships((prev) =>
      prev.map((m) =>
        m.gym_id === gymId && m.user_id === studentId
          ? { ...m, is_student: true }
          : m
      )
    );
    toast.success('Aluno vinculado à academia!');
    return true;
  }

  return (
    <>
      {/* KPIs de membros */}
      <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border">
          <div className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-accent" />
              Total
            </span>
            <span className="metric-numeral text-2xl text-text-primary">
              {totalMembers}
            </span>
          </div>

          <div className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-accent" />
              Alunos
            </span>
            <span className="metric-numeral text-2xl text-text-primary">
              {totalStudents}
            </span>
          </div>

          <div className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-accent" />
              Personais
            </span>
            <span className="metric-numeral text-2xl text-text-primary">
              {totalPersonals}
            </span>
          </div>

          <div className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-accent" />
              Admins
            </span>
            <span className="metric-numeral text-2xl text-text-primary">
              {totalAdmins}
            </span>
          </div>
        </div>
      </section>

      {/* Lista de membros */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 min-h-[260px] animate-fade-in-up">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-sm font-heading font-bold text-text-primary">
              Membros da Academia
            </h2>
            <p className="text-xs text-text-secondary">
              Cadastre novos membros ou gerencie permissões e vínculos
            </p>
          </div>

          <button
            type="button"
            onClick={openNewMemberModal}
            className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
          >
            <Plus className="w-4 h-4" />
            Novo
          </button>
        </div>

        <div className="min-h-[200px]">
          <MemberPermissionsList
            gymId={gymId}
            gymSlug={gymSlug}
            gymName={gymName}
            users={visibleUsers}
            memberships={visibleMemberships}
            onMembershipUpdated={(updated) =>
              setMemberships((prev) => {
                const idx = prev.findIndex(
                  (m) =>
                    m.gym_id === updated.gym_id &&
                    m.user_id === updated.user_id
                );
                if (idx >= 0) {
                  const copy = [...prev];
                  copy[idx] = updated;
                  return copy;
                }
                return [...prev, updated];
              })
            }
          />
        </div>
      </section>

      {isNewMemberModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-end sm:justify-center pointer-events-none p-0 sm:p-4">
          <div className="pointer-events-auto mb-3 sm:mb-0 mr-3 sm:mr-0">
            <button
              type="button"
              onClick={() => setEnableTrainerSectionInModal((prev) => !prev)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold border shadow-lg transition flex items-center gap-1.5 cursor-pointer ${
                enableTrainerSectionInModal
                  ? 'bg-accent text-[#030407] border-accent'
                  : 'bg-surface text-text-primary border-border hover:border-accent/60'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              {enableTrainerSectionInModal
                ? 'Ocultar plano & horários de personal'
                : 'Habilitar plano & horários de personal'}
            </button>
          </div>
        </div>
      )}

      <StudentIntakeModal
        isOpen={isNewMemberModalOpen}
        onClose={() => {
          setIsNewMemberModalOpen(false);
          setEnableTrainerSectionInModal(false);
        }}
        gymId={gymId}
        gymName={gymName}
        gymSlug={gymSlug}
        trainerId={null}
        availableStudents={availableStudentsForIntake}
        gymPlans={[]}
        trainerPlans={[]}
        showTrainerSection={enableTrainerSectionInModal}
        onClaimExisting={handleClaimExistingMember}
        onStudentCreated={handleStudentCreatedInModal}
      />
    </>
  );
}