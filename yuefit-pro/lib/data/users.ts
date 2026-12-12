import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

export type UserProfileInfo = {
  name: string | null
  partnerId: string | null
  avatarUrl: string | null
}

export async function getUserProfile(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<UserProfileInfo> {
  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  const row = data as (typeof data & { avatar_url?: string | null }) | null

  return {
    name: row?.name ?? null,
    partnerId: row?.partner_id ?? null,
    avatarUrl: row?.avatar_url ?? null,
  }
}