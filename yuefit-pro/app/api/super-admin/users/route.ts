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
  const {
    name,
    email,
    password,
    phone,
    gymId,
    isAdmin,
    isPersonal,
    isStudent,
    sendInviteEmail,
    redirectTo,
  } = body

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .single()

  const isSuperAdmin = Boolean(profile?.is_super_admin)
  let canManage = isSuperAdmin
  let callerIsOnlyPersonal = false

  if (!canManage && gymId) {
    const { data: membership } = await supabase
      .from('gym_members')
      .select('is_admin, is_personal')
      .eq('gym_id', gymId)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle()

    if (membership?.is_admin) {
      canManage = true
    } else if (membership?.is_personal) {
      canManage = true
      callerIsOnlyPersonal = true
    }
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

  // Personal que não é admin só pode cadastrar/vincular aluno
  const finalIsAdmin = callerIsOnlyPersonal ? false : Boolean(isAdmin)
  const finalIsPersonal = callerIsOnlyPersonal
    ? false
    : finalIsAdmin || Boolean(isPersonal)
  const finalIsStudent = callerIsOnlyPersonal
    ? true
    : finalIsAdmin || finalIsPersonal || isStudent !== false
  const derivedRole = finalIsAdmin
    ? 'admin'
    : finalIsPersonal
      ? 'trainer'
      : 'student'

  // Verifica se o usuário já existe (suporte a múltiplas academias)
  const { data: existingUser } = await adminSupabase
    .from('users')
    .select('id, name, email, phone, is_super_admin')
    .eq('email', normalizedEmail)
    .maybeSingle()

  let targetUser = existingUser

  if (!targetUser) {
    if (!name?.trim()) {
      return NextResponse.json(
        { error: 'Para novo usuário, informe o nome.' },
        { status: 400 }
      )
    }

    let createdUserId: string | null = null

    if (sendInviteEmail && !password) {
      const { data: invited, error: inviteError } =
        await adminSupabase.auth.admin.inviteUserByEmail(normalizedEmail, {
          data: { name: name.trim() },
          ...(typeof redirectTo === 'string' && redirectTo.trim()
            ? { redirectTo: redirectTo.trim() }
            : {}),
        })

      if (inviteError || !invited.user) {
        return NextResponse.json(
          { error: inviteError?.message || 'Erro ao enviar convite por e-mail.' },
          { status: 400 }
        )
      }

      createdUserId = invited.user.id
    } else {
      if (!password || password.length < 6) {
        return NextResponse.json(
          {
            error:
              'Para novo usuário, informe senha de no mínimo 6 caracteres ou envie convite por e-mail.',
          },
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

      createdUserId = created.user.id
    }

    const cleanedPhone = typeof phone === 'string' && phone.trim() ? phone.trim() : null

    await adminSupabase
      .from('users')
      .update({
        name: name.trim(),
        email: normalizedEmail,
        ...(cleanedPhone ? { phone: cleanedPhone } : {}),
      })
      .eq('id', createdUserId)

    targetUser = {
      id: createdUserId,
      name: name.trim(),
      email: normalizedEmail,
      phone: cleanedPhone,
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
    return NextResponse.json(
      { error: 'Apenas Super Admin pode editar usuários.' },
      { status: 403 }
    )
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

  const { error: authError } = await adminSupabase.auth.admin.updateUserById(userId, {
    ...(normalizedEmail ? { email: normalizedEmail, email_confirm: true } : {}),
    user_metadata: { name: name.trim() },
  })

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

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