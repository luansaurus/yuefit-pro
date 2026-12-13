import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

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
      { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada no .env.local.' },
      { status: 500 }
    )
  }

  const body = await request.json()
  const { name, email, password, gymId, isAdmin, isPersonal, isStudent } = body

  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    return NextResponse.json(
      { error: 'Informe nome, e-mail e uma senha de no mínimo 6 caracteres.' },
      { status: 400 }
    )
  }

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const { data: created, error: createError } =
    await adminSupabase.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: { name: name.trim() },
    })

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message || 'Erro ao criar usuário.' },
      { status: 400 }
    )
  }

  const newUserId = created.user.id

  // Atualiza nome/email na tabela public.users (criada pelo trigger handle_new_user)
  await adminSupabase
    .from('users')
    .update({ name: name.trim(), email: email.trim() })
    .eq('id', newUserId)

  let membership = null
  if (gymId) {
    const derivedRole = isAdmin ? 'admin' : isPersonal ? 'trainer' : 'student'
    const { data: mData } = await adminSupabase
      .from('gym_members')
      .upsert(
        {
          gym_id: gymId,
          user_id: newUserId,
          role: derivedRole,
          is_admin: Boolean(isAdmin),
          is_personal: Boolean(isPersonal),
          is_student: isStudent !== false,
          status: 'active',
        },
        { onConflict: 'gym_id,user_id' }
      )
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .single()

    membership = mData
  }

  return NextResponse.json({
    user: {
      id: newUserId,
      name: name.trim(),
      email: email.trim(),
      phone: null,
      is_super_admin: false,
    },
    membership,
  })
}