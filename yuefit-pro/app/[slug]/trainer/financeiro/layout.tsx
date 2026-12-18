import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getContracts } from '@/lib/data/contracts';
import { getInvoices } from '@/lib/data/invoices';
import AppHeader from '@/components/shell/AppHeader';
import SectionTabs from '@/components/ui/SectionTabs';
import FinanceSummary from '@/features/finance/FinanceSummary';

export default async function TrainerFinanceiroLayout({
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
  if (!permissions.isPersonal) redirect(`/${slug}/student`);

  const scope = {
    type: 'trainer' as const,
    gymId: gym.id,
    trainerId: user.id,
  };

  const [invoices, contracts] = await Promise.all([
    getInvoices(scope),
    getContracts(scope),
  ]);

  return (
    <div className="min-h-screen pb-24 md:pb-12 bg-background text-text-primary">
      <AppHeader role="personal" gymSlug={slug} />

      <main className="max-w-4xl mx-auto px-5 pt-6 space-y-5">
        <div>
          <h1 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary">
            Meu Financeiro
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Seus planos de personal, contratos e mensalidades dos seus alunos.
          </p>
        </div>

        <FinanceSummary invoices={invoices} contracts={contracts} />

        <SectionTabs
          ariaLabel="Seções do financeiro do personal"
          tabs={[
            {
              label: 'Planos',
              href: `/${slug}/trainer/financeiro/planos`,
              icon: 'credit-card',
            },
            {
              label: 'Contratos',
              href: `/${slug}/trainer/financeiro/contratos`,
              icon: 'file-text',
            },
            {
              label: 'Mensalidades',
              href: `/${slug}/trainer/financeiro/mensalidades`,
              icon: 'receipt',
            },
          ]}
        />

        {children}
      </main>
    </div>
  );
}