import type { Database } from '@/lib/supabase/database.types'

type Tables = Database['public']['Tables']

// Tipos das tabelas do banco
export type UserProfile = Tables['users']['Row']
export type Routine = Tables['routines']['Row']
export type Workout = Tables['workouts']['Row']
export type WorkoutExercise = Tables['workout_exercises']['Row']
export type Exercise = Tables['exercises']['Row']
export type WorkoutSession = Tables['workout_sessions']['Row']
export type WorkoutLog = Tables['workout_logs']['Row']

// Tipos de inserção/atualização (úteis em forms e mutations)
export type WorkoutLogInsert = Tables['workout_logs']['Insert']
export type WorkoutSessionInsert = Tables['workout_sessions']['Insert']

// Tipos do formulário de ficha (RoutineForm)
export type ExerciseInput = {
  id: string
  name: string
  sets: string
  reps: string
  technique: string
  notes: string
}

export type WorkoutInput = {
  id: string
  name: string
  targetDays: number[]
  isDuo: boolean
  exercises: ExerciseInput[]
}