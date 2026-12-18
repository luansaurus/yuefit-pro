'use server';

import { createClient } from '@/lib/supabase/server';

export async function canStudentEditOwnRoutines(
  gymId: string,
  userId: string
): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('gym_members')
    .select('can_edit_own_routines, is_admin, is_personal')
    .eq('gym_id', gymId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (!data) return false;
  if (data.is_admin || data.is_personal) return true;
  return Boolean(data.can_edit_own_routines);
}

export async function setStudentRoutineEdit(
  gymId: string,
  studentId: string,
  value: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('set_student_routine_edit', {
    p_gym_id: gymId,
    p_student_id: studentId,
    p_value: value,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}