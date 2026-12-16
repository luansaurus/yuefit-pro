import type { SupabaseClient } from '@supabase/supabase-js'
import type { GymBusinessInfo } from '@/components/admin/types'

export type StudentGymOption = {
  id: string
  name: string
  slug: string
  business_info: GymBusinessInfo | null
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' ? (val as Record<string, unknown>) : {}
}

export function extractGymDetails(raw: GymBusinessInfo | Record<string, unknown> | null | undefined) {
  const rec = asRecord(raw)

  const openingHours =
    typeof rec.opening_hours === 'string' && rec.opening_hours.trim()
      ? rec.opening_hours.trim()
      : typeof rec.hours === 'string' && rec.hours.trim()
        ? rec.hours.trim()
        : null

  const rawEquipment = Array.isArray(rec.equipment)
    ? rec.equipment
    : Array.isArray(rec.machines)
      ? rec.machines
      : []

  const equipment = rawEquipment
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>
        if (typeof obj.name === 'string') return obj.name.trim()
      }
      return ''
    })
    .filter(Boolean)

  const address =
    typeof rec.address === 'string' && rec.address.trim() ? rec.address.trim() : null

  const phone =
    typeof rec.phone === 'string' && rec.phone.trim()
      ? rec.phone.trim()
      : typeof rec.whatsapp === 'string' && rec.whatsapp.trim()
        ? rec.whatsapp.trim()
        : null

  const notes =
    typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim() : null

  return {
    openingHours,
    equipment,
    address,
    phone,
    notes,
  }
}

export async function getUserGymsForSwitcher(
  supabase: SupabaseClient,
  userId: string
): Promise<StudentGymOption[]> {
  const { data: memberships, error: memberError } = await supabase
    .from('gym_members')
    .select('gym_id')
    .eq('user_id', userId)
    .eq('status', 'active')

  if (memberError || !memberships || memberships.length === 0) {
    return []
  }

  const gymIds = Array.from(new Set(memberships.map((m) => m.gym_id).filter(Boolean)))
  if (gymIds.length === 0) return []

  const { data: gymsRows, error: gymsError } = await supabase
    .from('gyms')
    .select('id, name, slug, business_info')
    .in('id', gymIds)
    .eq('is_active', true)

  if (gymsError || !gymsRows) {
    return []
  }

  return gymsRows.map((g) => ({
    id: g.id,
    name: g.name,
    slug: g.slug,
    business_info: (g.business_info || null) as GymBusinessInfo | null,
  }))
}

export async function switchStudentGym(
  supabase: SupabaseClient,
  userId: string,
  gymId: string
): Promise<{ error: string | null }> {
  const { data: membership } = await supabase
    .from('gym_members')
    .select('id')
    .eq('user_id', userId)
    .eq('gym_id', gymId)
    .eq('status', 'active')
    .maybeSingle()

  if (!membership) {
    return { error: 'Você não possui vínculo ativo nesta academia.' }
  }

  const { error } = await supabase
    .from('users')
    .update({ last_gym_id: gymId })
    .eq('id', userId)

  if (error) {
    return { error: error.message }
  }

  return { error: null }
}