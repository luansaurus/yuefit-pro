import { redirect, notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym';
import {
  getActiveProfileCookie,
  resolveActiveProfile,
} from '@/lib/roles/activeProfile';
import { getHomePath } from '@/lib/roles/homePath';
import type { AvailableProfile } from '@/lib/roles/types';

export const instant = false;

export default async function GymRootPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  const gym = await getGymBySlug(slug);

  if (!gym) notFound();

  const { user, permissions, hasMembership } = await getCurrentGymMembership(
    gym.id
  );

  if (!user) {
    redirect(`/${slug}/login`);
  }

  const supabase = await createClient();
  const [{ data: profile }, activeCookie] = await Promise.all([
    supabase
      .from('users')
      .select('onboarding_completed, last_gym_id')
      .eq('id', user.id)
      .single(),
    getActiveProfileCookie(),
  ]);

  if (
    !profile?.onboarding_completed ||
    (!hasMembership && !permissions.isSuperAdmin)
  ) {
    redirect(`/${slug}/onboarding`);
  }

  // Atualiza a última academia acessada (somente se mudou) e registra o log
  await Promise.all([
    profile.last_gym_id !== gym.id
      ? supabase.from('users').update({ last_gym_id: gym.id }).eq('id', user.id)
      : Promise.resolve(),
    supabase
      .from('access_logs')
      .insert({ user_id: user.id, gym_id: gym.id, event_type: 'access' }),
  ]);

  // Perfis disponíveis do usuário NESSA academia, em ordem de privilégio (admin > personal > student)
  const gymProfiles: AvailableProfile[] = [];
  const baseGym = {
    gymId: gym.id,
    gymSlug: gym.slug,
    gymName: gym.name,
    gymLogoUrl: gym.logo_url ?? null,
  };

  if (permissions.isAdmin || permissions.isSuperAdmin) {
    gymProfiles.push({ role: 'admin', ...baseGym });
  }
  if (permissions.isPersonal || permissions.isAdmin || permissions.isSuperAdmin) {
    gymProfiles.push({ role: 'personal', ...baseGym });
  }
  if (
    permissions.isStudent ||
    permissions.isPersonal ||
    permissions.isAdmin ||
    permissions.isSuperAdmin
  ) {
    gymProfiles.push({ role: 'student', ...baseGym });
  }

  const resolvedFromCookie = resolveActiveProfile(gymProfiles, activeCookie);
  const targetProfile = resolvedFromCookie ?? gymProfiles[0];

  if (!targetProfile) {
    redirect('/hub');
  }

  redirect(getHomePath(targetProfile));
}