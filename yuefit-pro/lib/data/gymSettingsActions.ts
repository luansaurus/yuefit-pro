'use server';

import { createClient } from '@/lib/supabase/server';
import { getCurrentGymMembership } from '@/lib/data/gym';
import {
  getGymSettings,
  type GymSettings,
} from '@/lib/data/gymSettings';

export async function updateGymSettings(
  gymId: string,
  patch: Partial<GymSettings>
): Promise<{ ok: true; settings: GymSettings } | { ok: false; error: string }> {
  const { user, permissions } = await getCurrentGymMembership(gymId);

  if (!user || !permissions.isAdmin) {
    return { ok: false, error: 'Apenas administradores podem alterar esta configuração.' };
  }

  const supabase = await createClient();
  const { data: gymRow, error: fetchError } = await supabase
    .from('gyms')
    .select('settings')
    .eq('id', gymId)
    .single();

  if (fetchError || !gymRow) {
    return { ok: false, error: 'Academia não encontrada.' };
  }

  const existingRaw =
    gymRow.settings && typeof gymRow.settings === 'object' && !Array.isArray(gymRow.settings)
      ? (gymRow.settings as Record<string, unknown>)
      : {};

  const current = getGymSettings(gymRow);
  const nextDays =
    patch.auto_block_overdue_days !== undefined
      ? Math.max(0, Math.floor(patch.auto_block_overdue_days))
      : current.auto_block_overdue_days;

  const nextSettingsJson = {
    ...existingRaw,
    auto_block_overdue_days: nextDays,
  };

  const { error: updateError } = await supabase
    .from('gyms')
    .update({ settings: nextSettingsJson })
    .eq('id', gymId);

  if (updateError) {
    return { ok: false, error: 'Erro ao salvar configuração.' };
  }

  return {
    ok: true,
    settings: { auto_block_overdue_days: nextDays },
  };
}