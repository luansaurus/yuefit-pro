import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getGymBySlug } from '@/lib/data/gym';
import TrainerAlunosHeader from '@/features/students/TrainerAlunosHeader';

export default async function TrainerAlunosLayout({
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

  return (
    <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
      <TrainerAlunosHeader slug={slug} gymName={gym.name} />
      {children}
    </main>
  );
}