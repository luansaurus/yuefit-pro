import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import { getAiImportAccess } from '@/lib/data/entitlements';
import { getTrainerStudents } from '@/lib/data/trainerStudents';
import BatchRoutinesTab from '@/components/trainer/BatchRoutinesTab';

export const instant = false;

export default async function TrainerBatchRoutinesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const { user } = await getCurrentGymMembership(gym.id);
  if (!user) redirect(`/${slug}/login`);

  const [students, aiAccess] = await Promise.all([
    getTrainerStudents(gym.id),
    getAiImportAccess(gym.id, user.id),
  ]);
  const myStudents = students.filter((s) => s.trainerId === user.id);

  return (
    <BatchRoutinesTab
      gymId={gym.id}
      students={myStudents}
      aiImportAllowed={aiAccess.allowed}
    />
  );
}