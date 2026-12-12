import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export async function getActiveRoutine(
  supabase: SupabaseClient<Database>,
  userId: string,
  partnerId: string | null
) {
  let query = supabase
    .from('routines')
    .select(`
      id,
      name,
      created_at,
      workouts (
        id,
        name,
        target_days,
        is_duo,
        workout_exercises (
          sort_order,
          target_sets,
          target_reps,
          notes,
          technique,
          exercises (name)
        )
      )
    `)
    .order('created_at', { ascending: false })
    .limit(1)

  if (partnerId) {
    query = query.or(`user_id.eq.${userId},user_id.eq.${partnerId}`)
  } else {
    query = query.eq('user_id', userId)
  }

  const { data } = await query.maybeSingle()
  return data
}