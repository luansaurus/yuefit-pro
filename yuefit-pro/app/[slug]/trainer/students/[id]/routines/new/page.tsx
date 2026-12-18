import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import { getAiImportAccess } from '@/lib/data/entitlements'
import RoutineForm from '@/components/RoutineForm'

export const instant = false

export default async function TrainerNewStudentRoutinePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  await connection()
  const { slug, id: studentId } = await params

  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const { user, permissions } = await getCurrentGymMembership(gym.id)
  if (!user) redirect(`/${slug}/login`)
  if (!permissions.isPersonal) redirect(`/${slug}/student`)

  const supabase = await createClient()
  const [{ data: student }, aiAccess] = await Promise.all([
    supabase.from('users').select('name').eq('id', studentId).single(),
    getAiImportAccess(gym.id, user.id),
  ])

  if (!student) notFound()

  const studentUrl = `/${slug}/trainer/students/${studentId}`

  return (
    <RoutineForm
      targetUserId={studentId}
      gymId={gym.id}
      studentName={student.name}
      backHref={studentUrl}
      redirectTo={studentUrl}
      aiImportAllowed={aiAccess.allowed}
    />
  )
}