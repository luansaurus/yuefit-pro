'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { ExerciseInput, WorkoutInput } from '@/types'
import { useToast } from '@/contexts/ToastContext'

export type DbExercise = {
  name: string
  muscle_group: string | null
}

type UseRoutineFormOptions = {
  routineId?: string
  targetUserId?: string
  extraTargetUserIds?: string[]
  gymId?: string
  redirectTo?: string
}

export function useRoutineForm(options?: string | UseRoutineFormOptions) {
  const opts: UseRoutineFormOptions =
    typeof options === 'string' ? { routineId: options } : options || {}

  const {
    routineId,
    targetUserId,
    extraTargetUserIds = [],
    gymId,
    redirectTo = '/routines',
  } = opts

  const router = useRouter()
  const isEditing = !!routineId
  const supabase = createClient()
  const toast = useToast()
  const [fetching, setFetching] = useState(true)
  const [loading, setLoading] = useState(false)
  const [routineName, setRoutineName] = useState('')
  const [workouts, setWorkouts] = useState<WorkoutInput[]>([])
  const [activeWorkoutId, setActiveWorkoutId] = useState('')

  const [dbExercises, setDbExercises] = useState<DbExercise[]>([])
  const [draggedExerciseId, setDraggedExerciseId] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      const { data: exData } = await supabase
        .from('exercises')
        .select('name, muscle_group')
        .order('name')
      if (exData) setDbExercises(exData)

      if (isEditing && routineId) {
        const { data, error } = await supabase
          .from('routines')
          .select(`
            name,
            workouts (
              id, name, target_days, is_duo, created_at,
              workout_exercises (
                target_sets, target_reps, technique, sort_order, notes,
                exercises (name)
              )
            )
          `)
          .eq('id', routineId)
          .single()

        if (error || !data) {
          toast.error('Erro ao carregar ficha.')
          router.push(redirectTo)
          return
        }

        setRoutineName(data.name)

        if (data.workouts && data.workouts.length > 0) {
          const sortedWorkouts = data.workouts.sort(
            (a: any, b: any) =>
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          )

          const mappedWorkouts: WorkoutInput[] = sortedWorkouts.map((w: any) => ({
            id: w.id,
            name: w.name,
            targetDays: w.target_days || [],
            isDuo: !!w.is_duo,
            exercises: (w.workout_exercises || [])
              .sort((a: any, b: any) => a.sort_order - b.sort_order)
              .map((we: any) => ({
                id: crypto.randomUUID(),
                name: we.exercises?.name || '',
                sets: we.target_sets.toString(),
                reps: we.target_reps,
                technique: we.technique || 'Padrão',
                notes: we.notes || '',
              })),
          }))
          setWorkouts(mappedWorkouts)
          setActiveWorkoutId(mappedWorkouts[0].id)
        }
      } else {
        const initialId = 'temp-' + crypto.randomUUID()
        setWorkouts([
          {
            id: initialId,
            name: 'Treino A',
            targetDays: [],
            isDuo: false,
            exercises: [
              {
                id: crypto.randomUUID(),
                name: '',
                sets: '4',
                reps: '10-12',
                technique: 'Padrão',
                notes: '',
              },
            ],
          },
        ])
        setActiveWorkoutId(initialId)
      }
      setFetching(false)
    }

    loadData()
  }, [routineId, isEditing, supabase, router, redirectTo])

  const applyImportedRoutine = (name: string, importedWorkouts: WorkoutInput[]) => {
    setRoutineName(name)
    setWorkouts(importedWorkouts)
    if (importedWorkouts.length > 0) {
      setActiveWorkoutId(importedWorkouts[0].id)
    }
  }

  const handleAddWorkout = () => {
    const newId = 'temp-' + crypto.randomUUID()
    const nextLetter = String.fromCharCode(65 + workouts.length)
    setWorkouts([
      ...workouts,
      { id: newId, name: `Treino ${nextLetter}`, targetDays: [], isDuo: false, exercises: [] },
    ])
    setActiveWorkoutId(newId)
  }

  const handleRemoveWorkout = (id: string) => {
    if (workouts.length > 1) {
      const filtered = workouts.filter((w) => w.id !== id)
      setWorkouts(filtered)
      if (activeWorkoutId === id) setActiveWorkoutId(filtered[0].id)
    }
  }

  const updateWorkout = (id: string, field: keyof WorkoutInput, value: any) => {
    setWorkouts(workouts.map((w) => (w.id === id ? { ...w, [field]: value } : w)))
  }

  const toggleDay = (workoutId: string, dayValue: number) => {
    setWorkouts(
      workouts.map((w) => {
        if (w.id === workoutId) {
          const days = w.targetDays.includes(dayValue)
            ? w.targetDays.filter((d) => d !== dayValue)
            : [...w.targetDays, dayValue].sort()
          return { ...w, targetDays: days }
        }
        return w
      })
    )
  }

  const handleAddExercise = (workoutId: string) => {
    setWorkouts(
      workouts.map((w) =>
        w.id === workoutId
          ? {
              ...w,
              exercises: [
                ...w.exercises,
                {
                  id: crypto.randomUUID(),
                  name: '',
                  sets: '4',
                  reps: '10-12',
                  technique: 'Padrão',
                  notes: '',
                },
              ],
            }
          : w
      )
    )
  }

  const handleRemoveExercise = (workoutId: string, exerciseId: string) => {
    setWorkouts(
      workouts.map((w) =>
        w.id === workoutId && w.exercises.length > 1
          ? { ...w, exercises: w.exercises.filter((e) => e.id !== exerciseId) }
          : w
      )
    )
  }

  const updateExercise = (
    workoutId: string,
    exerciseId: string,
    field: keyof ExerciseInput,
    value: string
  ) => {
    setWorkouts(
      workouts.map((w) =>
        w.id === workoutId
          ? {
              ...w,
              exercises: w.exercises.map((e) =>
                e.id === exerciseId ? { ...e, [field]: value } : e
              ),
            }
          : w
      )
    )
  }

  const handleDragStart = (e: React.DragEvent, exerciseId: string) => {
    setDraggedExerciseId(exerciseId)
    e.currentTarget.classList.add('opacity-50', 'scale-[0.98]')
  }

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedExerciseId(null)
    e.currentTarget.classList.remove('opacity-50', 'scale-[0.98]')
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent, targetExerciseId: string, workoutId: string) => {
    e.preventDefault()
    if (!draggedExerciseId || draggedExerciseId === targetExerciseId) return

    setWorkouts((currentWorkouts) =>
      currentWorkouts.map((w) => {
        if (w.id !== workoutId) return w

        const newExercises = [...w.exercises]
        const draggedIndex = newExercises.findIndex((ex) => ex.id === draggedExerciseId)
        const targetIndex = newExercises.findIndex((ex) => ex.id === targetExerciseId)

        const [draggedItem] = newExercises.splice(draggedIndex, 1)
        newExercises.splice(targetIndex, 0, draggedItem)

        return { ...w, exercises: newExercises }
      })
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const payload = workouts.map((w) => ({
        id: w.id,
        name: w.name,
        targetDays: w.targetDays,
        isDuo: w.isDuo,
        exercises: w.exercises.map(({ name, sets, reps, technique, notes }) => ({
          name,
          sets,
          reps,
          technique,
          notes,
        })),
      }))

      let replicatedCount = 0

      if (targetUserId && gymId) {
        const { error } = await supabase.rpc('save_routine_for_student', {
          p_routine_id: (isEditing && routineId ? routineId : null) as unknown as string,
          p_target_user_id: targetUserId,
          p_gym_id: gymId,
          p_name: routineName,
          p_workouts: payload,
        })
        if (error) throw error

        if (!isEditing && extraTargetUserIds.length > 0) {
          const uniqueExtras = Array.from(
            new Set(extraTargetUserIds.filter((id) => id !== targetUserId))
          )

          for (const extraId of uniqueExtras) {
            const clonedPayload = payload.map((w) => ({
              ...w,
              id: 'temp-' + crypto.randomUUID(),
            }))

            const { error: extraError } = await supabase.rpc(
              'save_routine_for_student',
              {
                p_routine_id: null as unknown as string,
                p_target_user_id: extraId,
                p_gym_id: gymId,
                p_name: routineName,
                p_workouts: clonedPayload,
              }
            )
            if (extraError) throw extraError
            replicatedCount += 1
          }
        }
      } else {
        const { error } = await supabase.rpc('save_routine', {
          p_routine_id: (isEditing && routineId ? routineId : null) as unknown as string,
          p_name: routineName,
          p_workouts: payload,
        })
        if (error) throw error
      }

      if (isEditing) {
        toast.success('Ficha atualizada!')
      } else if (replicatedCount > 0) {
        toast.success(
          `Ficha salva e replicada para ${replicatedCount + 1} alunos!`
        )
      } else {
        toast.success('Ficha salva com sucesso!')
      }

      router.push(redirectTo)
      router.refresh()
    } catch (error: any) {
      toast.error('Erro ao salvar: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const activeWorkout = workouts.find((w) => w.id === activeWorkoutId)

  return {
    isEditing,
    fetching,
    loading,
    routineName,
    setRoutineName,
    workouts,
    activeWorkoutId,
    setActiveWorkoutId,
    activeWorkout,
    dbExercises,
    draggedExerciseId,
    applyImportedRoutine,
    handleAddWorkout,
    handleRemoveWorkout,
    updateWorkout,
    toggleDay,
    handleAddExercise,
    handleRemoveExercise,
    updateExercise,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    handleSubmit,
  }
}