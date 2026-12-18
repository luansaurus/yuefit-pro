'use client';

import InvoicesPanel from '@/features/finance/InvoicesPanel';
import type { FinanceScope } from '@/lib/data/financeScope';
import type { InvoiceWithStudent } from '@/lib/data/invoices';

export type InvoiceRow = {
  id: string;
  title: string;
  amount: number;
  due_date: string;
  status: 'pending' | 'paid' | 'canceled';
  payment_method:
    | 'pix'
    | 'credit_card'
    | 'debit_card'
    | 'cash'
    | 'other'
    | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
};

export default function StudentFinancialTab({
  gymId,
  gymSlug = '',
  trainerId,
  studentId,
  studentName,
  studentPhone,
  initialInvoices,
}: {
  gymId?: string | null;
  gymSlug?: string;
  trainerId?: string | null;
  studentId: string;
  studentName: string;
  studentPhone: string | null;
  initialInvoices: InvoiceRow[];
}) {
  const scope: FinanceScope = trainerId
    ? { type: 'trainer', gymId: gymId || '', trainerId }
    : { type: 'gym', gymId: gymId || '' };

  const student = {
    id: studentId,
    name: studentName,
    email: '',
    phone: studentPhone,
    is_student: true,
    is_admin: false,
    is_personal: false,
    is_super_admin: false,
  };

  const mapped: InvoiceWithStudent[] = initialInvoices.map((inv) => ({
    ...inv,
    gym_id: gymId ?? null,
    trainer_id: trainerId ?? null,
    student_id: studentId,
    subscription_id: null,
    student: {
      id: studentId,
      name: studentName,
      email: '',
      phone: studentPhone,
    },
  }));

  return (
    <InvoicesPanel
      scope={scope}
      gymSlug={gymSlug}
      providerName="YueFit Pro"
      students={[student]}
      plans={[]}
      contracts={[]}
      initialInvoices={mapped}
      lockedStudentId={studentId}
    />
  );
}