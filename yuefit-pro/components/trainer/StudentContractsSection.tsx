'use client';

import ContractsPanel from '@/features/finance/ContractsPanel';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { FinanceScope } from '@/lib/data/financeScope';

export type ContractRow = {
  id: string;
  title: string;
  content: string;
  status: 'pending_signature' | 'signed' | 'canceled';
  signature_data_url: string | null;
  signed_at: string | null;
  content_hash: string | null;
  created_at: string;
};

export default function StudentContractsSection({
  gymId,
  gymSlug,
  gymName,
  trainerId,
  studentId,
  studentName,
  studentEmail,
  studentPhone,
  initialContracts,
}: {
  gymId?: string | null;
  gymSlug: string;
  gymName?: string;
  trainerId?: string | null;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string | null;
  initialContracts: ContractRow[];
}) {
  const scope: FinanceScope = trainerId
    ? { type: 'trainer', gymId: gymId || '', trainerId }
    : { type: 'gym', gymId: gymId || '' };

  const student = {
    id: studentId,
    name: studentName,
    email: studentEmail,
    phone: studentPhone,
    is_student: true,
    is_admin: false,
    is_personal: false,
    is_super_admin: false,
  };

  const mapped: ContractWithStudent[] = initialContracts.map((c) => ({
    ...c,
    gym_id: gymId ?? null,
    trainer_id: trainerId ?? null,
    student_id: studentId,
    signed_user_agent: null,
    billing_plan_id: null,
    student: {
      id: studentId,
      name: studentName,
      email: studentEmail,
      phone: studentPhone,
    },
  }));

  return (
    <ContractsPanel
      scope={scope}
      gymSlug={gymSlug}
      providerName={gymName || 'Personal Trainer'}
      students={[student]}
      plans={[]}
      initialContracts={mapped}
      lockedStudentId={studentId}
    />
  );
}