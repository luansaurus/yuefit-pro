import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import TrainerDashboard, { type TrainerStudentItem } from '@/components/trainer/TrainerDashboard'

export const instant = false

export default async function TrainerPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()

  const { slug } = await params
  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const { user, permissions } = await getCurrentGymMembership(gym.id)
  if (!user) redirect(`/${slug}/login`)
  if (!permissions.isPersonal) redirect(`/${slug}/student`)

  const supabase = await createClient()

  // 1. Busca todos os alunos ativos desta academia
const { data: rawStudents, error: studentsError } = await supabase
    .from('gym_members')
    .select(`
      user_id, trainer_id, status,
      users!user_id!inner ( id, name, email, phone, avatar_url, is_super_admin )
    `)
    .eq('gym_id', gym.id)
    .eq('is_student', true)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (studentsError) {
    console.error('[TrainerPage] erro ao buscar alunos:', studentsError.message)
  }

  const studentIds = (rawStudents || []).map((s) => s.user_id)

  // 2. Busca sessões concluídas desses alunos para mostrar frequência e último treino
  const sessionsByUser = new Map<string, { count: number; lastCompletedAt: string | null }>()

  if (studentIds.length > 0) {
    const { data: sessions } = await supabase
      .from('workout_sessions')
      .select('user_id, completed_at')
      .in('user_id', studentIds)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })

    for (const s of sessions || []) {
      const current = sessionsByUser.get(s.user_id)
      if (!current) {
        sessionsByUser.set(s.user_id, {
          count: 1,
          lastCompletedAt: s.completed_at,
        })
      } else {
        current.count += 1
      }
    }
  }

  const students: TrainerStudentItem[] = (rawStudents || [])
    .map((row) => {
      const u = row.users as unknown as {
        id: string
        name: string
        email: string | null
        phone: string | null
        avatar_url: string | null
        is_super_admin: boolean
      } | null

      if (!u || u.is_super_admin) return null

      const stats = sessionsByUser.get(row.user_id)
      return {
        userId: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        avatarUrl: u.avatar_url,
        trainerId: row.trainer_id,
        workoutsCount: stats?.count || 0,
        lastWorkoutAt: stats?.lastCompletedAt || null,
      }
    })
    .filter((item): item is TrainerStudentItem => item !== null)

  return (
    <TrainerDashboard
      gymId={gym.id}
      gymName={gym.name}
      gymSlug={gym.slug}
      currentTrainerId={user.id}
      isAdmin={permissions.isAdmin}
      initialStudents={students}
    />
  )
}