import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function isSafeInternalPath(path: string | null): path is string {
  return Boolean(path && path.startsWith('/') && !path.startsWith('//'))
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const tokenHash = requestUrl.searchParams.get('token_hash')
  const otpType = requestUrl.searchParams.get('type') as EmailOtpType | null
  const nextParam = requestUrl.searchParams.get('next')
  const origin = requestUrl.origin

  const supabase = await createClient()

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      return NextResponse.redirect(`${origin}/?error=auth_callback`)
    }
  } else if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    })
    if (error) {
      return NextResponse.redirect(`${origin}/?error=auth_callback`)
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    if (isSafeInternalPath(nextParam) && nextParam.includes('/login')) {
      return NextResponse.redirect(`${origin}${nextParam}`)
    }
    return NextResponse.redirect(`${origin}/`)
  }

  // 1. Se veio um destino específico válido e não genérico (/demo), respeita
  if (isSafeInternalPath(nextParam) && nextParam !== '/' && !nextParam.startsWith('/demo')) {
    return NextResponse.redirect(`${origin}${nextParam}`)
  }

  // 2. Busca dados do usuário (última academia acessada + super admin)
  const { data: userRow } = await supabase
    .from('users')
    .select('last_gym_id, is_super_admin')
    .eq('id', user.id)
    .maybeSingle()

  if (userRow?.last_gym_id) {
    const [{ data: lastGym }, { data: membership }] = await Promise.all([
      supabase
        .from('gyms')
        .select('slug, is_active')
        .eq('id', userRow.last_gym_id)
        .maybeSingle(),
      supabase
        .from('gym_members')
        .select('is_admin, is_personal, is_student, status')
        .eq('user_id', user.id)
        .eq('gym_id', userRow.last_gym_id)
        .eq('status', 'active')
        .maybeSingle(),
    ])

    if (lastGym?.slug && lastGym.is_active && (membership || userRow.is_super_admin)) {
      const home =
        membership?.is_admin && !membership?.is_student
          ? `/${lastGym.slug}/admin`
          : `/${lastGym.slug}/student`
      return NextResponse.redirect(`${origin}${home}`)
    }
  }

  // 3. Busca a academia em que o usuário foi cadastrado (gym_members)
  const { data: memberships } = await supabase
    .from('gym_members')
    .select('gym_id, is_admin, is_personal, is_student, created_at')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  if (memberships && memberships.length > 0) {
    const primary = memberships[0]
    const { data: gym } = await supabase
      .from('gyms')
      .select('slug, is_active')
      .eq('id', primary.gym_id)
      .maybeSingle()

    if (gym?.slug && gym.is_active) {
      await supabase
        .from('users')
        .update({ last_gym_id: primary.gym_id })
        .eq('id', user.id)

      const home =
        primary.is_admin && !primary.is_student
          ? `/${gym.slug}/admin`
          : `/${gym.slug}/student`
      return NextResponse.redirect(`${origin}${home}`)
    }
  }

  // 4. Super Admin sem vínculo específico vai para o controle global
  if (userRow?.is_super_admin) {
    return NextResponse.redirect(`${origin}/super-admin`)
  }

  // 5. Fallback seguro
  if (isSafeInternalPath(nextParam) && nextParam !== '/') {
    return NextResponse.redirect(`${origin}${nextParam}`)
  }

  return NextResponse.redirect(`${origin}/`)
}