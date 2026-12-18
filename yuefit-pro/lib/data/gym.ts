import { createClient } from '@/lib/supabase/server';
import { getGymSettings } from '@/lib/data/gymSettings';
import type { GymData, GymPermissions } from '@/contexts/GymContext';

export async function getGymBySlug(slug: string): Promise<GymData | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('gyms')
    .select(
      'id, name, slug, logo_url, primary_color, secondary_color, settings'
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) {
    console.error('[getGymBySlug]', slug, error?.code, error?.message);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    logo_url: data.logo_url,
    primary_color: data.primary_color || '#10b981',
    secondary_color: data.secondary_color || '#0f172a',
    settings: getGymSettings(data),
  };
}

export async function getCurrentGymMembership(gymId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const emptyPermissions: GymPermissions = {
    isSuperAdmin: false,
    isAdmin: false,
    isPersonal: false,
    isStudent: false,
  };

  if (!user) {
    return {
      user: null,
      permissions: emptyPermissions,
      hasMembership: false,
      status: null as 'active' | 'inactive' | 'overdue' | null,
    };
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
  ]);

  const isSuperAdmin = Boolean(profile?.is_super_admin);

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
  };
}

export async function getDefaultGymSlugForUser(
  userId: string
): Promise<string> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('users')
    .select('last_gym_id, is_super_admin')
    .eq('id', userId)
    .maybeSingle();

  if (profile?.last_gym_id) {
    const { data: lastGym } = await supabase
      .from('gyms')
      .select('slug, is_active')
      .eq('id', profile.last_gym_id)
      .eq('is_active', true)
      .maybeSingle();

    if (lastGym?.slug) {
      if (profile.is_super_admin) return lastGym.slug;

      const { data: stillMember } = await supabase
        .from('gym_members')
        .select('id')
        .eq('gym_id', profile.last_gym_id)
        .eq('user_id', userId)
        .eq('status', 'active')
        .maybeSingle();

      if (stillMember) return lastGym.slug;
    }
  }

  const { data: memberships } = await supabase
    .from('gym_members')
    .select('gyms!inner(slug, is_active)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(5);

  for (const m of memberships ?? []) {
    const gymRel = Array.isArray(m.gyms) ? m.gyms[0] : m.gyms;
    if (gymRel?.is_active && gymRel.slug) {
      return gymRel.slug;
    }
  }

  return 'demo';
}