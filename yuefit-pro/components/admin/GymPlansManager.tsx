'use client'

import { useState } from 'react'
import {
  CalendarDays,
  Check,
  DollarSign,
  Loader2,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { BillingPlanRow } from './types'

const CYCLE_OPTIONS = [
  { days: 30, label: 'Mensal (30 dias)' },
  { days: 90, label: 'Trimestral (90 dias)' },
  { days: 180, label: 'Semestral (180 dias)' },
  { days: 365, label: 'Anual (365 dias)' },
]

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatFrequencyLabel(daysPerWeek: number | null) {
  if (!daysPerWeek || daysPerWeek >= 7) return 'Todos os dias (acesso livre)'
  return `${daysPerWeek}x na semana`
}

function isAcademyPlan(plan: BillingPlanRow): boolean {
  return !(plan as BillingPlanRow & { trainer_id?: string | null }).trainer_id
}

export default function GymPlansManager({
  gymId,
  initialPlans,
  onPlansChange,
}: {
  gymId: string
  initialPlans: BillingPlanRow[]
  onPlansChange?: (plans: BillingPlanRow[]) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [plans, setPlans] = useState<BillingPlanRow[]>(() =>
    initialPlans.filter(isAcademyPlan)
  )
  const [name, setName] = useState('')
  const [daysPerWeek, setDaysPerWeek] = useState<string>('3')
  const [amount, setAmount] = useState('')
  const [cycleDays, setCycleDays] = useState<number>(30)
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  function syncPlans(next: BillingPlanRow[]) {
    const onlyAcademy = next.filter(isAcademyPlan)
    setPlans(onlyAcademy)
    onPlansChange?.(onlyAcademy)
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.').trim())

    if (!name.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Informe o nome do plano e um valor válido.')
      return
    }

    const parsedDays = daysPerWeek === 'all' ? null : Number(daysPerWeek)

    setCreating(true)
    const { data, error } = await supabase
      .from('billing_plans')
      .insert({
        gym_id: gymId,
        trainer_id: null, // garante que pertence apenas à academia
        name: name.trim(),
        description: description.trim() || null,
        amount: parsedAmount,
        billing_cycle_days: cycleDays,
        days_per_week: parsedDays,
        is_active: true,
      })
      .select(
        'id, gym_id, trainer_id, name, description, amount, billing_cycle_days, days_per_week, is_active, created_at'
      )
      .single()

    setCreating(false)

    if (error || !data) {
      toast.error('Erro ao criar plano: ' + (error?.message || ''))
      return
    }

    const next = [...plans, data as BillingPlanRow].sort(
      (a, b) => Number(a.amount) - Number(b.amount)
    )
    syncPlans(next)
    setName('')
    setAmount('')
    setDescription('')
    toast.success('Plano cadastrado!')
  }

  async function handleToggleActive(plan: BillingPlanRow) {
    setBusyId(plan.id)
    const { error } = await supabase
      .from('billing_plans')
      .update({ is_active: !plan.is_active })
      .eq('id', plan.id)
      .is('trainer_id', null)
    setBusyId(null)

    if (error) {
      toast.error('Erro ao atualizar status do plano.')
      return
    }

    syncPlans(
      plans.map((p) => (p.id === plan.id ? { ...p, is_active: !p.is_active } : p))
    )
    toast.success(plan.is_active ? 'Plano pausado.' : 'Plano ativado.')
  }

  async function handleDelete(planId: string) {
    setBusyId(planId)
    const { error } = await supabase
      .from('billing_plans')
      .delete()
      .eq('id', planId)
      .is('trainer_id', null)
    setBusyId(null)

    if (error) {
      toast.error('Erro ao remover plano.')
      return
    }

    syncPlans(plans.filter((p) => p.id !== planId))
    toast.success('Plano removido.')
  }

  return (
    <div className="space-y-5">
      {/* Formulário Novo Plano */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <Tag className="w-5 h-5 text-accent" />
            Cadastrar Plano da Academia
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Os planos cadastrados aqui preenchem automaticamente os valores na geração de mensalidades e contratos.
          </p>
        </div>

        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do plano (ex: Plano 3x na Semana)"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />

            <select
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            >
              <option value="2">2 dias na semana</option>
              <option value="3">3 dias na semana</option>
              <option value="4">4 dias na semana</option>
              <option value="5">5 dias na semana</option>
              <option value="6">6 dias na semana</option>
              <option value="all">Todos os dias (acesso livre)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <DollarSign className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="decimal"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Valor (ex: 80,00)"
                className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <select
              value={cycleDays}
              onChange={(e) => setCycleDays(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            >
              {CYCLE_OPTIONS.map((opt) => (
                <option key={opt.days} value={opt.days}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Observações / benefícios inclusos (opcional)"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />

          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 px-4 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Adicionar Plano
          </button>
        </form>
      </section>

      {/* Lista de Planos */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Planos Cadastrados ({plans.length})
        </h3>

        {plans.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-6">
            Nenhum plano cadastrado ainda. Crie acima (ex: 3x na semana, 5x na semana, todos os dias).
          </p>
        ) : (
          <div className="space-y-2.5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`p-4 rounded-2xl border bg-background/60 flex items-center justify-between gap-3 transition ${
                  plan.is_active ? 'border-border' : 'border-border/50 opacity-60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-text-primary truncate">{plan.name}</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-bold">
                      <CalendarDays className="w-3 h-3" />
                      {formatFrequencyLabel(plan.days_per_week)}
                    </span>
                    {!plan.is_active && (
                      <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-bold text-text-secondary">
                        Inativo
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-text-secondary mt-1">
                    <span className="font-heading font-extrabold text-text-primary">
                      {formatBRL(Number(plan.amount))}
                    </span>{' '}
                    • a cada {plan.billing_cycle_days} dias
                    {plan.description ? ` • ${plan.description}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === plan.id}
                    onClick={() => handleToggleActive(plan)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      plan.is_active
                        ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                        : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    {plan.is_active ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3" /> Ativo
                      </span>
                    ) : (
                      'Ativar'
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === plan.id}
                    onClick={() => handleDelete(plan.id)}
                    className="p-2 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    title="Excluir plano"
                  >
                    {busyId === plan.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}