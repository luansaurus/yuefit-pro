import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import StudentDetailView, { type RoutineWithWorkouts } from '@/components/trainer/StudentDetailView'
import type { AssessmentRow } from '@/components/trainer/AddAssessmentButton'
import type { InvoiceRow } from '@/components/trainer/StudentFinancialTab'
import type { ContractRow } from '@/components/trainer/StudentContractsSection'
import type { CalendarSession } from '@/components/WorkoutCalendar'

export const instant = false

export default async function TrainerStudentDetailPage({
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

  // Garante que o aluno pertence a ESTA academia
  const { data: studentMembership } = await supabase
    .from('gym_members')
    .select('id, trainer_id, status')
    .eq('gym_id', gym.id)
    .eq('user_id', studentId)
    .eq('is_student', true)
    .maybeSingle()

  if (!studentMembership) notFound()

  const [
    { data: studentUser },
    { data: routines },
    { data: latestMeasurement },
    { data: allMeasurements },
    { data: rawSessions },
    { data: invoices },
    { data: contracts },
  ] = await Promise.all([
    supabase
      .from('users')
      .select('id, name, email, phone, avatar_url, created_at')
      .eq('id', studentId)
      .single(),
    supabase
      .from('routines')
      .select(`
        id, name, is_active, created_at,
        workouts (
          id, routine_id, name, is_duo, target_days, created_at,
          workout_exercises (
            id, target_sets, target_reps, technique, sort_order, notes,
            exercises ( name, muscle_group )
          )
        )
      `)
      .eq('gym_id', gym.id)
      .eq('user_id', studentId)
      .order('created_at', { ascending: false }),
    supabase
      .from('user_measurements')
      .select('weight_kg, height_cm, body_fat_percentage')
      .eq('user_id', studentId)
      .order('recorded_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('user_measurements')
      .select('*')
      .eq('user_id', studentId)
      .order('recorded_at', { ascending: true }),
    supabase
      .from('workout_sessions')
      .select(`
        id, started_at, completed_at, custom_name,
        workouts ( name ),
        workout_logs ( id, is_partner )
      `)
      .eq('user_id', studentId)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(120),
    supabase
      .from('invoices')
      .select('id, title, amount, due_date, status, payment_method, paid_at, notes, created_at')
      .eq('student_id', studentId)
      .order('due_date', { ascending: false }),
    supabase
      .from('student_contracts')
      .select('id, title, content, status, signature_data_url, signed_at, content_hash, created_at')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false }),
  ])

  if (!studentUser) notFound()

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

  const sessions: CalendarSession[] = (rawSessions || []).map((s) => ({
    id: s.id,
    started_at: s.started_at,
    completed_at: s.completed_at,
    workouts:
      (s.workouts as { name?: string | null } | null) ||
      (s.custom_name ? { name: s.custom_name } : null),
    workout_logs: s.workout_logs || [],
  }))

  return (
    <StudentDetailView
      gymId={gym.id}
      gymSlug={gym.slug}
      gymName={gym.name}
      trainerId={user.id}
      student={{
        id: studentUser.id,
        name: studentUser.name,
        email: studentUser.email || '',
        phone: studentUser.phone || null,
        avatarUrl: studentUser.avatar_url || null,
        currentWeight: latestMeasurement ? Number(latestMeasurement.weight_kg) : null,
        heightCm: latestMeasurement?.height_cm ?? null,
        bodyFat:
          latestMeasurement?.body_fat_percentage !== null &&
          latestMeasurement?.body_fat_percentage !== undefined
            ? Number(latestMeasurement.body_fat_percentage)
            : null,
      }}
      initialRoutines={(routines as unknown as RoutineWithWorkouts[]) || []}
      initialAssessments={(allMeasurements as unknown as AssessmentRow[]) || []}
      initialInvoices={(invoices as unknown as InvoiceRow[]) || []}
      initialContracts={(contracts as unknown as ContractRow[]) || []}
      sessions={sessions}
      chartData={chartData}
    />
  )
}