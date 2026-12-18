import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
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

  const students = await getTrainerStudents(gym.id);
  const myStudents = students.filter((s) => s.trainerId === user.id);

  return <BatchRoutinesTab gymId={gym.id} students={myStudents} />;
}