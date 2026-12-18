import { Suspense } from 'react';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchSuperAdminUsers } from '@/lib/super-admin/actions';
import UsersPanel from '@/components/super-admin/UsersPanel';
import type { GymRow } from '@/components/admin/types';

export const instant = false;

export default async function SuperAdminUsuariosPage() {
  await connection();
  const supabase = await createClient();

  const [initialData, { data: gyms }] = await Promise.all([
    searchSuperAdminUsers({ page: 1 }),
    supabase.from('gyms').select('*').order('name', { ascending: true }),
  ]);

  return (
    <Suspense fallback={null}>
      <UsersPanel
        initialData={initialData}
        gyms={(gyms ?? []) as GymRow[]}
      />
    </Suspense>
  );
}