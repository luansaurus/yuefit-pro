import type { Json } from '@/lib/supabase/database.types';

export interface GymSettings {
  auto_block_overdue_days: number;
}

export const DEFAULT_GYM_SETTINGS: GymSettings = {
  auto_block_overdue_days: 5,
};

export function getGymSettings(
  gym: { settings?: Json | Partial<GymSettings> | null } | null | undefined
): GymSettings {
  const raw = gym?.settings;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_GYM_SETTINGS };
  }

  const record = raw as Record<string, unknown>;
  const days = record.auto_block_overdue_days;

  return {
    auto_block_overdue_days:
      typeof days === 'number' && Number.isFinite(days) && days >= 0
        ? Math.floor(days)
        : DEFAULT_GYM_SETTINGS.auto_block_overdue_days,
  };
}