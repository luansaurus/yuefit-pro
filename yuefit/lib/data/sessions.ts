import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export async function getCompletedSessions(
  supabase: SupabaseClient<Database>,
  userId: string,
  partnerId: string | null,
  limit?: number
) {
  const orQuery = partnerId
    ? `user_id.eq.${userId},user_id.eq.${partnerId}`
    : `user_id.eq.${userId}`

  const { data: rawSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id, user_id, custom_name, cardio_type, cardio_minutes, cardio_distance, photo_path, started_at, completed_at,
      workouts (
        name,
        workout_exercises ( exercise_id, notes )
      ),
      workout_logs (
        id, weight, reps, is_partner, set_number, exercise_id,
        exercises ( name )
      )
    `)
    .or(orQuery)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  const filtered = (rawSessions || []).filter(
    (s: any) =>
      s.user_id === userId ||
      (s.user_id === partnerId &&
        Array.isArray(s.workout_logs) &&
        s.workout_logs.some((l: any) => l.is_partner))
  )

  return typeof limit === 'number' ? filtered.slice(0, limit) : filtered
}

export async function getOngoingSession(
  supabase: SupabaseClient<Database>,
  userId: string
) {
  const { data } = await supabase
    .from('workout_sessions')
    .select('workout_id')
    .eq('user_id', userId)
    .not('workout_id', 'is', null)
    .is('completed_at', null)
    .maybeSingle()

  return data
}