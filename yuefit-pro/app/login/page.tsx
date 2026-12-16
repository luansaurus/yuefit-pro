import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const instant = false

export default async function RootLoginRedirect() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: userRow } = await supabase
      .from('users')
      .select('last_gym_id, is_super_admin')
      .eq('id', user.id)
      .maybeSingle()

    if (userRow?.last_gym_id) {
      const { data: lastGym } = await supabase
        .from('gyms')
        .select('slug')
        .eq('id', userRow.last_gym_id)
        .maybeSingle()

      if (lastGym?.slug) {
        redirect(`/${lastGym.slug}/student`)
      }
    }

    const { data: member } = await supabase
      .from('gym_members')
      .select('gym_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle()

    if (member?.gym_id) {
      const { data: gym } = await supabase
        .from('gyms')
        .select('slug')
        .eq('id', member.gym_id)
        .maybeSingle()

      if (gym?.slug) {
        redirect(`/${gym.slug}/student`)
      }
    }

    if (userRow?.is_super_admin) {
      redirect('/super-admin')
    }
  }

  redirect('/demo/login')
}