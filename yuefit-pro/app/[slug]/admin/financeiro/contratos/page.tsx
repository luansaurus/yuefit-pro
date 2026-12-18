import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans, getScopedStudents } from '@/lib/data/billing';
import { getContracts } from '@/lib/data/contracts';
import ContractsPanel from '@/features/finance/ContractsPanel';

export const instant = false;

export default async function AdminFinanceiroContratosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const scope = { type: 'gym' as const, gymId: gym.id };
  const [students, plans, contracts] = await Promise.all([
    getScopedStudents(scope),
    getBillingPlans(scope, { onlyActive: true }),
    getContracts(scope),
  ]);

  return (
    <ContractsPanel
      scope={scope}
      gymSlug={gym.slug}
      providerName={gym.name}
      students={students}
      plans={plans}
      initialContracts={contracts}
    />
  );
}