import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getBillingPlans } from '@/lib/data/billing';
import { getContracts } from '@/lib/data/contracts';
import { getInvoices } from '@/lib/data/invoices';
import ContractsPanel from '@/features/finance/ContractsPanel';
import InvoicesPanel from '@/features/finance/InvoicesPanel';

export const instant = false;

export default async function StudentFinanceiroPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await connection();
  const { slug, id: studentId } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const { user } = await getCurrentGymMembership(gym.id);
  if (!user) redirect(`/${slug}/login`);

  const scope = {
    type: 'trainer' as const,
    gymId: gym.id,
    trainerId: user.id,
  };

  const supabase = await createClient();
  const [{ data: student }, plans, invoices, contracts] = await Promise.all([
    supabase
      .from('users')
      .select('id, name, email, phone')
      .eq('id', studentId)
      .single(),
    getBillingPlans(scope, { onlyActive: true }),
    getInvoices(scope, { studentId }),
    getContracts(scope, { studentId }),
  ]);

  if (!student) notFound();

  const studentOption = {
    id: student.id,
    name: student.name,
    email: student.email ?? '',
    phone: student.phone,
    is_student: true,
    is_admin: false,
    is_personal: false,
    is_super_admin: false,
  };

  return (
    <div className="space-y-5">
      <InvoicesPanel
        scope={scope}
        gymSlug={gym.slug}
        providerName={gym.name}
        students={[studentOption]}
        plans={plans}
        contracts={contracts}
        initialInvoices={invoices}
        lockedStudentId={student.id}
      />
      <ContractsPanel
        scope={scope}
        gymSlug={gym.slug}
        providerName={gym.name}
        students={[studentOption]}
        plans={plans}
        initialContracts={contracts}
        lockedStudentId={student.id}
      />
    </div>
  );
}