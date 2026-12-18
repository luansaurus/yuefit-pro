import { Suspense } from 'react';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import GymsPanel, {
  type AiEntitlementRow,
} from '@/components/super-admin/GymsPanel';
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types';

export const instant = false;

export default async function SuperAdminAcademiasPage() {
  await connection();
  const supabase = await createClient();

  const [
    { data: gyms },
    { data: users },
    { data: memberships },
    { data: entitlements },
  ] = await Promise.all([
    supabase.from('gyms').select('*').order('created_at', { ascending: false }),
    supabase
      .from('users')
      .select('id, name, email, phone, is_super_admin, created_at')
      .order('name', { ascending: true })
      .limit(200),
    supabase
      .from('gym_members')
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status'),
    supabase
      .from('module_entitlements')
      .select('gym_id, user_id, enabled, expires_at')
      .eq('module', 'ai_import'),
  ]);

  return (
    <Suspense fallback={null}>
      <GymsPanel
        initialGyms={(gyms ?? []) as GymRow[]}
        initialUsers={(users ?? []) as UserRow[]}
        initialMemberships={(memberships ?? []) as MembershipRow[]}
        initialEntitlements={(entitlements ?? []) as AiEntitlementRow[]}
      />
    </Suspense>
  );
}