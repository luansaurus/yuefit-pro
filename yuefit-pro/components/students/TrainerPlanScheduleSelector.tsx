'use client'

import { CalendarClock } from 'lucide-react'
import type { Tables } from '@/lib/supabase/database.types'
import { clampDueDay } from './GymPlanSelector'
import {
  DEFAULT_TRAINER_TIME_SLOTS,
  TRAINER_WEEK_DAYS,
} from '@/lib/data/trainerAvailability'

export type TrainerBillingPlanRow = Pick<
  Tables<'billing_plans'>,
  'id' | 'name' | 'amount' | 'billing_cycle_days' | 'days_per_week' | 'description'
>

export type TrainerPlanScheduleSelection = {
  planId: string
  dueDay: number
  days: string[]
  slot: string
  customSlot: string
}

type TrainerPlanScheduleSelectorProps = {
  plans: TrainerBillingPlanRow[]
  value: TrainerPlanScheduleSelection
  onChange: (next: TrainerPlanScheduleSelection) => void
  configuredSlots?: string[]
  occupiedSlots?: string[]
}

function formatPriceBRL(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0)
  if (Number.isNaN(num)) return 'R$ 0,00'
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export default function TrainerPlanScheduleSelector({
  plans,
  value,
  onChange,
  configuredSlots = DEFAULT_TRAINER_TIME_SLOTS,
  occupiedSlots = [],
}: TrainerPlanScheduleSelectorProps) {
  const occupiedSet = new Set(occupiedSlots)
  const vacantSlots = configuredSlots.filter((slot) => !occupiedSet.has(slot))

  function toggleDay(dayKey: string) {
    const nextDays = value.days.includes(dayKey)
      ? value.days.filter((d) => d !== dayKey)
      : [...value.days, dayKey]
    onChange({ ...value, days: nextDays })
  }

  return (
    <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
          <CalendarClock className="w-3.5 h-3.5" />
          3. Plano Personal &amp; Horários
        </div>
        <span className="text-[10px] font-bold text-emerald-400">
          {vacantSlots.length} horário(s) vago(s)
        </span>
      </div>

      {/* Sempre exibe o seletor de Plano do Personal + Dia venc. mês */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Plano do Personal
          </label>
          <select
            value={value.planId}
            onChange={(e) => onChange({ ...value, planId: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
          >
            <option value="">Sem plano personal agora</option>
            {plans.map((tp) => (
              <option key={tp.id} value={tp.id}>
                {tp.name} — {formatPriceBRL(tp.amount)}
                {tp.days_per_week ? ` (${tp.days_per_week}x/sem)` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Dia venc. mês
          </label>
          <input
            type="number"
            min={1}
            max={28}
            value={value.dueDay}
            onChange={(e) =>
              onChange({ ...value, dueDay: clampDueDay(Number(e.target.value)) })
            }
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
          Dias da semana com personal
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TRAINER_WEEK_DAYS.map((d) => {
            const picked = value.days.includes(d.key)
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => toggleDay(d.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  picked
                    ? 'bg-accent text-[#030407] border-accent'
                    : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {d.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Horário vago disponível
          </label>
          <select
            value={vacantSlots.includes(value.slot) ? value.slot : vacantSlots[0] || ''}
            onChange={(e) =>
              onChange({ ...value, slot: e.target.value, customSlot: '' })
            }
            disabled={vacantSlots.length === 0}
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent disabled:opacity-60"
          >
            {vacantSlots.length === 0 ? (
              <option value="">Sem horários vagos na grade</option>
            ) : (
              vacantSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot} (Vago)
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Ou horário personalizado
          </label>
          <input
            type="text"
            value={value.customSlot}
            onChange={(e) => onChange({ ...value, customSlot: e.target.value })}
            placeholder="Ex.: 07:30 ou 18h30"
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
          />
        </div>
      </div>
    </div>
  )
}