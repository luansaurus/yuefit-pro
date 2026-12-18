import { createClient } from '@/lib/supabase/server';
import { getGymBySlug } from '@/lib/data/gym';
import {
  getActiveProfileCookie,
  resolveActiveProfile,
} from '@/lib/roles/activeProfile';
import { getAvailableProfiles } from '@/lib/roles/getAvailableProfiles';
import type { ProfileRole } from '@/lib/roles/types';
import HeaderShell, { type HeaderGym } from './HeaderShell';

type AppHeaderProps = {
  role: ProfileRole;
  gymSlug?: string | null;
};

export default async function AppHeader({ role, gymSlug }: AppHeaderProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profiles, activeCookie] = user
    ? await Promise.all([
        getAvailableProfiles(user.id),
        getActiveProfileCookie(),
      ])
    : [[], null];

  let gym: HeaderGym | null = null;

  if (role !== 'super_admin') {
    if (gymSlug) {
      const fromProfiles = profiles.find((p) => p.gymSlug === gymSlug);
      if (fromProfiles?.gymName && fromProfiles.gymSlug) {
        gym = {
          name: fromProfiles.gymName,
          slug: fromProfiles.gymSlug,
          logoUrl: fromProfiles.gymLogoUrl,
        };
      } else {
        const gymData = await getGymBySlug(gymSlug);
        if (gymData) {
          gym = {
            name: gymData.name,
            slug: gymData.slug,
            logoUrl: gymData.logo_url,
          };
        }
      }
    } else {
      const resolved = resolveActiveProfile(profiles, activeCookie);
      const fallback =
        (resolved?.role === role ? resolved : null) ??
        profiles.find((p) => p.role === role) ??
        profiles.find((p) => p.gymSlug !== null);

      if (fallback?.gymSlug && fallback.gymName) {
        gym = {
          name: fallback.gymName,
          slug: fallback.gymSlug,
          logoUrl: fallback.gymLogoUrl,
        };
      }
    }
  }

  return <HeaderShell role={role} gym={gym} profiles={profiles} />;
}