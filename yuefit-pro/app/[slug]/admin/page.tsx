import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import GymAdminDashboard from '@/components/admin/GymAdminDashboard'
import type {
  BillingPlanRow,
  GymBusinessInfo,
  GymRow,
  MembershipRow,
  UserRow,
} from '@/components/admin/types'

export const instant = false

export default async function GymAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()

  const { slug } = await params
  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const { user, permissions } = await getCurrentGymMembership(gym.id)
  if (!user) redirect(`/${slug}/login`)
  if (!permissions.isAdmin) redirect(`/${slug}/student`)

  const supabase = await createClient()

  const [{ data: rawMembers }, { data: rawPlans }, { data: gymExtra }] = await Promise.all([
    supabase
      .from('gym_members')
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .eq('gym_id', gym.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('billing_plans')
      .select('id, gym_id, name, description, amount, billing_cycle_days, days_per_week, is_active, created_at')
      .eq('gym_id', gym.id)
      .order('amount', { ascending: true }),
    supabase
      .from('gyms')
      .select('business_info')
      .eq('id', gym.id)
      .single(),
  ])

  const memberships: MembershipRow[] = (rawMembers || []).map((row) => ({
    id: row.id,
    gym_id: row.gym_id,
    user_id: row.user_id,
    is_admin: row.is_admin,
    is_personal: row.is_personal,
    is_student: row.is_student,
    status: row.status,
  }))

  const userIds = Array.from(new Set(memberships.map((m) => m.user_id)))
  let users: UserRow[] = []

  if (userIds.length > 0) {
    const { data: usersData } = await supabase
      .from('users')
      .select('id, name, email, phone, is_super_admin')
      .in('id', userIds)

    users = (usersData || []) as UserRow[]
  }

  const gymRow: GymRow = {
    id: gym.id,
    name: gym.name,
    slug: gym.slug,
    logo_url: gym.logo_url,
    primary_color: gym.primary_color,
    is_active: true,
    settings: gym.settings as unknown as Record<string, unknown>,
    business_info: (gymExtra?.business_info as GymBusinessInfo) || {},
  }

  return (
    <GymAdminDashboard
      initialGym={gymRow}
      initialUsers={users}
      initialMemberships={memberships}
      initialPlans={(rawPlans as unknown as BillingPlanRow[]) || []}
    />
  )
}