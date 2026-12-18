'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  getWorkoutWithExercises,
  getOpenSession,
  getLastLogsByExercise,
  type ExecutionWorkout,
  type LastLogsByExercise,
} from '@/lib/data/workoutExecution'
import { useToast } from '@/contexts/ToastContext'

export type SetLog = {
  weight?: string
  reps?: string
  partnerWeight?: string
  partnerReps?: string
}

export type SetLogIds = {
  personal?: string
  partner?: string
}

export type WorkoutLogsState = Record<string, Record<number, SetLog>>
export type WorkoutLogIdsState = Record<string, Record<number, SetLogIds>>

type LogRow = {
  id: string
  session_id: string
  exercise_id: string
  set_number: number
  weight: number
  reps: number
  is_partner: boolean
}

type UseWorkoutSessionOptions = {
  targetUserId?: string | null
  redirectTo?: string
}

function hasPersistedLogsForExercise(
  exerciseLogIds: Record<number, SetLogIds> | undefined
): boolean {
  if (!exerciseLogIds) return false
  return Object.values(exerciseLogIds).some(
    (setIds) => Boolean(setIds?.personal || setIds?.partner)
  )
}

export function useWorkoutSession(
  workoutId: string,
  options?: UseWorkoutSessionOptions
) {
  const targetUserId = options?.targetUserId || null
  const redirectTo = options?.redirectTo || '/'

  const router = useRouter()
  const supabase = createClient()
  const toast = useToast()

  const isLocalActionRef = useRef(false)

  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savingStatus, setSavingStatus] = useState<string>('')
  const [canceling, setCanceling] = useState(false)
  const [workout, setWorkout] = useState<ExecutionWorkout | null>(null)

  const [existingSessionId, setExistingSessionId] = useState<string | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isDuoMode, setIsDuoMode] = useState(false)

  const [savedExercises, setSavedExercises] = useState<Record<string, boolean>>({})
  const [savingExercise, setSavingExercise] = useState<Record<string, boolean>>({})

  const [unlockedReps, setUnlockedReps] = useState<Record<string, Record<number, boolean>>>({})
  const [unlockedSets, setUnlockedSets] = useState<Record<string, Record<number, boolean>>>({})

  const [logs, setLogs] = useState<WorkoutLogsState>({})
  const [logIds, setLogIds] = useState<WorkoutLogIdsState>({})
  const [previousLogs, setPreviousLogs] = useState<LastLogsByExercise>({})

  const [hasCardio, setHasCardio] = useState(false)
  const [cardioType, setCardioType] = useState('')
  const [cardioMinutes, setCardioMinutes] = useState('')
  const [cardioDistance, setCardioDistance] = useState('')

  useEffect(() => {
    let active = true

    async function loadWorkoutAndSession() {
      setLoading(true)
      setCanceling(false)
      setStarting(false)
      setSaving(false)
      setSavingStatus('')
      setSessionId(null)
      setExistingSessionId(null)
      setSavedExercises({})
      setSavingExercise({})
      setUnlockedReps({})
      setUnlockedSets({})
      isLocalActionRef.current = false

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user || !active) return

      const effectiveUserId = targetUserId || user.id

      const workoutData = await getWorkoutWithExercises(supabase, workoutId)
      if (!active) return

      if (!workoutData) {
        setWorkout(null)
        setLoading(false)
        return
      }

      setWorkout(workoutData)
      setIsDuoMode(workoutData.is_duo)

      const {
        sessionId: openId,
        loadedLogs,
        loadedLogIds,
      } = await getOpenSession(supabase, workoutId, effectiveUserId)
      if (!active) return

      if (openId) {
        setExistingSessionId(openId)
      }

      const exerciseIds = workoutData.exercises.map((e) => e.id)
      const lastLogsRecord = await getLastLogsByExercise(
        supabase,
        exerciseIds,
        effectiveUserId,
        openId
      )
      if (!active) return

      setPreviousLogs(lastLogsRecord)

      const typedLoadedLogIds = loadedLogIds as WorkoutLogIdsState
      const initialLogs: WorkoutLogsState = {}
      const initialSavedExercises: Record<string, boolean> = {}

      workoutData.exercises.forEach((ex) => {
        initialLogs[ex.id] = {}
        const defaultReps = ex.target_reps.match(/\d+/)?.[0] || ''

        if (openId && hasPersistedLogsForExercise(typedLoadedLogIds[ex.id])) {
          initialSavedExercises[ex.id] = true
        }

        for (let i = 0; i < ex.target_sets; i++) {
          const currentLog: SetLog = loadedLogs[ex.id]?.[i] || {}
          const prevPersonal = lastLogsRecord[ex.id]?.personal
          const prevPartner = lastLogsRecord[ex.id]?.partner

          initialLogs[ex.id][i] = {
            weight: currentLog.weight || prevPersonal?.weight || '',
            reps: currentLog.reps || prevPersonal?.reps || defaultReps,
            partnerWeight: currentLog.partnerWeight || prevPartner?.weight || '',
            partnerReps: currentLog.partnerReps || prevPartner?.reps || defaultReps,
          }
        }
      })

      setLogs(initialLogs)
      setLogIds(typedLoadedLogIds)
      setSavedExercises(initialSavedExercises)
      setLoading(false)
    }

    loadWorkoutAndSession()

    return () => {
      active = false
      setCanceling(false)
      setStarting(false)
      setSaving(false)
    }
  }, [workoutId, targetUserId, supabase])

  // Realtime: sincroniza séries e estado da sessão entre Personal e Aluno / Dupla
  useEffect(() => {
    if (!sessionId) return

    const channel = supabase
      .channel(`workout-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workout_logs',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const row = payload.new as Partial<LogRow> | null
          if (!row?.exercise_id || typeof row.set_number !== 'number') return

          const exId = row.exercise_id
          const setIndex = row.set_number - 1
          const isPartner = Boolean(row.is_partner)

          setLogs((prev) => {
            const exerciseLogs = { ...(prev[exId] || {}) }
            const currentSet = { ...(exerciseLogs[setIndex] || {}) }

            if (isPartner) {
              currentSet.partnerWeight = String(row.weight ?? '')
              currentSet.partnerReps = String(row.reps ?? '')
            } else {
              currentSet.weight = String(row.weight ?? '')
              currentSet.reps = String(row.reps ?? '')
            }

            return {
              ...prev,
              [exId]: {
                ...exerciseLogs,
                [setIndex]: currentSet,
              },
            }
          })

          if (row.id) {
            const logIdKey = isPartner ? 'partner' : 'personal'
            setLogIds((prev) => ({
              ...prev,
              [exId]: {
                ...(prev[exId] || {}),
                [setIndex]: {
                  ...(prev[exId]?.[setIndex] || {}),
                  [logIdKey]: row.id,
                },
              },
            }))
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'workout_sessions',
          filter: `id=eq.${sessionId}`,
        },
        (payload) => {
          const updated = payload.new as { completed_at?: string | null } | null
          if (updated?.completed_at && !isLocalActionRef.current) {
            toast.success('Treino finalizado em outro dispositivo!')
            router.replace(redirectTo)
            router.refresh()
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'workout_sessions',
          filter: `id=eq.${sessionId}`,
        },
        () => {
          if (!isLocalActionRef.current) {
            toast.info('Treino descartado em outro dispositivo.')
            router.replace(redirectTo)
            router.refresh()
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionId, redirectTo, router, supabase, toast])

  const handleStartWorkout = async () => {
    if (!workout || starting) return
    setStarting(true)

    if (existingSessionId) {
      setSessionId(existingSessionId)
      setStarting(false)
      return
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setStarting(false)
      return
    }

    const effectiveUserId = targetUserId || user.id

    // Re-verifica se outro dispositivo acabou de abrir sessão para este treino
    const { data: alreadyOpen } = await supabase
      .from('workout_sessions')
      .select('id')
      .eq('user_id', effectiveUserId)
      .eq('workout_id', workoutId)
      .is('completed_at', null)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (alreadyOpen?.id) {
      setExistingSessionId(alreadyOpen.id)
      setSessionId(alreadyOpen.id)
      setStarting(false)
      return
    }

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({ user_id: effectiveUserId, workout_id: workoutId })
      .select('id')
      .single()

    if (data && !error) {
      setExistingSessionId(data.id)
      setSessionId(data.id)
    } else if (error) {
      toast.error('Erro ao iniciar treino: ' + error.message)
    }

    setStarting(false)
  }

  const handleCancelWorkout = async (): Promise<boolean> => {
    if (!sessionId) {
      setCanceling(false)
      router.replace(redirectTo)
      router.refresh()
      return true
    }

    setCanceling(true)
    isLocalActionRef.current = true

    const { error } = await supabase
      .from('workout_sessions')
      .delete()
      .eq('id', sessionId)

    if (error) {
      isLocalActionRef.current = false
      console.error('Erro ao descartar treino:', error)
      toast.error('Erro ao descartar treino: ' + error.message)
      setCanceling(false)
      return false
    }

    setSessionId(null)
    setExistingSessionId(null)
    setSavedExercises({})
    setCanceling(false)
    router.replace(redirectTo)
    router.refresh()
    return true
  }

  const updateLog = (
    exerciseId: string,
    setIndex: number,
    field: keyof SetLog,
    value: string
  ) => {
    if (savedExercises[exerciseId]) return
    const exercise = workout?.exercises.find((e) => e.id === exerciseId)
    const totalSets = exercise?.target_sets || 1

    setLogs((prev) => {
      const exerciseLogs = { ...(prev[exerciseId] || {}) }
      exerciseLogs[setIndex] = {
        ...(exerciseLogs[setIndex] || {}),
        [field]: value,
      }

      if (setIndex === 0) {
        for (let i = 1; i < totalSets; i++) {
          if (!unlockedSets[exerciseId]?.[i]) {
            exerciseLogs[i] = {
              ...(exerciseLogs[i] || {}),
              [field]: value,
            }
          }
        }
      }

      return {
        ...prev,
        [exerciseId]: exerciseLogs,
      }
    })
  }

  const mergeNewLogIds = (newIds: WorkoutLogIdsState) => {
    if (Object.keys(newIds).length === 0) return
    setLogIds((prev) => {
      const next = { ...prev }
      for (const exId of Object.keys(newIds)) {
        next[exId] = { ...(next[exId] || {}) }
        for (const sIdxStr of Object.keys(newIds[exId])) {
          const sIdx = Number(sIdxStr)
          next[exId][sIdx] = {
            ...(next[exId][sIdx] || {}),
            ...newIds[exId][sIdx],
          }
        }
      }
      return next
    })
  }

  const buildRowForSet = (
    exerciseId: string,
    setIndex: number,
    isPartner: boolean,
    forceZero: boolean,
    newIdsCollector: WorkoutLogIdsState
  ): LogRow | null => {
    if (!sessionId) return null
    const setData = logs[exerciseId]?.[setIndex] || {}

    const rawWeight = isPartner ? setData.partnerWeight : setData.weight
    const rawReps = isPartner ? setData.partnerReps : setData.reps

    if (!forceZero && (!rawWeight || !rawReps)) return null

    const finalWeight =
      rawWeight !== undefined && rawWeight !== '' ? parseFloat(rawWeight) : 0
    const finalReps =
      rawReps !== undefined && rawReps !== '' ? parseInt(rawReps, 10) : 0

    const logIdKey = isPartner ? 'partner' : 'personal'
    let id = logIds[exerciseId]?.[setIndex]?.[logIdKey]

    if (!id) {
      id = crypto.randomUUID()
      if (!newIdsCollector[exerciseId]) newIdsCollector[exerciseId] = {}
      if (!newIdsCollector[exerciseId][setIndex])
        newIdsCollector[exerciseId][setIndex] = {}
      newIdsCollector[exerciseId][setIndex][logIdKey] = id
    }

    return {
      id,
      session_id: sessionId,
      exercise_id: exerciseId,
      set_number: setIndex + 1,
      weight: finalWeight,
      reps: finalReps,
      is_partner: isPartner,
    }
  }

  const buildLogRows = (exerciseIds: string[], forceZero: boolean): LogRow[] => {
    if (!sessionId || !workout) return []
    const rows: LogRow[] = []
    const newIds: WorkoutLogIdsState = {}

    for (const exerciseId of exerciseIds) {
      const ex = workout.exercises.find((e) => e.id === exerciseId)
      if (!ex) continue

      for (let i = 0; i < ex.target_sets; i++) {
        const personalRow = buildRowForSet(
          exerciseId,
          i,
          false,
          forceZero,
          newIds
        )
        if (personalRow) rows.push(personalRow)

        if (isDuoMode) {
          const partnerRow = buildRowForSet(
            exerciseId,
            i,
            true,
            forceZero,
            newIds
          )
          if (partnerRow) rows.push(partnerRow)
        }
      }
    }

    mergeNewLogIds(newIds)
    return rows
  }

  const saveLogRows = async (rows: LogRow[]): Promise<boolean> => {
    if (rows.length === 0) return true
    const { error } = await supabase
      .from('workout_logs')
      .upsert(rows, {
        onConflict: 'session_id,exercise_id,set_number,is_partner',
      })

    if (error) {
      console.error('Erro ao salvar séries:', error)
      toast.error('Erro ao salvar séries: ' + error.message)
      return false
    }
    return true
  }

  const handleAutoSaveSet = async (
    exerciseId: string,
    setIndex: number,
    isPartner: boolean = false,
    forceZero: boolean = false
  ) => {
    const newIds: WorkoutLogIdsState = {}
    const row = buildRowForSet(
      exerciseId,
      setIndex,
      isPartner,
      forceZero,
      newIds
    )
    if (!row) return

    mergeNewLogIds(newIds)
    await saveLogRows([row])
  }

  const handleBlurSet = async (
    exerciseId: string,
    setIndex: number,
    isPartner: boolean = false
  ) => {
    if (setIndex === 0) {
      const exercise = workout?.exercises.find((e) => e.id === exerciseId)
      const totalSets = exercise?.target_sets || 1
      const rows: LogRow[] = []
      const newIds: WorkoutLogIdsState = {}

      for (let i = 0; i < totalSets; i++) {
        if (i === 0 || !unlockedSets[exerciseId]?.[i]) {
          const row = buildRowForSet(exerciseId, i, isPartner, false, newIds)
          if (row) rows.push(row)
        }
      }

      mergeNewLogIds(newIds)
      await saveLogRows(rows)
    } else {
      await handleAutoSaveSet(exerciseId, setIndex, isPartner, false)
    }
  }

  const toggleUnlockReps = (exerciseId: string, setIndex: number) => {
    const isCurrentlyUnlocked = !!unlockedReps[exerciseId]?.[setIndex]
    setUnlockedReps((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setIndex]: !isCurrentlyUnlocked,
      },
    }))
  }

  const toggleUnlockSet = (exerciseId: string, setIndex: number) => {
    const isCurrentlyUnlocked = !!unlockedSets[exerciseId]?.[setIndex]

    setUnlockedSets((prev) => ({
      ...prev,
      [exerciseId]: {
        ...(prev[exerciseId] || {}),
        [setIndex]: !isCurrentlyUnlocked,
      },
    }))

    if (isCurrentlyUnlocked) {
      setLogs((prev) => {
        const firstSet = prev[exerciseId]?.[0]
        if (!firstSet) return prev
        return {
          ...prev,
          [exerciseId]: {
            ...(prev[exerciseId] || {}),
            [setIndex]: { ...firstSet },
          },
        }
      })
    }
  }

  const handleSaveExercise = async (exerciseId: string): Promise<boolean> => {
    if (!sessionId) return false
    setSavingExercise((prev) => ({ ...prev, [exerciseId]: true }))

    const rows = buildLogRows([exerciseId], false)
    const ok = await saveLogRows(rows)

    if (ok) {
      setSavedExercises((prev) => ({ ...prev, [exerciseId]: true }))
    }
    setSavingExercise((prev) => ({ ...prev, [exerciseId]: false }))
    return ok
  }

  const unlockSavedExercise = (exerciseId: string) => {
    setSavedExercises((prev) => ({ ...prev, [exerciseId]: false }))
  }

  const handleFinishWorkout = async () => {
    if (!sessionId || !workout) return
    setSaving(true)
    isLocalActionRef.current = true
    setSavingStatus('Salvando todas as séries...')

    try {
      const unsavedExerciseIds = workout.exercises
        .filter((ex) => !savedExercises[ex.id])
        .map((ex) => ex.id)

      const rows = buildLogRows(unsavedExerciseIds, true)
      const ok = await saveLogRows(rows)
      if (!ok) {
        isLocalActionRef.current = false
        return
      }

      setSavingStatus('Finalizando sessão de treino...')
      const updatePayload: {
        completed_at: string
        cardio_type?: string
        cardio_minutes?: number
        cardio_distance?: number | null
      } = {
        completed_at: new Date().toISOString(),
      }

      const parsedMinutes = parseInt(cardioMinutes, 10)
      const parsedDistance = parseFloat(cardioDistance.replace(',', '.'))

      if (hasCardio && cardioType.trim() && parsedMinutes > 0) {
        updatePayload.cardio_type = cardioType.trim()
        updatePayload.cardio_minutes = parsedMinutes
        if (!Number.isNaN(parsedDistance) && parsedDistance > 0) {
          updatePayload.cardio_distance = parsedDistance
        }
      }

      // Finalização idempotente: só conclui se ainda não foi finalizada por outro dispositivo
      const { error: sessionError } = await supabase
        .from('workout_sessions')
        .update(updatePayload)
        .eq('id', sessionId)
        .is('completed_at', null)

      if (sessionError) throw sessionError

      setSavingStatus('Treino salvo! Voltando...')
      router.replace(redirectTo)
      router.refresh()
    } catch (error: any) {
      isLocalActionRef.current = false
      toast.error('Erro ao finalizar treino: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const moveExercise = (index: number, direction: 'up' | 'down') => {
    if (!workout) return
    const newExercises = [...workout.exercises]

    if (direction === 'up' && index > 0) {
      const temp = newExercises[index - 1]
      newExercises[index - 1] = newExercises[index]
      newExercises[index] = temp
    } else if (direction === 'down' && index < newExercises.length - 1) {
      const temp = newExercises[index + 1]
      newExercises[index + 1] = newExercises[index]
      newExercises[index] = temp
    } else {
      return
    }

    setWorkout({ ...workout, exercises: newExercises })
  }

  return {
    loading,
    starting,
    saving,
    savingStatus,
    canceling,
    workout,
    existingSessionId,
    sessionId,
    isDuoMode,
    setIsDuoMode,
    savedExercises,
    savingExercise,
    unlockedReps,
    unlockedSets,
    logs,
    previousLogs,
    hasCardio,
    setHasCardio,
    cardioType,
    setCardioType,
    cardioMinutes,
    setCardioMinutes,
    cardioDistance,
    setCardioDistance,
    handleStartWorkout,
    handleCancelWorkout,
    handleFinishWorkout,
    updateLog,
    handleBlurSet,
    handleSaveExercise,
    unlockSavedExercise,
    toggleUnlockReps,
    toggleUnlockSet,
    moveExercise,
  }
}