'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  Check,
  Clock,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import {
  DEFAULT_TRAINER_TIME_SLOTS,
  getTrainerAvailabilitySummary,
  TRAINER_WEEK_DAYS,
  type TrainerAvailabilitySummary,
} from '@/lib/data/trainerAvailability'
import type { TrainerBillingPlanRow } from './TrainerPlanScheduleSelector'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}

type TrainerSchedulePlansModalProps = {
  isOpen: boolean
  onClose: () => void
  gymId: string
  gymName: string
  trainerId: string
  initialPlans: TrainerBillingPlanRow[]
  initialSlots?: string[]
  initialDays?: string[]
  onUpdated: (payload: {
    plans: TrainerBillingPlanRow[]
    slots: string[]
    days: string[]
  }) => void
}

export default function TrainerSchedulePlansModal({
  isOpen,
  onClose,
  gymId,
  gymName,
  trainerId,
  initialPlans,
  initialSlots = DEFAULT_TRAINER_TIME_SLOTS,
  initialDays = ['seg', 'ter', 'qua', 'qui', 'sex'],
  onUpdated,
}: TrainerSchedulePlansModalProps) {
  const supabase = createClient()
  const toast = useToast()

  const [plans, setPlans] = useState<TrainerBillingPlanRow[]>(initialPlans)

  // Formulário de novo plano
  const [planName, setPlanName] = useState('')
  const [planAmount, setPlanAmount] = useState('')
  const [planDaysPerWeek, setPlanDaysPerWeek] = useState<number>(3)
  const [planCycleDays, setPlanCycleDays] = useState<number>(30)
  const [creatingPlan, setCreatingPlan] = useState(false)

  // Edição inline de plano existente
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editDaysPerWeek, setEditDaysPerWeek] = useState<number>(3)
  const [editCycleDays, setEditCycleDays] = useState<number>(30)
  const [savingEditPlan, setSavingEditPlan] = useState(false)

  // Grade de dias e horários
  const [slots, setSlots] = useState<string[]>(initialSlots)
  const [newSlot, setNewSlot] = useState('')
  const [activeDays, setActiveDays] = useState<string[]>(initialDays)
  const [availability, setAvailability] = useState<TrainerAvailabilitySummary>({
    configuredSlots: initialSlots,
    configuredDays: initialDays,
    occupiedBySlot: {},
  })
  const [loadingAvailability, setLoadingAvailability] = useState(false)

  useEffect(() => {
    setPlans(initialPlans)
  }, [initialPlans])

  useEffect(() => {
    if (!isOpen) return
    let active = true

    async function loadAvailability() {
      setLoadingAvailability(true)
      const summary = await getTrainerAvailabilitySummary(supabase, {
        gymId,
        trainerId,
        configuredSlots: initialSlots,
        configuredDays: initialDays,
      })
      if (!active) return
      setAvailability(summary)
      setSlots(summary.configuredSlots)
      setActiveDays(summary.configuredDays)
      setLoadingAvailability(false)
    }

    loadAvailability()
    return () => {
      active = false
    }
  }, [isOpen, gymId, trainerId, initialSlots, initialDays, supabase])

  const openSlotsCount = useMemo(() => {
    return slots.filter((slot) => !availability.occupiedBySlot[slot]).length
  }, [slots, availability])

  if (!isOpen) return null

  function toggleDay(dayKey: string) {
    setActiveDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    )
  }

  function handleAddSlot() {
    const trimmed = newSlot.trim()
    if (!trimmed) return
    if (slots.includes(trimmed)) {
      toast.error('Esse horário já está na sua grade.')
      return
    }
    setSlots((prev) => [...prev, trimmed])
    setNewSlot('')
  }

  function handleRemoveSlot(slotToRemove: string) {
    if (availability.occupiedBySlot[slotToRemove]) {
      toast.error('Este horário já está ocupado por aluno ativo.')
      return
    }
    setSlots((prev) => prev.filter((s) => s !== slotToRemove))
  }

  function startEditingPlan(plan: TrainerBillingPlanRow) {
    setEditingPlanId(plan.id)
    setEditName(plan.name)
    setEditAmount(String(plan.amount ?? 0).replace('.', ','))
    setEditDaysPerWeek(plan.days_per_week ?? 3)
    setEditCycleDays(plan.billing_cycle_days || 30)
  }

  function cancelEditingPlan() {
    setEditingPlanId(null)
    setEditName('')
    setEditAmount('')
  }

  async function handleSaveEditedPlan(planId: string) {
    if (savingEditPlan) return
    const parsedAmount = Number(String(editAmount).replace(',', '.'))
    if (!editName.trim() || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      toast.error('Informe um nome e um valor válido para o plano.')
      return
    }

    setSavingEditPlan(true)

    const payload = {
      name: editName.trim(),
      amount: parsedAmount,
      days_per_week: editDaysPerWeek || null,
      billing_cycle_days: editCycleDays || 30,
    }

    // Se o ID ainda era um fallback local (ex.: 'pt-2x'), insere como registro real no banco
    if (!isValidUuid(planId)) {
      const { data, error } = await supabase
        .from('billing_plans')
        .insert({
          ...payload,
          gym_id: gymId,
          trainer_id: trainerId,
          is_active: true,
        })
        .select('id, name, amount, billing_cycle_days, days_per_week, description')
        .single()

      setSavingEditPlan(false)

      if (error || !data) {
        toast.error(error?.message || 'Não foi possível salvar o plano no banco.')
        return
      }

      const updatedPlans = plans.map((p) =>
        p.id === planId ? (data as TrainerBillingPlanRow) : p
      )
      setPlans(updatedPlans)
      setEditingPlanId(null)
      toast.success('Plano salvo e atualizado!')
      onUpdated({ plans: updatedPlans, slots, days: activeDays })
      return
    }

    const { data, error } = await supabase
      .from('billing_plans')
      .update(payload)
      .eq('id', planId)
      .select('id, name, amount, billing_cycle_days, days_per_week, description')
      .single()

    setSavingEditPlan(false)

    if (error) {
      toast.error(error.message || 'Não foi possível atualizar o plano.')
      return
    }

    const updatedItem: TrainerBillingPlanRow = (data as TrainerBillingPlanRow) || {
      id: planId,
      ...payload,
      description: null,
    }

    const updatedPlans = plans.map((p) => (p.id === planId ? updatedItem : p))
    setPlans(updatedPlans)
    setEditingPlanId(null)
    toast.success('Plano atualizado!')
    onUpdated({ plans: updatedPlans, slots, days: activeDays })
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault()
    if (creatingPlan) return

    const parsedAmount = Number(String(planAmount).replace(',', '.'))
    if (!planName.trim() || Number.isNaN(parsedAmount) || parsedAmount < 0) {
      toast.error('Informe o nome e o valor válido do plano.')
      return
    }

    setCreatingPlan(true)

    const { data, error } = await supabase
      .from('billing_plans')
      .insert({
        gym_id: gymId,
        trainer_id: trainerId,
        name: planName.trim(),
        amount: parsedAmount,
        days_per_week: planDaysPerWeek || null,
        billing_cycle_days: planCycleDays || 30,
        is_active: true,
      })
      .select('id, name, amount, billing_cycle_days, days_per_week, description')
      .single()

    setCreatingPlan(false)

    if (error || !data) {
      toast.error(error?.message || 'Não foi possível criar o plano.')
      return
    }

    const updatedPlans = [data as TrainerBillingPlanRow, ...plans]
    setPlans(updatedPlans)
    setPlanName('')
    setPlanAmount('')
    toast.success('Plano do personal adicionado!')
    onUpdated({ plans: updatedPlans, slots, days: activeDays })
  }

  function handleSaveScheduleConfig() {
    onUpdated({ plans, slots, days: activeDays })
    toast.success('Planos e grade de horários salvos!')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="min-w-0">
            <h2 className="text-base font-heading font-bold text-text-primary truncate">
              Planos e Horários • {gymName}
            </h2>
            <p className="text-xs text-text-secondary truncate">
              Adicione ou edite planos e gerencie horários vagos e ocupados
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Bloco 1: Planos do Personal (Adicionar + Editar) */}
          <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-4 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              Planos do Personal
            </div>

            {plans.length > 0 && (
              <div className="space-y-2">
                {plans.map((p) => {
                  const isEditing = editingPlanId === p.id
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl border border-border bg-surface space-y-3 min-w-0"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="min-w-0">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                                Nome do plano
                              </label>
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-accent"
                              />
                            </div>
                            <div className="min-w-0">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                                Valor (R$)
                              </label>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={editAmount}
                                onChange={(e) => setEditAmount(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-accent"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="min-w-0">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                                Frequência semanal
                              </label>
                              <select
                                value={editDaysPerWeek}
                                onChange={(e) =>
                                  setEditDaysPerWeek(Number(e.target.value))
                                }
                                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-accent"
                              >
                                <option value={1}>1x / semana</option>
                                <option value={2}>2x / semana</option>
                                <option value={3}>3x / semana</option>
                                <option value={4}>4x / semana</option>
                                <option value={5}>5x / semana</option>
                                <option value={6}>6x / semana</option>
                                <option value={7}>7x / semana</option>
                              </select>
                            </div>

                            <div className="min-w-0">
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                                Ciclo de cobrança
                              </label>
                              <select
                                value={editCycleDays}
                                onChange={(e) =>
                                  setEditCycleDays(Number(e.target.value))
                                }
                                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs outline-none focus:border-accent"
                              >
                                <option value={30}>30 dias (Mensal)</option>
                                <option value={60}>60 dias (Bimestral)</option>
                                <option value={90}>90 dias (Trimestral)</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={cancelEditingPlan}
                              disabled={savingEditPlan}
                              className="px-3 py-1.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedPlan(p.id)}
                              disabled={savingEditPlan}
                              className="px-4 py-1.5 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1 cursor-pointer"
                            >
                              {savingEditPlan ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              Salvar plano
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-text-primary truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-text-secondary truncate">
                              {p.days_per_week
                                ? `${p.days_per_week}x/semana • `
                                : ''}
                              Ciclo {p.billing_cycle_days} dias
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-accent">
                              R$ {Number(p.amount).toFixed(2).replace('.', ',')}
                            </span>
                            <button
                              type="button"
                              onClick={() => startEditingPlan(p)}
                              aria-label={`Editar plano ${p.name}`}
                              className="p-1.5 rounded-lg border border-border bg-background text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Formulário de adicionar novo plano */}
            <form
              onSubmit={handleCreatePlan}
              className="pt-2 border-t border-border/70 space-y-3 min-w-0"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                Adicionar novo plano
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Nome do plano
                  </label>
                  <input
                    type="text"
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="Ex.: Acompanhamento 3x"
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-xs outline-none focus:border-accent"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={planAmount}
                    onChange={(e) => setPlanAmount(e.target.value)}
                    placeholder="Ex.: 350,00"
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-xs outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Frequência semanal
                  </label>
                  <select
                    value={planDaysPerWeek}
                    onChange={(e) => setPlanDaysPerWeek(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-xs outline-none focus:border-accent"
                  >
                    <option value={1}>1x / semana</option>
                    <option value={2}>2x / semana</option>
                    <option value={3}>3x / semana</option>
                    <option value={4}>4x / semana</option>
                    <option value={5}>5x / semana</option>
                    <option value={6}>6x / semana</option>
                    <option value={7}>7x / semana</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Ciclo de cobrança
                  </label>
                  <select
                    value={planCycleDays}
                    onChange={(e) => setPlanCycleDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-surface text-xs outline-none focus:border-accent"
                  >
                    <option value={30}>30 dias (Mensal)</option>
                    <option value={60}>60 dias (Bimestral)</option>
                    <option value={90}>90 dias (Trimestral)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingPlan}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 disabled:opacity-60 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {creatingPlan ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Adicionar Plano
                </button>
              </div>
            </form>
          </div>

          {/* Bloco 2: Dias de atendimento e Horários Vagos vs Ocupados */}
          <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                Grade de Horários &amp; Vagas
              </div>
              <span className="text-[11px] font-bold text-emerald-400">
                {openSlotsCount} horário(s) vago(s) de {slots.length}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                Dias de atendimento padrão
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TRAINER_WEEK_DAYS.map((d) => {
                  const picked = activeDays.includes(d.key)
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                placeholder="Novo horário na grade (ex.: 06:30 ou 17:30)"
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-border bg-surface text-xs outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="px-3.5 py-2 rounded-xl border border-border bg-surface hover:border-accent text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-accent" />
                Horário
              </button>
            </div>

            {loadingAvailability ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-text-secondary">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                Verificando horários ocupados pelos alunos...
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {slots.map((slot) => {
                  const occupied = availability.occupiedBySlot[slot]
                  const isOccupied = Boolean(occupied)

                  return (
                    <div
                      key={slot}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs min-w-0 ${
                        isOccupied
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-emerald-500/30 bg-emerald-500/5'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Clock
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isOccupied ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          />
                          <span className="font-bold text-text-primary">{slot}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isOccupied
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {isOccupied ? 'Ocupado' : 'Vago'}
                          </span>
                        </div>
                        {isOccupied && (
                          <p className="text-[11px] text-amber-200/80 truncate mt-1">
                            {occupied.studentNames.join(', ')}
                          </p>
                        )}
                      </div>

                      {!isOccupied && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSlot(slot)}
                          aria-label={`Remover horário ${slot}`}
                          className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-border bg-background/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleSaveScheduleConfig}
            className="px-5 py-2 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Aplicar grade
          </button>
        </div>
      </div>
    </div>
  )
}