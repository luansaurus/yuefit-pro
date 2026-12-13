import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug } from '@/lib/data/gym'
import ContractSignView from '@/components/student/ContractSignView'
import type { ContractRow } from '@/components/trainer/StudentContractsSection'

export const instant = false

export default async function StudentContractPage({
  params,
}: {
  params: Promise<{ slug: string; contractId: string }>
}) {
  await connection()
  const { slug, contractId } = await params

  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/${slug}/login`)

  const { data: contract } = await supabase
    .from('student_contracts')
    .select('id, title, content, status, signature_data_url, signed_at, content_hash, created_at')
    .eq('id', contractId)
    .single()

  if (!contract) notFound()

  const { data: profile } = await supabase
    .from('users')
    .select('name')
    .eq('id', user.id)
    .single()

  return (
    <ContractSignView
      gymSlug={slug}
      studentName={profile?.name || user.email || 'Aluno'}
      initialContract={contract as ContractRow}
    />
  )
}