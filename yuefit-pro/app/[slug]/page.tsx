import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'

export const instant = false

export default async function GymRootPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()

  const { slug } = await params
  const gym = await getGymBySlug(slug)

  if (!gym) notFound()

  const { user, permissions, hasMembership } = await getCurrentGymMembership(gym.id)

  if (!user) {
    redirect(`/${slug}/login`)
  }

  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('users')
    .select('onboarding_completed, last_gym_id')
    .eq('id', user.id)
    .single()

  if (!profile?.onboarding_completed || (!hasMembership && !permissions.isSuperAdmin)) {
    redirect(`/${slug}/onboarding`)
  }

  // Atualiza a última academia acessada (somente se mudou) e registra o log
  await Promise.all([
    profile.last_gym_id !== gym.id
      ? supabase.from('users').update({ last_gym_id: gym.id }).eq('id', user.id)
      : Promise.resolve(),
    supabase
      .from('access_logs')
      .insert({ user_id: user.id, gym_id: gym.id, event_type: 'access' }),
  ])

  redirect(`/${slug}/student`)
}