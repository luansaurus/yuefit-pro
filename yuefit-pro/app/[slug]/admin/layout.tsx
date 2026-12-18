import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getAvailableProfiles } from '@/lib/roles/getAvailableProfiles';
import { getHomePath } from '@/lib/roles/homePath';
import AppHeader from '@/components/shell/AppHeader';

export default async function GymAdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const { user, permissions } = await getCurrentGymMembership(gym.id);

  if (!user) {
    redirect(`/${slug}/login`);
  }

  if (!permissions.isAdmin) {
    const profiles = await getAvailableProfiles(user.id);
    const sameGymProfile = profiles.find((p) => p.gymSlug === slug);
    const highestProfile = sameGymProfile ?? profiles[0] ?? null;
    redirect(highestProfile ? getHomePath(highestProfile) : '/hub');
  }

  return (
    <div className="min-h-screen pb-24 md:pb-12 bg-background text-text-primary">
      <AppHeader role="admin" gymSlug={slug} />
      {children}
    </div>
  );
}