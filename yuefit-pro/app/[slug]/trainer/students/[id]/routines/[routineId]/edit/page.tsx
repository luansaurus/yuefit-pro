import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import RoutineForm from '@/components/RoutineForm'

export const instant = false

export default async function TrainerEditStudentRoutinePage({
  params,
}: {
  params: Promise<{ slug: string; id: string; routineId: string }>
}) {
  await connection()
  const { slug, id: studentId, routineId } = await params

  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const { user, permissions } = await getCurrentGymMembership(gym.id)
  if (!user) redirect(`/${slug}/login`)
  if (!permissions.isPersonal) redirect(`/${slug}/student`)

  const supabase = await createClient()
  const { data: student } = await supabase
    .from('users')
    .select('name')
    .eq('id', studentId)
    .single()

  if (!student) notFound()

  const studentUrl = `/${slug}/trainer/students/${studentId}`

  return (
    <RoutineForm
      routineId={routineId}
      targetUserId={studentId}
      gymId={gym.id}
      studentName={student.name}
      backHref={studentUrl}
      redirectTo={studentUrl}
    />
  )
}