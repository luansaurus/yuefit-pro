import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDefaultGymSlugForUser } from '@/lib/data/gym'

export const instant = false

export default async function RootPage() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/demo/login')
  }

  const targetSlug = await getDefaultGymSlugForUser(user.id)
  redirect(`/${targetSlug}`)
}