import type { SupabaseClient } from '@supabase/supabase-js'

export type GymPlanOption = {
  id: string
  name: string
  price?: number | null
  interval?: string | null
  description?: string | null
}

export type TrainerPlanOption = {
  id: string
  name: string
  price?: number | null
  sessionsPerWeek?: number | null
  description?: string | null
}

export type TrainerScheduleConfig = {
  plans: TrainerPlanOption[]
  availableSlots: string[]
}

export const WEEK_DAYS_OPTIONS = [
  { key: 'seg', label: 'Seg' },
  { key: 'ter', label: 'Ter' },
  { key: 'qua', label: 'Qua' },
  { key: 'qui', label: 'Qui' },
  { key: 'sex', label: 'Sex' },
  { key: 'sab', label: 'Sáb' },
] as const

export const DEFAULT_TIME_SLOTS = [
  '06:00',
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '14:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
]

export async function getGymPlansForTrainer(
  supabase: SupabaseClient,
  gymId: string
): Promise<GymPlanOption[]> {
  // Tenta buscar de uma tabela gym_plans caso exista no schema
  const { data, error } = await supabase
    .from('gym_plans')
    .select('id, name, price, interval, description')
    .eq('gym_id', gymId)
    .order('name', { ascending: true })

  if (!error && Array.isArray(data) && data.length > 0) {
    return data.map((item: any) => ({
      id: String(item.id),
      name: String(item.name),
      price: typeof item.price === 'number' ? item.price : null,
      interval: item.interval ? String(item.interval) : null,
      description: item.description ? String(item.description) : null,
    }))
  }

  // Fallback padrão caso a academia ainda não tenha cadastrado planos próprios
  return [
    { id: 'gym-mensal', name: 'Plano Mensal', price: null, interval: 'mensal' },
    { id: 'gym-trimestral', name: 'Plano Trimestral', price: null, interval: 'trimestral' },
    { id: 'gym-semestral', name: 'Plano Semestral', price: null, interval: 'semestral' },
  ]
}

export async function getTrainerPlansAndSlots(
  supabase: SupabaseClient,
  trainerId: string,
  gymId: string
): Promise<TrainerScheduleConfig> {
  // Tenta buscar planos do personal se existir tabela trainer_plans
  const { data: trainerPlansData, error: plansError } = await supabase
    .from('trainer_plans')
    .select('id, name, price, sessions_per_week, description, available_slots')
    .eq('trainer_id', trainerId)
    .eq('gym_id', gymId)

  const plans: TrainerPlanOption[] =
    !plansError && Array.isArray(trainerPlansData) && trainerPlansData.length > 0
      ? trainerPlansData.map((p: any) => ({
          id: String(p.id),
          name: String(p.name),
          price: typeof p.price === 'number' ? p.price : null,
          sessionsPerWeek:
            typeof p.sessions_per_week === 'number' ? p.sessions_per_week : null,
          description: p.description ? String(p.description) : null,
        }))
      : [
          { id: 'pt-2x', name: 'Acompanhamento 2x / semana', sessionsPerWeek: 2 },
          { id: 'pt-3x', name: 'Acompanhamento 3x / semana', sessionsPerWeek: 3 },
          { id: 'pt-mensal', name: 'Consultoria / Personal Mensal', sessionsPerWeek: null },
        ]

  const slotsFromRows =
    !plansError && Array.isArray(trainerPlansData)
      ? trainerPlansData.flatMap((p: any) =>
          Array.isArray(p.available_slots)
            ? p.available_slots.filter((s: unknown): s is string => typeof s === 'string')
            : []
        )
      : []

  const uniqueSlots = Array.from(new Set([...slotsFromRows, ...DEFAULT_TIME_SLOTS]))

  return {
    plans,
    availableSlots: uniqueSlots,
  }
}