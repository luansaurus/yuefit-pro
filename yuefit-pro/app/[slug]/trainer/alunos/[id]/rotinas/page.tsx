import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGymBySlug } from '@/lib/data/gym';
import StudentRoutinesTab, {
  type RoutineWithWorkouts,
} from '@/features/students/StudentRoutinesTab';

export const instant = false;

export default async function StudentRotinasPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await connection();
  const { slug, id: studentId } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const supabase = await createClient();
  const { data: routines } = await supabase
    .from('routines')
    .select(
      'id, name, is_active, created_at, workouts(id, routine_id, name, is_duo, target_days, created_at, workout_exercises(id, target_sets, target_reps, technique, sort_order, notes, exercises(name, muscle_group)))'
    )
    .eq('gym_id', gym.id)
    .eq('user_id', studentId)
    .order('created_at', { ascending: false });

  return (
    <StudentRoutinesTab
      gymId={gym.id}
      gymSlug={gym.slug}
      studentId={studentId}
      initialRoutines={(routines as unknown as RoutineWithWorkouts[]) ?? []}
    />
  );
}