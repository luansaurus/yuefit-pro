import 'server-only';

import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';
import { getCurrentGymMembership } from '@/lib/data/gym';

/**
 * Regra de acesso ao módulo pago de importação de rotinas com IA:
 *
 *   usuário pode importar com IA = (academia tem módulo) OU (esse personal tem módulo individual)
 *
 * - Super admin sempre pode.
 * - Aluno nunca importa com IA.
 * - O entitlement é controlado exclusivamente pelo Super Admin em public.module_entitlements
 *   e validado no servidor via RPC public.has_ai_import(p_gym_id, p_user_id).
 */

export type AiImportAccess = {
  allowed: boolean;
  source: 'gym' | 'personal' | 'super_admin' | null;
};

export const getAiImportAccess = cache(
  async (gymId: string, userId: string): Promise<AiImportAccess> => {
    const { user, permissions, hasMembership, status } =
      await getCurrentGymMembership(gymId);

    if (!user || user.id !== userId) {
      return { allowed: false, source: null };
    }

    if (permissions.isSuperAdmin) {
      return { allowed: true, source: 'super_admin' };
    }

    // Aluno puro nunca importa com IA; membro precisa estar ativo e ser staff (personal ou admin)
    if (!hasMembership || status !== 'active' || !permissions.isPersonal) {
      return { allowed: false, source: null };
    }

    const supabase = await createClient();
    const { data: allowed, error } = await supabase.rpc('has_ai_import', {
      p_gym_id: gymId,
      p_user_id: userId,
    });

    if (error || !allowed) {
      return { allowed: false, source: null };
    }

    // Identifica a origem para exibição informativa (gym vs personal)
    const { data: rows } = await supabase
      .from('module_entitlements')
      .select('user_id')
      .eq('module', 'ai_import')
      .eq('gym_id', gymId)
      .eq('enabled', true);

    const hasGymLevel = (rows ?? []).some((r) => r.user_id === null);
    return {
      allowed: true,
      source: hasGymLevel ? 'gym' : 'personal',
    };
  }
);