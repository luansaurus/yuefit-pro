import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans } from '@/lib/data/billing';
import PlansPanel from '@/features/finance/PlansPanel';

export const instant = false;

export default async function AdminFinanceiroPlanosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const scope = { type: 'gym' as const, gymId: gym.id };
  const plans = await getBillingPlans(scope);

  return <PlansPanel scope={scope} initialPlans={plans} />;
}