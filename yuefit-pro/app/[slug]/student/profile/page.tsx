import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import InviteCard from '@/components/InviteCard'
import ProfileHero from '@/components/profile/ProfileHero'
import ProfileTabs from '@/components/profile/ProfileTabs'
import type { CalendarSession } from '@/components/WorkoutCalendar'


export const instant = false

export default async function ProfilePage() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  // 1. Usuário e parceiro
  const { data: userData } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const partnerId = userData?.partner_id

  const { data: latestMeasurement } = await supabase
    .from('user_measurements')
    .select('*')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data: allMeasurements } = await supabase
    .from('user_measurements')
    .select('weight_kg, recorded_at')
    .eq('user_id', user.id)
    .order('recorded_at', { ascending: true })

  const chartData =
    allMeasurements?.map((m) => ({
      date: m.recorded_at
        ? new Date(m.recorded_at).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
          })
        : '--',
      weight: Number(m.weight_kg),
    })) || []

  // 2. Busca unificada de sessões (suas e da dupla)
  const orQuery = partnerId
    ? `user_id.eq.${user.id},user_id.eq.${partnerId}`
    : `user_id.eq.${user.id}`

  const { data: allRawSessions } = await supabase
    .from('workout_sessions')
    .select(`
      id, user_id, started_at, completed_at, custom_name,
      workouts ( name ),
      workout_logs ( id, is_partner )
    `)
    .or(orQuery)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })

  const validSessions: CalendarSession[] = (allRawSessions || [])
    .filter(
      (s) =>
        s.user_id === user.id ||
        (s.user_id === partnerId &&
          Array.isArray(s.workout_logs) &&
          s.workout_logs.some((l: { is_partner: boolean | null }) => Boolean(l.is_partner)))
    )
    .map((s) => ({
      id: s.id,
      started_at: s.started_at,
      completed_at: s.completed_at,
      workouts:
        (s.workouts as { name?: string | null } | null) ||
        (s.custom_name ? { name: s.custom_name } : null),
      workout_logs: s.workout_logs || [],
    }))

  const userName = userData?.name || user.user_metadata?.name || 'Atleta'
  const avatarUrl =
  (userData as { avatar_url?: string | null } | null)?.avatar_url || null

  const memberSince = new Date(
    userData?.created_at || user.created_at
  ).toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: 'long',
  })

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <Header />

        <main className="max-w-xl mx-auto px-5 mt-6 space-y-5">
          <ProfileHero
            userId={user.id}
            userName={userName}
            email={user.email || ''}
            memberSince={memberSince}
            avatarUrl={avatarUrl}
            currentWeight={latestMeasurement ? Number(latestMeasurement.weight_kg) : null}
            heightCm={latestMeasurement?.height_cm ?? null}
            bodyFat={
              latestMeasurement?.body_fat_percentage !== null &&
              latestMeasurement?.body_fat_percentage !== undefined
                ? Number(latestMeasurement.body_fat_percentage)
                : null
            }
            workoutsCount={validSessions.length}
          />

          <div className="animate-fade-in-up delay-100">
            <InviteCard
              inviteToken={userData?.invite_token || ''}
              hasPartner={!!userData?.partner_id}
            />
          </div>

          <ProfileTabs
            userId={user.id}
            sessions={validSessions.slice(0, 120)}
            chartData={chartData}
          />
        </main>
      </div>
    </div>
  )
}