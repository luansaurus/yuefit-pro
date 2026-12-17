import type { SupabaseClient } from '@supabase/supabase-js'

export const DEFAULT_TRAINER_TIME_SLOTS = [
  '06:00',
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
]

export const TRAINER_WEEK_DAYS = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
] as const

export type OccupiedSlotInfo = {
  slot: string
  days: string[]
  studentNames: string[]
}

export type TrainerAvailabilitySummary = {
  configuredSlots: string[]
  configuredDays: string[]
  occupiedBySlot: Record<string, OccupiedSlotInfo>
}

export function normalizeSlotLabel(raw: string): string {
  return raw.trim()
}

/**
 * Cruza os horários configurados do personal com os alunos ativos já vinculados
 * a ele na academia atual para identificar quais horários estão vagos ou ocupados.
 */
export async function getTrainerAvailabilitySummary(
  supabase: SupabaseClient,
  params: {
    gymId: string
    trainerId: string
    configuredSlots?: string[]
    configuredDays?: string[]
  }
): Promise<TrainerAvailabilitySummary> {
  const {
    gymId,
    trainerId,
    configuredSlots = DEFAULT_TRAINER_TIME_SLOTS,
    configuredDays = ['seg', 'ter', 'qua', 'qui', 'sex'],
  } = params

  const { data: rows } = await supabase
    .from('gym_members')
    .select(
      `
      user_id,
      schedule_days,
      schedule_time,
      users!gym_members_user_id_fkey (
        name,
        status
      )
    ` as string
    )
    .eq('gym_id', gymId)
    .eq('trainer_id', trainerId)
    .eq('status', 'active')

  const occupiedBySlot: Record<string, OccupiedSlotInfo> = {}

  if (Array.isArray(rows)) {
    for (const row of rows as any[]) {
      const userObj = Array.isArray(row.users) ? row.users[0] : row.users
      // Ignora usuários inativados (status === false)
      if (userObj && userObj.status === false) continue

      const slot = typeof row.schedule_time === 'string' ? row.schedule_time.trim() : ''
      if (!slot) continue

      const studentName =
        typeof userObj?.name === 'string' && userObj.name.trim()
          ? userObj.name.trim()
          : 'Aluno'

      const days = Array.isArray(row.schedule_days)
        ? row.schedule_days.filter((d: unknown): d is string => typeof d === 'string')
        : []

      if (!occupiedBySlot[slot]) {
        occupiedBySlot[slot] = {
          slot,
          days: [...days],
          studentNames: [studentName],
        }
      } else {
        occupiedBySlot[slot].studentNames.push(studentName)
        for (const d of days) {
          if (!occupiedBySlot[slot].days.includes(d)) {
            occupiedBySlot[slot].days.push(d)
          }
        }
      }
    }
  }

  const mergedSlots = Array.from(
    new Set([
      ...configuredSlots.map(normalizeSlotLabel).filter(Boolean),
      ...Object.keys(occupiedBySlot),
    ])
  )

  return {
    configuredSlots: mergedSlots,
    configuredDays,
    occupiedBySlot,
  }
}