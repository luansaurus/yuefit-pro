import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getGymBySlug } from '@/lib/data/gym';
import { getContracts } from '@/lib/data/contracts';
import { getInvoices } from '@/lib/data/invoices';
import SectionTabs from '@/components/ui/SectionTabs';
import FinanceSummary from '@/features/finance/FinanceSummary';

export default async function AdminFinanceiroLayout({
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

  if (gym.settings.enable_financial === false) {
    redirect(`/${slug}/admin`);
  }

  const scope = { type: 'gym' as const, gymId: gym.id };
  const [invoices, contracts] = await Promise.all([
    getInvoices(scope),
    getContracts(scope),
  ]);

  return (
    <main className="max-w-4xl mx-auto px-5 pt-6 space-y-5">
      <div>
        <h1 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary">
          Financeiro da Academia
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Planos, contratos e mensalidades de {gym.name}.
        </p>
      </div>

      <FinanceSummary invoices={invoices} contracts={contracts} />

      <SectionTabs
        ariaLabel="Seções do financeiro"
        tabs={[
          {
            label: 'Planos',
            href: `/${slug}/admin/financeiro/planos`,
            icon: 'credit-card',
          },
          {
            label: 'Contratos',
            href: `/${slug}/admin/financeiro/contratos`,
            icon: 'file-text',
          },
          {
            label: 'Mensalidades',
            href: `/${slug}/admin/financeiro/mensalidades`,
            icon: 'receipt',
          },
        ]}
      />

      {children}
    </main>
  );
}