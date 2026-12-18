import 'server-only';

import { createClient } from '@/lib/supabase/server';
import type { TrainerStudentItem } from '@/features/students/types';

export async function getTrainerStudents(
  gymId: string
): Promise<TrainerStudentItem[]> {
  const supabase = await createClient();

  const { data: rawStudents, error: studentsError } = await supabase
    .from('gym_members')
    .select(
      'user_id, trainer_id, status, schedule_days, schedule_time, users!gym_members_user_id_fkey(id, name, email, phone, avatar_url, is_super_admin)'
    )
    .eq('gym_id', gymId)
    .eq('is_student', true)
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (studentsError) {
    throw new Error(`Erro ao buscar alunos: ${studentsError.message}`);
  }

  const rows = rawStudents ?? [];
  const studentIds = rows.map((r) => r.user_id);

  const sessionsByUser = new Map<
    string,
    { count: number; lastCompletedAt: string | null }
  >();
  const planByUser = new Map<string, string>();

  if (studentIds.length > 0) {
    const [{ data: sessions }, { data: contracts }] = await Promise.all([
      supabase
        .from('workout_sessions')
        .select('user_id, completed_at')
        .in('user_id', studentIds)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false }),
      supabase
        .from('student_contracts')
        .select('student_id, billing_plan_id, billing_plans(name)')
        .eq('gym_id', gymId)
        .in('student_id', studentIds)
        .neq('status', 'canceled')
        .not('billing_plan_id', 'is', null)
        .order('created_at', { ascending: false }),
    ]);

    for (const s of sessions ?? []) {
      const current = sessionsByUser.get(s.user_id);
      if (!current) {
        sessionsByUser.set(s.user_id, {
          count: 1,
          lastCompletedAt: s.completed_at,
        });
      } else {
        current.count += 1;
      }
    }

    for (const c of contracts ?? []) {
      if (planByUser.has(c.student_id)) continue;
      const planRel = Array.isArray(c.billing_plans)
        ? c.billing_plans[0]
        : c.billing_plans;
      if (planRel?.name) {
        planByUser.set(c.student_id, planRel.name);
      }
    }
  }

  const result: TrainerStudentItem[] = [];

  for (const row of rows) {
    const u = Array.isArray(row.users) ? row.users[0] : row.users;
    if (!u || u.is_super_admin) continue;

    const stats = sessionsByUser.get(row.user_id);
    const scheduleDays = Array.isArray(row.schedule_days)
      ? row.schedule_days.filter((d): d is string => typeof d === 'string')
      : [];
    const scheduleTime =
      typeof row.schedule_time === 'string' && row.schedule_time.trim()
        ? row.schedule_time.trim()
        : null;

    result.push({
      userId: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      avatarUrl: u.avatar_url,
      trainerId: row.trainer_id,
      workoutsCount: stats?.count ?? 0,
      lastWorkoutAt: stats?.lastCompletedAt ?? null,
      planName: planByUser.get(u.id) ?? null,
      scheduleDays,
      scheduleTime,
    });
  }

  return result;
}