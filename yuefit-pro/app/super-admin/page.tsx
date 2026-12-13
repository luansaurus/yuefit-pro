import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { getDefaultGymSlugForUser } from '@/lib/data/gym'
import SuperAdminDashboard from '@/components/super-admin/SuperAdminDashboard'

export const instant = false

export default async function SuperAdminPage() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/demo/login')

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin, name, email')
    .eq('id', user.id)
    .single()

  if (!profile?.is_super_admin) {
    const targetSlug = await getDefaultGymSlugForUser(user.id)
    redirect(`/${targetSlug}`)
  }

  const [{ data: gyms }, { data: users }, { data: memberships }, { data: logs }] =
    await Promise.all([
      supabase.from('gyms').select('*').order('created_at', { ascending: false }),
      supabase
        .from('users')
        .select('id, name, email, phone, is_super_admin, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('gym_members')
        .select('id, gym_id, user_id, is_admin, is_personal, is_student, status'),
      supabase
        .from('access_logs')
        .select('id, user_id, gym_id, event_type, created_at, users(name, email), gyms(name)')
        .order('created_at', { ascending: false })
        .limit(100),
    ])

  // Mapeia quem já confirmou o e-mail no Supabase Auth
  const confirmedMap = new Map<string, boolean>()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (serviceRoleKey) {
    const adminSupabase = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      serviceRoleKey,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const { data: authList } = await adminSupabase.auth.admin.listUsers({
      perPage: 1000,
    })

    for (const authUser of authList?.users || []) {
      confirmedMap.set(authUser.id, Boolean(authUser.email_confirmed_at))
    }
  }

  const enrichedUsers = (users || []).map((u) => ({
    ...u,
    email_confirmed: confirmedMap.get(u.id) ?? false,
  }))

  return (
    <SuperAdminDashboard
      initialGyms={gyms || []}
      initialUsers={enrichedUsers}
      initialMemberships={memberships || []}
      initialLogs={(logs as never) || []}
    />
  )
}