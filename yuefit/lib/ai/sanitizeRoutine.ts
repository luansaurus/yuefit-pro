import { TECHNIQUES } from '@/lib/constants'

export type SanitizedExercise = {
  name: string
  sets: string
  reps: string
  technique: string
  notes: string
}

export type SanitizedWorkout = {
  name: string
  targetDays: number[]
  exercises: SanitizedExercise[]
}

export type SanitizedRoutine = {
  routineName: string
  workouts: SanitizedWorkout[]
}

const CONTINUATION_REGEX =
  /(\s*[-–(]?\s*(segunda|2a|2ª)?\s*parte\s*\d*|\s*[-–(]?\s*cont(inuacao|\.)?)\s*\)?/i

function normalizeKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(CONTINUATION_REGEX, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function sanitizeParsedRoutine(parsed: any): SanitizedRoutine {
  const sanitizedWorkouts: SanitizedWorkout[] = (parsed?.workouts || []).map(
    (w: any, idx: number) => ({
      name: w.name || `Treino ${String.fromCharCode(65 + idx)}`,
      targetDays: Array.isArray(w.targetDays)
        ? w.targetDays.filter((d: any) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [],
      exercises: (w.exercises || []).map((ex: any) => ({
        name: ex.name || '',
        sets: String(parseInt(ex.sets, 10) || 3),
        reps: String(ex.reps || '10-12'),
        technique: (TECHNIQUES as readonly string[]).includes(ex.technique)
          ? ex.technique
          : 'Padrão',
        notes: ex.notes || '',
      })),
    })
  )

  // Só unifica se o nome indicar explicitamente continuação/parte 2;
  // se for nome duplicado por erro de digitação, renomeia sequencialmente
  const finalWorkouts: SanitizedWorkout[] = []
  const indexByKey = new Map<string, number>()

  for (const w of sanitizedWorkouts) {
    const isExplicitContinuation = CONTINUATION_REGEX.test(
      w.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    )
    const key = normalizeKey(w.name)
    const existingIdx = indexByKey.get(key)

    if (isExplicitContinuation && existingIdx !== undefined) {
      finalWorkouts[existingIdx].exercises.push(...w.exercises)
      finalWorkouts[existingIdx].targetDays = Array.from(
        new Set([...finalWorkouts[existingIdx].targetDays, ...w.targetDays])
      ).sort()
    } else {
      if (existingIdx !== undefined) {
        w.name = `Treino ${String.fromCharCode(65 + finalWorkouts.length)}`
      }
      indexByKey.set(normalizeKey(w.name), finalWorkouts.length)
      finalWorkouts.push(w)
    }
  }

  return {
    routineName: parsed?.routineName || 'Ficha Importada',
    workouts: finalWorkouts,
  }
}