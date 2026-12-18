import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrentGymMembership, getGymBySlug } from '@/lib/data/gym';
import StudentAssessmentsTab from '@/features/students/StudentAssessmentsTab';
import type { AssessmentRow } from '@/components/trainer/AddAssessmentButton';
import type { CalendarSession } from '@/components/WorkoutCalendar';

export const instant = false;

export default async function StudentAvaliacoesPage({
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

  const supabase = await createClient();
  const [{ data: measurements }, { data: rawSessions }] = await Promise.all([
    supabase
      .from('user_measurements')
      .select('*')
      .eq('user_id', studentId)
      .order('recorded_at', { ascending: true }),
    supabase
      .from('workout_sessions')
      .select(
        'id, started_at, completed_at, custom_name, workouts(name), workout_logs(id, is_partner)'
      )
      .eq('user_id', studentId)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(120),
  ]);

  const sessions: CalendarSession[] = (rawSessions ?? []).map((s) => ({
    id: s.id,
    started_at: s.started_at,
    completed_at: s.completed_at,
    workouts:
      (s.workouts as { name?: string | null } | null) ||
      (s.custom_name ? { name: s.custom_name } : null),
    workout_logs: s.workout_logs ?? [],
  }));

  return (
    <StudentAssessmentsTab
      studentId={studentId}
      trainerId={user.id}
      initialAssessments={(measurements as unknown as AssessmentRow[]) ?? []}
      sessions={sessions}
    />
  );
}