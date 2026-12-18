import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/lib/supabase/database.types';
import type { FinanceScope } from './financeScope';

export type ContractRow = Tables<'student_contracts'>;

export type ContractWithStudent = ContractRow & {
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  } | null;
};

export async function getContracts(
  scope: FinanceScope,
  options?: { studentId?: string }
): Promise<ContractWithStudent[]> {
  const supabase = await createClient();

  let query = supabase
    .from('student_contracts')
    .select('*')
    .eq('gym_id', scope.gymId)
    .order('created_at', { ascending: false });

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
    throw new Error(`Erro ao carregar contratos: ${error.message}`);
  }

  const contracts = rows ?? [];
  const studentIds = Array.from(new Set(contracts.map((c) => c.student_id)));

  if (studentIds.length === 0) {
    return contracts.map((c) => ({ ...c, student: null }));
  }

  const { data: usersData, error: usersError } = await supabase
    .from('users')
    .select('id, name, email, phone')
    .in('id', studentIds);

  if (usersError) {
    throw new Error(`Erro ao carregar alunos dos contratos: ${usersError.message}`);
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

  return contracts.map((c) => ({
    ...c,
    student: userMap.get(c.student_id) ?? null,
  }));
}

export async function getContractById(
  contractId: string
): Promise<ContractWithStudent | null> {
  const supabase = await createClient();

  const { data: contract, error } = await supabase
    .from('student_contracts')
    .select('*')
    .eq('id', contractId)
    .maybeSingle();

  if (error || !contract) {
    return null;
  }

  const { data: student } = await supabase
    .from('users')
    .select('id, name, email, phone')
    .eq('id', contract.student_id)
    .maybeSingle();

  return {
    ...contract,
    student: student
      ? {
          id: student.id,
          name: student.name,
          email: student.email ?? '',
          phone: student.phone,
        }
      : null,
  };
}