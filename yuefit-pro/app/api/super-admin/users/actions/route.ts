import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

type ActionBody = {
  action?: 'reset_password' | 'resend_confirmation' | 'generate_access_link'
  email?: string
  slug?: string
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_super_admin) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada.' },
      { status: 500 }
    )
  }

  const body = (await request.json().catch(() => ({}))) as ActionBody
  const cleanEmail = body.email?.trim().toLowerCase()
  if (!cleanEmail) {
    return NextResponse.json({ error: 'E-mail obrigatório.' }, { status: 400 })
  }

  const safeSlug =
    body.slug && /^[a-z0-9-]+$/i.test(body.slug) ? body.slug : 'demo'

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const origin = new URL(request.url).origin
  const redirectTo = `${origin}/auth/callback?next=/${safeSlug}/student`

  if (body.action === 'reset_password') {
    const { error } = await adminSupabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${origin}/auth/callback?next=/update-password`,
    })
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ message: 'E-mail de redefinição de senha enviado!' })
  }

  if (body.action === 'resend_confirmation') {
    const { error: resendError } = await adminSupabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: redirectTo },
    })

    if (!resendError) {
      return NextResponse.json({ message: 'E-mail de confirmação reenviado!' })
    }

    // Fallback para contas criadas via API Admin
    const { error: inviteError } = await adminSupabase.auth.admin.inviteUserByEmail(
      cleanEmail,
      { redirectTo }
    )

    if (inviteError) {
      return NextResponse.json(
        { error: inviteError.message || resendError.message },
        { status: 400 }
      )
    }

    return NextResponse.json({ message: 'Convite de acesso enviado por e-mail!' })
  }

  if (body.action === 'generate_access_link') {
    const { data, error } = await adminSupabase.auth.admin.generateLink({
      type: 'magiclink',
      email: cleanEmail,
      options: { redirectTo },
    })

    if (error || !data?.properties?.action_link) {
      return NextResponse.json(
        { error: error?.message || 'Não foi possível gerar o link de acesso.' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      message: 'Link de acesso gerado!',
      actionLink: data.properties.action_link,
    })
  }

  return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 })
}