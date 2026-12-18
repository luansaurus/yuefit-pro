import { redirect } from 'next/navigation';
import { connection } from 'next/server';

export const instant = false;

export default async function TrainerFinanceiroIndexPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  redirect(`/${slug}/trainer/financeiro/planos`);
}