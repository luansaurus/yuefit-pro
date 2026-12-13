import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import AdminFinancialDashboard, {
  type AdminContractRow,
  type AdminInvoiceRow,
  type GymStudentOption,
} from '@/components/admin/AdminFinancialDashboard'

export const instant = false

export default async function AdminFinancialPage({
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
  if (!permissions.isAdmin) redirect(`/${slug}/student`)

  const supabase = await createClient()

  const [{ data: members }, { data: rawInvoices }, { data: rawContracts }] = await Promise.all([
    supabase
      .from('gym_members')
      .select('user_id')
      .eq('gym_id', gym.id)
      .eq('is_student', true),
    supabase
      .from('invoices')
      .select('id, student_id, title, amount, due_date, status, payment_method, paid_at, created_at')
      .eq('gym_id', gym.id)
      .order('due_date', { ascending: false }),
    supabase
      .from('student_contracts')
      .select('id, student_id, title, content, status, signature_data_url, signed_at, content_hash, created_at')
      .eq('gym_id', gym.id)
      .order('created_at', { ascending: false }),
  ])

  const studentIds = Array.from(
    new Set([
      ...(members || []).map((m) => m.user_id),
      ...(rawInvoices || []).map((i) => i.student_id),
      ...(rawContracts || []).map((c) => c.student_id),
    ])
  )

  let students: GymStudentOption[] = []
  if (studentIds.length > 0) {
    const { data: usersData } = await supabase
      .from('users')
      .select('id, name, email, phone')
      .in('id', studentIds)

    students = ((usersData || []) as GymStudentOption[]).sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  }

  const studentMap = new Map(students.map((s) => [s.id, s]))

  const invoices: AdminInvoiceRow[] = (rawInvoices || []).map((inv: any) => ({
    ...inv,
    student: studentMap.get(inv.student_id) || null,
  }))

  const contracts: AdminContractRow[] = (rawContracts || []).map((c: any) => ({
    ...c,
    student: studentMap.get(c.student_id) || null,
  }))

  return (
    <AdminFinancialDashboard
      gymId={gym.id}
      gymSlug={gym.slug}
      gymName={gym.name}
      students={students}
      initialInvoices={invoices}
      initialContracts={contracts}
    />
  )
}