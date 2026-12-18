import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { AvailableProfile, ProfileRole } from './types';

const ROLE_ORDER: Record<ProfileRole, number> = {
  super_admin: 0,
  admin: 1,
  personal: 2,
  student: 3,
};

export async function getAvailableProfiles(
  userId: string
): Promise<AvailableProfile[]> {
  const supabase = await createClient();

  const [userResult, membershipsResult] = await Promise.all([
    supabase
      .from('users')
      .select('is_super_admin')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('gym_members')
      .select(
        'is_admin, is_personal, is_student, gyms!inner(id, slug, name, logo_url, is_active)'
      )
      .eq('user_id', userId)
      .eq('status', 'active')
      .eq('gyms.is_active', true),
  ]);

  if (userResult.error) {
    throw new Error(
      `Failed to load user super admin flag: ${userResult.error.message}`
    );
  }

  if (membershipsResult.error) {
    throw new Error(
      `Failed to load gym memberships: ${membershipsResult.error.message}`
    );
  }

  const profiles: AvailableProfile[] = [];

  if (userResult.data?.is_super_admin) {
    profiles.push({
      role: 'super_admin',
      gymId: null,
      gymSlug: null,
      gymName: null,
      gymLogoUrl: null,
    });
  }

  for (const membership of membershipsResult.data ?? []) {
    const gym = Array.isArray(membership.gyms)
      ? membership.gyms[0]
      : membership.gyms;

    if (!gym) {
      continue;
    }

    const baseGym = {
      gymId: gym.id,
      gymSlug: gym.slug,
      gymName: gym.name,
      gymLogoUrl: gym.logo_url,
    };

    if (membership.is_admin) {
      profiles.push({ role: 'admin', ...baseGym });
    }
    if (membership.is_personal) {
      profiles.push({ role: 'personal', ...baseGym });
    }
    if (membership.is_student) {
      profiles.push({ role: 'student', ...baseGym });
    }
  }

  profiles.sort((a, b) => {
    const roleDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
    if (roleDiff !== 0) {
      return roleDiff;
    }
    return (a.gymName ?? '').localeCompare(b.gymName ?? '', 'pt-BR');
  });

  return profiles;
}