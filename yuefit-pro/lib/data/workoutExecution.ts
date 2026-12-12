import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export type ExecutionExercise = {
  id: string
  name: string
  technique: string | null
  notes: string | null
  target_sets: number
  target_reps: string
}

export type ExecutionWorkout = {
  id: string
  routine_id: string
  name: string
  is_duo: boolean
  exercises: ExecutionExercise[]
}

export type LastLogsByExercise = Record<
  string,
  {
    personal?: { weight: string; reps: string }
    partner?: { weight: string; reps: string }
  }
>

export async function getWorkoutWithExercises(
  supabase: SupabaseClient<Database>,
  workoutId: string
): Promise<ExecutionWorkout | null> {
  const { data: workoutData, error } = await supabase
    .from('workouts')
    .select(`
      id, name, is_duo, routine_id,
      workout_exercises (
        target_sets, target_reps, technique, notes,
        exercises (id, name)
      )
    `)
    .eq('id', workoutId)
    .single()

  if (error || !workoutData) {
    return null
  }

  const exercises: ExecutionExercise[] = (workoutData.workout_exercises || [])
    .filter((we: any) => Boolean(we.exercises))
    .map((we: any) => ({
      id: we.exercises.id,
      name: we.exercises.name,
      technique: we.technique,
      notes: we.notes,
      target_sets: we.target_sets,
      target_reps: we.target_reps,
    }))

  return {
    id: workoutData.id,
    routine_id: workoutData.routine_id,
    name: workoutData.name,
    is_duo: !!workoutData.is_duo,
    exercises,
  }
}

export async function getOpenSession(
  supabase: SupabaseClient<Database>,
  workoutId: string,
  userId: string
): Promise<{
  sessionId: string | null
  loadedLogs: Record<string, Record<number, any>>
  loadedLogIds: Record<string, Record<number, any>>
}> {
  const loadedLogs: Record<string, Record<number, any>> = {}
  const loadedLogIds: Record<string, Record<number, any>> = {}

  const { data: sessionData } = await supabase
    .from('workout_sessions')
    .select('id')
    .eq('workout_id', workoutId)
    .eq('user_id', userId)
    .is('completed_at', null)
    .maybeSingle()

  if (!sessionData) {
    return { sessionId: null, loadedLogs, loadedLogIds }
  }

  const { data: dbLogs } = await supabase
    .from('workout_logs')
    .select('*')
    .eq('session_id', sessionData.id)

  if (dbLogs) {
    dbLogs.forEach((log) => {
      const exId = log.exercise_id
      const sIdx = log.set_number - 1

      if (!loadedLogs[exId]) loadedLogs[exId] = {}
      if (!loadedLogs[exId][sIdx]) loadedLogs[exId][sIdx] = {}
      if (!loadedLogIds[exId]) loadedLogIds[exId] = {}
      if (!loadedLogIds[exId][sIdx]) loadedLogIds[exId][sIdx] = {}

      if (log.is_partner) {
        loadedLogs[exId][sIdx].partnerWeight = log.weight.toString()
        loadedLogs[exId][sIdx].partnerReps = log.reps.toString()
        loadedLogIds[exId][sIdx].partner = log.id
      } else {
        loadedLogs[exId][sIdx].weight = log.weight.toString()
        loadedLogs[exId][sIdx].reps = log.reps.toString()
        loadedLogIds[exId][sIdx].personal = log.id
      }
    })
  }

  return {
    sessionId: sessionData.id,
    loadedLogs,
    loadedLogIds,
  }
}

export async function getLastLogsByExercise(
  supabase: SupabaseClient<Database>,
  exerciseIds: string[],
  userId: string,
  excludeSessionId?: string | null
): Promise<LastLogsByExercise> {
  if (exerciseIds.length === 0) return {}

  let query = supabase
    .from('workout_logs')
    .select('exercise_id, session_id, weight, reps, is_partner, created_at, workout_sessions!inner(user_id, completed_at)')
    .in('exercise_id', exerciseIds)
    .eq('workout_sessions.user_id', userId)
    .not('workout_sessions.completed_at', 'is', null)
    .order('created_at', { ascending: false })
    .limit(200)

  if (excludeSessionId) {
    query = query.neq('session_id', excludeSessionId)
  }

  const { data: historyData } = await query

  const lastLogsRecord: LastLogsByExercise = {}

  if (historyData) {
    historyData.forEach((log: any) => {
      if (!lastLogsRecord[log.exercise_id]) lastLogsRecord[log.exercise_id] = {}

      if (log.is_partner && !lastLogsRecord[log.exercise_id].partner) {
        lastLogsRecord[log.exercise_id].partner = {
          weight: String(log.weight),
          reps: String(log.reps),
        }
      } else if (!log.is_partner && !lastLogsRecord[log.exercise_id].personal) {
        lastLogsRecord[log.exercise_id].personal = {
          weight: String(log.weight),
          reps: String(log.reps),
        }
      }
    })
  }

  return lastLogsRecord
}