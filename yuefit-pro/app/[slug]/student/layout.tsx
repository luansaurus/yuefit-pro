import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import AppHeader from '@/components/shell/AppHeader';
import StudentShellClient from '@/components/student/StudentShellClient';

export default async function StudentLayout({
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
  if (!user) redirect(`/${slug}/login`);
  if (!permissions.isStudent && !permissions.isSuperAdmin) {
    redirect(`/${slug}`);
  }

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background text-text-primary">
      <AppHeader role="student" gymSlug={slug} />
      <StudentShellClient>{children}</StudentShellClient>
    </div>
  );
}