import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGymBySlug } from '@/lib/data/gym';
import MembersPanel from '@/features/members/MembersPanel';
import type { MembershipRow, UserRow } from '@/components/admin/types';

export const instant = false;

export default async function AdminAcademiaMembrosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const supabase = await createClient();

  const { data: rawMembers } = await supabase
    .from('gym_members')
    .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
    .eq('gym_id', gym.id)
    .order('created_at', { ascending: false });

  const memberships: MembershipRow[] = (rawMembers ?? []).map((row) => ({
    id: row.id,
    gym_id: row.gym_id,
    user_id: row.user_id,
    is_admin: row.is_admin,
    is_personal: row.is_personal,
    is_student: row.is_student,
    status: row.status,
  }));

  const userIds = Array.from(new Set(memberships.map((m) => m.user_id)));
  let users: UserRow[] = [];

  if (userIds.length > 0) {
    const { data: usersData } = await supabase
      .from('users')
      .select('id, name, email, phone, is_super_admin')
      .in('id', userIds);

    users = (usersData ?? []) as UserRow[];
  }

  return (
    <MembersPanel
      gymId={gym.id}
      gymSlug={gym.slug}
      gymName={gym.name}
      initialUsers={users}
      initialMemberships={memberships}
    />
  );
}