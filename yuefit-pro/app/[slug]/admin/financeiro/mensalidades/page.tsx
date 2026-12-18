import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans, getScopedStudents } from '@/lib/data/billing';
import { getContracts } from '@/lib/data/contracts';
import { getInvoices } from '@/lib/data/invoices';
import InvoicesPanel from '@/features/finance/InvoicesPanel';

export const instant = false;

export default async function AdminFinanceiroMensalidadesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const scope = { type: 'gym' as const, gymId: gym.id };
  const [students, plans, contracts, invoices] = await Promise.all([
    getScopedStudents(scope),
    getBillingPlans(scope, { onlyActive: true }),
    getContracts(scope),
    getInvoices(scope),
  ]);

  return (
    <InvoicesPanel
      scope={scope}
      gymSlug={gym.slug}
      providerName={gym.name}
      students={students}
      plans={plans}
      contracts={contracts}
      initialInvoices={invoices}
    />
  );
}