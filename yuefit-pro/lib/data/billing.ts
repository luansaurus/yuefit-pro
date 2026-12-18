import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { Tables } from '@/lib/supabase/database.types';
import type { FinanceScope } from './financeScope';

export type BillingPlanEntity = Tables<'billing_plans'>;

export async function getBillingPlans(
  scope: FinanceScope,
  options?: { onlyActive?: boolean }
): Promise<BillingPlanEntity[]> {
  const supabase = await createClient();

  let query = supabase
    .from('billing_plans')
    .select('*')
    .eq('gym_id', scope.gymId)
    .order('amount', { ascending: true });

  if (scope.type === 'trainer') {
    query = query.eq('trainer_id', scope.trainerId);
  } else {
    query = query.is('trainer_id', null);
  }

  if (options?.onlyActive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Erro ao carregar planos: ${error.message}`);
  }

  return data ?? [];
}

export type ScopedStudentOption = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  is_student: boolean;
  is_admin: boolean;
  is_personal: boolean;
  is_super_admin: boolean;
};

export async function getScopedStudents(
  scope: FinanceScope
): Promise<ScopedStudentOption[]> {
  const supabase = await createClient();

  let membersQuery = supabase
    .from('gym_members')
    .select('user_id, is_student, is_admin, is_personal')
    .eq('gym_id', scope.gymId)
    .eq('status', 'active')
    .eq('is_student', true);

  if (scope.type === 'trainer') {
    membersQuery = membersQuery.eq('trainer_id', scope.trainerId);
  } else {
    membersQuery = membersQuery.eq('is_admin', false).eq('is_personal', false);
  }

  const { data: members, error: membersError } = await membersQuery;

  if (membersError) {
    throw new Error(`Erro ao carregar alunos: ${membersError.message}`);
  }

  const memberIds = Array.from(
    new Set((members ?? []).map((m) => m.user_id))
  );

  if (memberIds.length === 0) {
    return [];
  }

  const { data: usersData, error: usersError } = await supabase
    .from('users')
    .select('id, name, email, phone, is_super_admin')
    .in('id', memberIds);

  if (usersError) {
    throw new Error(`Erro ao carregar dados dos alunos: ${usersError.message}`);
  }

  return (usersData ?? [])
    .filter((u) => !u.is_super_admin)
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email ?? '',
      phone: u.phone,
      is_student: true,
      is_admin: false,
      is_personal: false,
      is_super_admin: false,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}