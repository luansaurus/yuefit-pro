import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getContractById } from '@/lib/data/contracts';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import PrintControls from '@/features/finance/contracts/PrintControls';

export const instant = false;

export default async function PrintContractPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await connection();

  const { slug, id } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const { user, permissions } = await getCurrentGymMembership(gym.id);
  if (!user) {
    redirect(`/${slug}/login`);
  }

  const contract = await getContractById(id);
  if (!contract || contract.gym_id !== gym.id) {
    notFound();
  }

  const isOwnerStudent = contract.student_id === user.id;
  const isOwnerTrainer =
    permissions.isPersonal && contract.trainer_id === user.id;
  const canView =
    permissions.isSuperAdmin ||
    permissions.isAdmin ||
    isOwnerStudent ||
    isOwnerTrainer;

  if (!canView) {
    redirect(`/${slug}`);
  }

  const studentName = contract.student?.name || 'Aluno';
  const validSignature =
    contract.signature_data_url &&
    contract.signature_data_url.startsWith('data:image/png;base64,')
      ? contract.signature_data_url
      : null;

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PrintControls />

      <article className="mx-auto max-w-3xl px-8 py-10 print:px-0 print:py-0">
        <header className="mb-6 border-b border-neutral-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            {gym.name}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-neutral-900">
            {contract.title}
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Aluno: {studentName}
            {contract.student?.email ? ` • ${contract.student.email}` : ''}
          </p>
        </header>

        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-neutral-800">
          {contract.content}
        </pre>

        <footer className="mt-10 border-t border-neutral-300 pt-5 text-xs text-neutral-600">
          {contract.status === 'signed' && validSignature ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={validSignature}
                alt={`Assinatura eletrônica de ${studentName}`}
                className="max-h-24 object-contain"
              />
              <p>
                Assinado eletronicamente por <strong>{studentName}</strong>
                {contract.signed_at
                  ? ` em ${new Date(contract.signed_at).toLocaleString('pt-BR')}`
                  : ''}
                .
              </p>
              {contract.content_hash && (
                <p className="break-all font-mono text-[11px] text-neutral-500">
                  Hash SHA-256: {contract.content_hash}
                </p>
              )}
            </div>
          ) : (
            <p>Status: Aguardando assinatura eletrônica do aluno.</p>
          )}
        </footer>
      </article>
    </div>
  );
}