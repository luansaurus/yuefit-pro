import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

const ALLOWED_GENDERS = new Set([
  'prefer_not_to_say',
  'female',
  'male',
  'non_binary',
  'other',
])

function normalizeGender(value: unknown): string {
  if (typeof value === 'string' && ALLOWED_GENDERS.has(value)) {
    return value
  }
  return 'prefer_not_to_say'
}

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
    gender,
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

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const normalizedEmail =
    typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : null
  const normalizedGender = normalizeGender(gender)

  // Personal que não é admin só pode cadastrar/vincular aluno
  const finalIsAdmin = callerIsOnlyPersonal ? false : Boolean(isAdmin)
  const finalIsPersonal = callerIsOnlyPersonal
    ? false
    : finalIsAdmin || Boolean(isPersonal)
  const finalIsStudent = callerIsOnlyPersonal
    ? true
    : finalIsAdmin || finalIsPersonal || isStudent !== false
  const isStudentOnly = finalIsStudent && !finalIsAdmin && !finalIsPersonal
  const derivedRole = finalIsAdmin
    ? 'admin'
    : finalIsPersonal
      ? 'trainer'
      : 'student'

  // Verifica no servidor se a academia contratou acesso ao app para alunos
  let gymSlugForInvite: string | null = null
  let gymAllowsStudentApp = false

  if (gymId) {
    const { data: gymRow } = await adminSupabase
      .from('gyms')
      .select('slug, settings')
      .eq('id', gymId)
      .maybeSingle()

    gymSlugForInvite = gymRow?.slug ?? null
    const settings = (gymRow?.settings || {}) as Record<string, unknown>
    gymAllowsStudentApp = Boolean(settings.enable_student_app)
  }

  // Se for aluno e a academia não tem app habilitado, nunca envia e-mail de convite
  const shouldSendInvite = Boolean(
    sendInviteEmail && !password && (!isStudentOnly || gymAllowsStudentApp)
  )

  if (shouldSendInvite && !normalizedEmail) {
    return NextResponse.json(
      { error: 'Informe o e-mail para enviar o convite de acesso.' },
      { status: 400 }
    )
  }

  if (!isStudentOnly && !normalizedEmail) {
    return NextResponse.json(
      { error: 'Informe o e-mail para perfis de Admin ou Personal.' },
      { status: 400 }
    )
  }

  // Verifica se o usuário já existe (apenas quando e-mail foi informado)
  let existingUser = null
  if (normalizedEmail) {
    const { data } = await adminSupabase
      .from('users')
      .select('id, name, email, phone, gender, is_super_admin')
      .eq('email', normalizedEmail)
      .maybeSingle()
    existingUser = data
  }

  let targetUser = existingUser

  if (!targetUser) {
    if (!name?.trim()) {
      return NextResponse.json(
        { error: 'Para novo usuário, informe o nome.' },
        { status: 400 }
      )
    }

    let createdUserId: string | null = null

    if (shouldSendInvite && normalizedEmail) {
      const origin = new URL(request.url).origin
      const inviteRedirectTo = `${origin}/auth/confirm${
        gymSlugForInvite ? `?gym=${encodeURIComponent(gymSlugForInvite)}` : ''
      }`

      const { data: invited, error: inviteError } =
        await adminSupabase.auth.admin.inviteUserByEmail(normalizedEmail, {
          data: {
            name: name.trim(),
            gender: normalizedGender,
            ...(gymSlugForInvite ? { invite_gym_slug: gymSlugForInvite } : {}),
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
    } else if (isStudentOnly && !password) {
      // Cadastro de aluno sem envio de convite (com ou sem e-mail informado)
      const authEmail =
        normalizedEmail || `aluno+${crypto.randomUUID()}@sem-acesso.yuefit.local`
      const internalPassword = `${crypto.randomUUID()}${crypto.randomUUID()}`

      const { data: created, error: createError } =
        await adminSupabase.auth.admin.createUser({
          email: authEmail,
          password: internalPassword,
          email_confirm: false,
          user_metadata: {
            name: name.trim(),
            gender: normalizedGender,
            no_app_access: !gymAllowsStudentApp,
          },
        })

      if (createError || !created.user) {
        return NextResponse.json(
          { error: createError?.message || 'Erro ao criar aluno.' },
          { status: 400 }
        )
      }

      createdUserId = created.user.id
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
          email: normalizedEmail!,
          password,
          email_confirm: true,
          user_metadata: { name: name.trim(), gender: normalizedGender },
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
          gender: normalizedGender,
          ...(cleanedPhone ? { phone: cleanedPhone } : {}),
        },
        { onConflict: 'id' }
      )
      .select('id, name, email, phone, gender, is_super_admin')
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
    inviteSent: Boolean(!existingUser && shouldSendInvite),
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

  const { userId, name, email, phone, gender, isSuperAdmin } = await request.json()

  if (!userId || !name?.trim()) {
    return NextResponse.json({ error: 'ID e nome são obrigatórios.' }, { status: 400 })
  }

  const adminSupabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )

  const normalizedEmail = email?.trim()?.toLowerCase() || null
  const normalizedGender =
    gender !== undefined ? normalizeGender(gender) : undefined

  const { error: authError } = await adminSupabase.auth.admin.updateUserById(userId, {
    ...(normalizedEmail ? { email: normalizedEmail, email_confirm: true } : {}),
    user_metadata: {
      name: name.trim(),
      ...(normalizedGender ? { gender: normalizedGender } : {}),
    },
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
      ...(normalizedGender ? { gender: normalizedGender } : {}),
      is_super_admin: Boolean(isSuperAdmin),
    })
    .eq('id', userId)
    .select('id, name, email, phone, gender, is_super_admin')
    .single()

  if (dbError || !updatedUser) {
    return NextResponse.json(
      { error: dbError?.message || 'Erro ao atualizar usuário.' },
      { status: 400 }
    )
  }

  return NextResponse.json({ user: updatedUser })
}