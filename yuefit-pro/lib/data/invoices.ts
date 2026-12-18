import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/lib/supabase/database.types';
import type { FinanceScope } from './financeScope';

export type InvoiceRow = Tables<'invoices'>;

export type InvoiceWithStudent = InvoiceRow & {
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  } | null;
};

export async function getInvoices(
  scope: FinanceScope,
  options?: { studentId?: string }
): Promise<InvoiceWithStudent[]> {
  const supabase = await createClient();

  let query = supabase
    .from('invoices')
    .select('*')
    .eq('gym_id', scope.gymId)
    .order('due_date', { ascending: false });

  if (scope.type === 'trainer') {
    query = query.eq('trainer_id', scope.trainerId);
  } else {
    query = query.is('trainer_id', null);
  }

  if (options?.studentId) {
    query = query.eq('student_id', options.studentId);
  }

  const { data: rows, error } = await query;

  if (error) {
    throw new Error(`Erro ao carregar mensalidades: ${error.message}`);
  }

  const invoices = rows ?? [];
  const studentIds = Array.from(new Set(invoices.map((i) => i.student_id)));

  if (studentIds.length === 0) {
    return invoices.map((i) => ({ ...i, student: null }));
  }

  const { data: usersData, error: usersError } = await supabase
    .from('users')
    .select('id, name, email, phone')
    .in('id', studentIds);

  if (usersError) {
    throw new Error(`Erro ao carregar alunos das mensalidades: ${usersError.message}`);
  }

  const userMap = new Map(
    (usersData ?? []).map((u) => [
      u.id,
      {
        id: u.id,
        name: u.name,
        email: u.email ?? '',
        phone: u.phone,
      },
    ])
  );

  return invoices.map((inv) => ({
    ...inv,
    student: userMap.get(inv.student_id) ?? null,
  }));
}