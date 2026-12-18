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
      // O link do e-mail sempre aponta para a própria aplicação (nunca para um
      // destino vindo do cliente) e leva o slug da academia para o onboarding.
      const origin = new URL(request.url).origin
      let inviteGymSlug: string | null = null
      if (gymId) {
        const { data: inviteGym } = await adminSupabase
          .from('gyms')
          .select('slug')
          .eq('id', gymId)
          .maybeSingle()
        inviteGymSlug = inviteGym?.slug ?? null
      }
      const inviteRedirectTo = `${origin}/auth/confirm${
        inviteGymSlug ? `?gym=${encodeURIComponent(inviteGymSlug)}` : ''
      }`

      const { data: invited, error: inviteError } =
        await adminSupabase.auth.admin.inviteUserByEmail(normalizedEmail, {
          // O slug também vai nos metadados do usuário: se o link perder o
          // parâmetro ?gym= (lista de Redirect URLs do Supabase), o onboarding ainda abre.
          data: {
            name: name.trim(),
            ...(inviteGymSlug ? { invite_gym_slug: inviteGymSlug } : {}),
          },
          redirectTo: inviteRedirectTo,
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

    const cleanedPhone =
      typeof phone === 'string' && phone.trim() ? phone.trim() : null

    // Garante que a linha exista em public.users antes de inserir em gym_members
    const { data: upsertedUser, error: profileError } = await adminSupabase
      .from('users')
      .upsert(
        {
          id: createdUserId,
          name: name.trim(),
          email: normalizedEmail,
          ...(cleanedPhone ? { phone: cleanedPhone } : {}),
        },
        { onConflict: 'id' }
      )
      .select('id, name, email, phone, is_super_admin')
      .single()

    if (profileError || !upsertedUser) {
      return NextResponse.json(
        {
          error: `Usuário criado no Auth, mas falhou ao salvar em public.users: ${
            profileError?.message || 'sem retorno do banco'
          }`,
        },
        { status: 500 }
      )
    }

    targetUser = upsertedUser
  }

  let membership = null
  if (gymId) {
    const { data: mData, error: memberError } = await adminSupabase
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

    if (memberError || !mData) {
      return NextResponse.json(
        {
          error: `Usuário criado, mas o vínculo com a academia falhou: ${
            memberError?.message || 'sem retorno do banco'
          }. Vincule manualmente em Editar usuário.`,
          user: targetUser,
        },
        { status: 500 }
      )
    }

    membership = mData
  }

  return NextResponse.json({
    user: targetUser,
    membership,
    linkedExisting: Boolean(existingUser),
    inviteSent: Boolean(!existingUser && sendInviteEmail && !password),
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