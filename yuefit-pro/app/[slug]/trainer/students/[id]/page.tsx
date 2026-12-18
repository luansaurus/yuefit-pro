import { redirect } from 'next/navigation';
import { connection } from 'next/server';

export const instant = false;

export default async function LegacyStudentDetailRedirect({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await connection();
  const { slug, id } = await params;
  redirect(`/${slug}/trainer/alunos/${id}/rotinas`);
}