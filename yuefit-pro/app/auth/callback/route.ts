import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDefaultGymSlugForUser } from '@/lib/data/gym'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const nextParam = searchParams.get('next')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      if (nextParam && nextParam !== '/') {
        return NextResponse.redirect(`${origin}${nextParam}`)
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const slug = await getDefaultGymSlugForUser(user.id)
        return NextResponse.redirect(`${origin}/${slug}`)
      }

      return NextResponse.redirect(`${origin}/demo`)
    }
  }

  const fallback = nextParam && nextParam !== '/' ? nextParam : '/demo'
  return NextResponse.redirect(`${origin}${fallback}/login?error=auth`)
}