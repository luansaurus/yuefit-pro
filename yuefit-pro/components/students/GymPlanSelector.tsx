'use client'

import { CreditCard } from 'lucide-react'
import type { Tables } from '@/lib/supabase/database.types'

export type GymPlanRow = Pick<
  Tables<'plans'>,
  'id' | 'name' | 'price_cents' | 'billing_cycle_days' | 'description'
>

export type GymPlanSelection = {
  planId: string
  dueDay: number
}

type GymPlanSelectorProps = {
  plans: GymPlanRow[]
  value: GymPlanSelection
  onChange: (next: GymPlanSelection) => void
}

export function clampDueDay(day: number): number {
  if (Number.isNaN(day)) return 10
  return Math.min(28, Math.max(1, day))
}

export default function GymPlanSelector({
  plans,
  value,
  onChange,
}: GymPlanSelectorProps) {
  if (plans.length === 0) return null

  return (
    <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-3">
      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
        <CreditCard className="w-3.5 h-3.5" />
        2. Plano Academia
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Plano da Academia
          </label>
          <select
            value={value.planId}
            onChange={(e) => onChange({ ...value, planId: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
          >
            <option value="">Sem plano da academia agora</option>
            {plans.map((gp) => {
                const rawPrice =
                    'price_cents' in gp && typeof gp.price_cents === 'number'
                    ? gp.price_cents / 100
                    : Number((gp as { amount?: number }).amount ?? 0)
                const formatted = rawPrice.toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                })
                return (
                    <option key={gp.id} value={gp.id}>
                    {gp.name} — {formatted}
                    </option>
                )
                })}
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
    </div>
  )
}