import { createClient } from '@/lib/supabase/server'
import type { GymData, GymPermissions, GymSettings } from '@/contexts/GymContext'

const DEFAULT_SETTINGS: GymSettings = {
  enable_financial: true,
  enable_ai_import: true,
  allow_student_edit_routine: false,
  auto_block_overdue_days: 5,
}

export async function getGymBySlug(slug: string): Promise<GymData | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('gyms')
    .select('id, name, slug, logo_url, primary_color, secondary_color, settings')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (error || !data) {
    console.error('[getGymBySlug]', slug, error?.code, error?.message)
    return null
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    logo_url: data.logo_url,
    primary_color: data.primary_color || '#10b981',
    secondary_color: data.secondary_color || '#0f172a',
    settings: {
      ...DEFAULT_SETTINGS,
      ...((data.settings as Partial<GymSettings>) || {}),
    },
  }
}

export async function getCurrentGymMembership(gymId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const emptyPermissions: GymPermissions = {
    isSuperAdmin: false,
    isAdmin: false,
    isPersonal: false,
    isStudent: false,
  }

  if (!user) {
    return {
      user: null,
      permissions: emptyPermissions,
      hasMembership: false,
      status: null as 'active' | 'inactive' | 'overdue' | null,
    }
  }

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase
      .from('users')
      .select('is_super_admin')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('gym_members')
      .select('is_admin, is_personal, is_student, status')
      .eq('gym_id', gymId)
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  const isSuperAdmin = Boolean(profile?.is_super_admin)

  return {
    user,
    hasMembership: Boolean(membership),
    permissions: {
      isSuperAdmin,
      isAdmin: isSuperAdmin || Boolean(membership?.is_admin),
      isPersonal: isSuperAdmin || Boolean(membership?.is_personal),
      isStudent: isSuperAdmin || Boolean(membership?.is_student),
    },
    status: (membership?.status as 'active' | 'inactive' | 'overdue') ?? null,
  }
}