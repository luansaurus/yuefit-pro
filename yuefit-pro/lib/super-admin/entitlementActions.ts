'use server';

import { createClient } from '@/lib/supabase/server';

export async function setAiModuleEntitlement(params: {
  gymId: string;
  userId: string | null;
  enabled: boolean;
  expiresAt: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'Não autenticado.' };
  }

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    return { ok: false, error: 'Acesso restrito ao Super Admin.' };
  }

  const { error } = await supabase.from('module_entitlements').upsert(
    {
      module: 'ai_import',
      gym_id: params.gymId,
      user_id: params.userId,
      enabled: params.enabled,
      expires_at: params.expiresAt || null,
      granted_by: user.id,
    },
    { onConflict: 'module,gym_id,user_id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}