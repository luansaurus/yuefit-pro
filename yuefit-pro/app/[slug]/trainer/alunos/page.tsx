import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans } from '@/lib/data/billing';
import { getTrainerStudents } from '@/lib/data/trainerStudents';
import StudentsPanel from '@/features/students/StudentsPanel';

export const instant = false;

export default async function TrainerAlunosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const { user } = await getCurrentGymMembership(gym.id);
  if (!user) redirect(`/${slug}/login`);

  const [students, rawGymPlans, rawTrainerPlans] = await Promise.all([
    getTrainerStudents(gym.id),
    getBillingPlans({ type: 'gym', gymId: gym.id }, { onlyActive: true }),
    getBillingPlans(
      { type: 'trainer', gymId: gym.id, trainerId: user.id },
      { onlyActive: true }
    ),
  ]);

  const gymPlans = rawGymPlans.map((p) => ({
    id: p.id,
    name: p.name,
    price_cents: Math.round(Number(p.amount) * 100),
    billing_cycle_days: p.billing_cycle_days,
    description: p.description,
  }));

  return (
    <StudentsPanel
      gymId={gym.id}
      gymName={gym.name}
      gymSlug={gym.slug}
      currentTrainerId={user.id}
      initialStudents={students}
      gymPlans={gymPlans}
      trainerPlans={rawTrainerPlans}
    />
  );
}