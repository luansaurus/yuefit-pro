import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import TrainerDashboard, {
  type TrainerStudentItem,
} from '@/components/trainer/TrainerDashboard'

export const instant = false

function extractPlanNameFromContract(content: string | null | undefined): string | null {
  if (!content) return null
  const match = content.match(/plano\s+"([^"]+)"/i)
  return match?.[1]?.trim() || null
}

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

  // 1. Busca todos os alunos ativos desta academia (incluindo dias e horário de treino)
  const { data: rawStudents, error: studentsError } = await supabase
    .from('gym_members')
    .select(`
      user_id, trainer_id, status, schedule_days, schedule_time,
      users!user_id!inner ( id, name, email, phone, avatar_url, is_super_admin )
    ` as string)
    .eq('gym_id', gym.id)
    .eq('is_student', true)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (studentsError) {
    console.error('[TrainerPage] erro ao buscar alunos:', studentsError.message)
  }

  const rawList = (rawStudents || []) as any[]
  const studentIds = rawList.map((s) => s.user_id as string)

  // 2. Busca sessões concluídas + contratos ativos em paralelo
  const sessionsByUser = new Map<
    string,
    { count: number; lastCompletedAt: string | null }
  >()
  const planByUser = new Map<string, string>()

  if (studentIds.length > 0) {
    const [{ data: sessions }, { data: contracts }] = await Promise.all([
      supabase
        .from('workout_sessions')
        .select('user_id, completed_at')
        .in('user_id', studentIds)
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false }),
      supabase
        .from('student_contracts')
        .select('student_id, content, status, created_at')
        .eq('gym_id', gym.id)
        .in('student_id', studentIds)
        .neq('status', 'canceled')
        .order('created_at', { ascending: false }),
    ])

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

    for (const c of contracts || []) {
      if (planByUser.has(c.student_id)) continue
      const parsedPlan = extractPlanNameFromContract(c.content)
      if (parsedPlan) {
        planByUser.set(c.student_id, parsedPlan)
      }
    }
  }
const students: TrainerStudentItem[] = rawList
    .map((row): TrainerStudentItem | null => {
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
      const scheduleDays = Array.isArray(row.schedule_days)
        ? row.schedule_days.filter((d: unknown): d is string => typeof d === 'string')
        : []
      const scheduleTime =
        typeof row.schedule_time === 'string' && row.schedule_time.trim()
          ? row.schedule_time.trim()
          : null

      return {
        userId: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        avatarUrl: u.avatar_url,
        trainerId: (row.trainer_id as string | null) ?? null,
        workoutsCount: stats?.count || 0,
        lastWorkoutAt: stats?.lastCompletedAt || null,
        planName: planByUser.get(u.id) || null,
        scheduleDays,
        scheduleTime,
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