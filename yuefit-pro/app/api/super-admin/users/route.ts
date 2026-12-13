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

  const body = await request.json()
  const { name, email, password, gymId, isAdmin, isPersonal, isStudent } = body

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .single()

  let canManage = Boolean(profile?.is_super_admin)

  if (!canManage && gymId) {
    const { data: membership } = await supabase
      .from('gym_members')
      .select('is_admin')
      .eq('gym_id', gymId)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle()

    canManage = Boolean(membership?.is_admin)
  }

  if (!canManage) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada no .env.local.' },
      { status: 500 }
    )
  }

  if (!email?.trim()) {
    return NextResponse.json({ error: 'Informe o e-mail.' }, { status: 400 })
  }

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const normalizedEmail = email.trim().toLowerCase()

  // Hierarquia: Admin -> Personal + Aluno | Personal -> Aluno
  const finalIsAdmin = Boolean(isAdmin)
  const finalIsPersonal = finalIsAdmin || Boolean(isPersonal)
  const finalIsStudent = finalIsAdmin || finalIsPersonal || isStudent !== false
  const derivedRole = finalIsAdmin ? 'admin' : finalIsPersonal ? 'trainer' : 'student'

  // Verifica se o usuário já existe (suporte a múltiplas academias)
  const { data: existingUser } = await adminSupabase
    .from('users')
    .select('id, name, email, phone, is_super_admin')
    .eq('email', normalizedEmail)
    .maybeSingle()

  let targetUser = existingUser

  if (!targetUser) {
    if (!name?.trim() || !password || password.length < 6) {
      return NextResponse.json(
        { error: 'Para novo usuário, informe nome e senha de no mínimo 6 caracteres.' },
        { status: 400 }
      )
    }

    const { data: created, error: createError } =
      await adminSupabase.auth.admin.createUser({
        email: normalizedEmail,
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

    await adminSupabase
      .from('users')
      .update({ name: name.trim(), email: normalizedEmail })
      .eq('id', created.user.id)

    targetUser = {
      id: created.user.id,
      name: name.trim(),
      email: normalizedEmail,
      phone: null,
      is_super_admin: false,
    }
  }

  let membership = null
  if (gymId) {
    const { data: mData } = await adminSupabase
      .from('gym_members')
      .upsert(
        {
          gym_id: gymId,
          user_id: targetUser.id,
          role: derivedRole,
          is_admin: finalIsAdmin,
          is_personal: finalIsPersonal,
          is_student: finalIsStudent,
          status: 'active',
        },
        { onConflict: 'gym_id,user_id' }
      )
      .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
      .single()

    membership = mData
  }

  return NextResponse.json({
    user: targetUser,
    membership,
    linkedExisting: Boolean(existingUser),
  })
}
export async function PATCH(request: Request) {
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
    return NextResponse.json({ error: 'Apenas Super Admin pode editar usuários.' }, { status: 403 })
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada.' },
      { status: 500 }
    )
  }

  const { userId, name, email, phone, isSuperAdmin } = await request.json()

  if (!userId || !name?.trim()) {
    return NextResponse.json({ error: 'ID e nome são obrigatórios.' }, { status: 400 })
  }

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const normalizedEmail = email?.trim()?.toLowerCase() || null

  // Atualiza no Supabase Auth (nome e e-mail)
  const { error: authError } = await adminSupabase.auth.admin.updateUserById(userId, {
    ...(normalizedEmail ? { email: normalizedEmail, email_confirm: true } : {}),
    user_metadata: { name: name.trim() },
  })

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

  // Atualiza na tabela public.users
  const { data: updatedUser, error: dbError } = await adminSupabase
    .from('users')
    .update({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || null,
      is_super_admin: Boolean(isSuperAdmin),
    })
    .eq('id', userId)
    .select('id, name, email, phone, is_super_admin')
    .single()

  if (dbError || !updatedUser) {
    return NextResponse.json(
      { error: dbError?.message || 'Erro ao atualizar usuário.' },
      { status: 400 }
    )
  }

  return NextResponse.json({ user: updatedUser })
}