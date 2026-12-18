'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { MembershipRow, UserRow } from '@/components/admin/types';

const PAGE_SIZE = 50;

export type AccessLogItem = {
  id: string;
  user_id: string | null;
  gym_id: string | null;
  event_type: string;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  gym_name: string | null;
};

export type PaginatedUsersResult = {
  users: UserRow[];
  memberships: MembershipRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

async function requireSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error('Não autenticado.');
  }

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    throw new Error('Acesso restrito a Super Admin.');
  }

  return supabase;
}

export async function searchSuperAdminUsers(params: {
  query?: string;
  page?: number;
}): Promise<PaginatedUsersResult> {
  const supabase = await requireSuperAdmin();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const cleanQuery = (params.query ?? '').trim();

  let usersQuery = supabase
    .from('users')
    .select('id, name, email, phone, is_super_admin, status, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false });

  if (cleanQuery.length > 0) {
    const escaped = cleanQuery.replace(/[%_,]/g, '');
    usersQuery = usersQuery.or(
      `name.ilike.%${escaped}%,email.ilike.%${escaped}%`
    );
  }

  const { data: usersData, count, error } = await usersQuery.range(from, to);

  if (error) {
    throw new Error(`Erro ao buscar usuários: ${error.message}`);
  }

  const rows = usersData ?? [];
  const userIds = rows.map((u) => u.id);

  const [membershipsResult, confirmedMap] = await Promise.all([
    userIds.length > 0
      ? supabase
          .from('gym_members')
          .select('id, gym_id, user_id, is_admin, is_personal, is_student, status')
          .in('user_id', userIds)
      : Promise.resolve({ data: [] as MembershipRow[], error: null }),
    loadEmailConfirmedMap(userIds),
  ]);

  const enrichedUsers: UserRow[] = rows.map((u) => ({
    ...u,
    email_confirmed: confirmedMap.get(u.id) ?? false,
  }));

  const totalCount = count ?? enrichedUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return {
    users: enrichedUsers,
    memberships: (membershipsResult.data ?? []) as MembershipRow[],
    totalCount,
    page,
    pageSize: PAGE_SIZE,
    totalPages,
  };
}

type EmailConfirmedMap = Map<string, boolean>;

async function loadEmailConfirmedMap(
  userIds: string[]
): Promise<EmailConfirmedMap> {
  const map: EmailConfirmedMap = new Map();
  const adminClient = createAdminClient();

  if (!adminClient || userIds.length === 0) {
    return map;
  }

  const results = await Promise.all(
    userIds.map((id) => adminClient.auth.admin.getUserById(id))
  );

  for (const res of results) {
    const authUser = res.data?.user;
    if (authUser) {
      map.set(authUser.id, Boolean(authUser.email_confirmed_at));
    }
  }

  return map;
}

export async function getSuperAdminAccessLogs(): Promise<AccessLogItem[]> {
  const supabase = await requireSuperAdmin();

  const { data, error } = await supabase
    .from('access_logs')
    .select(
      'id, user_id, gym_id, event_type, created_at, users(name, email), gyms(name)'
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Erro ao carregar logs: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const userRel = Array.isArray(row.users) ? row.users[0] : row.users;
    const gymRel = Array.isArray(row.gyms) ? row.gyms[0] : row.gyms;

    return {
      id: row.id,
      user_id: row.user_id,
      gym_id: row.gym_id,
      event_type: row.event_type,
      created_at: row.created_at,
      user_name: userRel?.name ?? null,
      user_email: userRel?.email ?? null,
      gym_name: gymRel?.name ?? null,
    };
  });
}

export type UserAdminActionResult = { ok: true } | { ok: false; error: string };

async function guardUserAdminAction(
  targetUserId: string
): Promise<
  | { ok: true; adminClient: NonNullable<ReturnType<typeof createAdminClient>> }
  | { ok: false; error: string }
> {
  const supabase = await requireSuperAdmin();
  const {
    data: { user: caller },
  } = await supabase.auth.getUser();

  if (!caller) return { ok: false, error: 'Não autenticado.' };
  if (caller.id === targetUserId) {
    return { ok: false, error: 'Você não pode alterar a sua própria conta por aqui.' };
  }

  const adminClient = createAdminClient();
  if (!adminClient) {
    return { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY não configurada.' };
  }

  const { data: target } = await adminClient
    .from('users')
    .select('id, is_super_admin')
    .eq('id', targetUserId)
    .maybeSingle();

  if (!target) return { ok: false, error: 'Usuário não encontrado.' };
  if (target.is_super_admin) {
    return {
      ok: false,
      error: 'Remova o acesso de Super Admin deste usuário antes de inativar ou excluir.',
    };
  }

  return { ok: true, adminClient };
}

/** Inativa (bloqueia o login) ou reativa um usuário. Não apaga nenhum dado. */
export async function setSuperAdminUserActive(
  userId: string,
  active: boolean
): Promise<UserAdminActionResult> {
  const guard = await guardUserAdminAction(userId);
  if (!guard.ok) return guard;
  const { adminClient } = guard;

  const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: active ? 'none' : '876000h',
  });
  if (authError) return { ok: false, error: authError.message };

  const { error: dbError } = await adminClient
    .from('users')
    .update({ status: active })
    .eq('id', userId);
  if (dbError) return { ok: false, error: dbError.message };

  return { ok: true };
}

/** Exclui definitivamente o usuário. Falha com mensagem clara se houver dados dependentes. */
export async function deleteSuperAdminUser(
  userId: string
): Promise<UserAdminActionResult> {
  const guard = await guardUserAdminAction(userId);
  if (!guard.ok) return guard;
  const { adminClient } = guard;

  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) {
    return {
      ok: false,
      error:
        'Não foi possível excluir: o usuário possui dados vinculados (contratos, cobranças, treinos). Use "Inativar" para bloquear o acesso mantendo o histórico. Detalhe: ' +
        error.message,
    };
  }

  return { ok: true };
}
