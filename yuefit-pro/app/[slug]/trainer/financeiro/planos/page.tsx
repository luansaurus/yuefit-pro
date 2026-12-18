import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans } from '@/lib/data/billing';
import PlansPanel from '@/features/finance/PlansPanel';

export const instant = false;

export default async function TrainerFinanceiroPlanosPage({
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

  const scope = {
    type: 'trainer' as const,
    gymId: gym.id,
    trainerId: user.id,
  };
  const plans = await getBillingPlans(scope);

  return <PlansPanel scope={scope} initialPlans={plans} showFrequencyField />;
}