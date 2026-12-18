'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { resolveActiveProfile, setActiveProfile } from './activeProfile';
import { getAvailableProfiles } from './getAvailableProfiles';
import { getHomePath } from './homePath';
import type { ProfileRole } from './types';

export async function switchProfile(
  role: ProfileRole,
  slug: string | null
): Promise<never> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/hub');
  }

  const profiles = await getAvailableProfiles(user.id);
  const target = resolveActiveProfile(profiles, { role, slug });

  if (!target) {
    redirect('/hub');
  }

  await setActiveProfile({
    role: target.role,
    slug: target.gymSlug,
  });

  redirect(getHomePath(target));
}