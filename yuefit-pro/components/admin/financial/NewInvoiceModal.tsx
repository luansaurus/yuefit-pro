'use client'

import { useEffect, useMemo, useState } from 'react'
import { DollarSign, FileSignature, Loader2, Plus, Wallet, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { BillingPlanRow } from '../types'
import { formatFrequencyLabel } from '../GymPlansManager'
import type {
  AdminContractRow,
  AdminInvoiceRow,
  GymStudentOption,
} from '../AdminFinancialDashboard'
import {
  buildDueDateForMonth,
  formatMonthLabel,
  getActiveStudentContract,
  parseContractBilling,
} from './contractParser'

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export default function NewInvoiceModal({
  isOpen,
  onClose,
  gymId,
  students,
  plans,
  contracts = [],
  preselectedStudentId,
  onCreated,
}: {
  isOpen: boolean
  onClose: () => void
  gymId: string
  students: GymStudentOption[]
  plans: BillingPlanRow[]
  contracts?: AdminContractRow[]
  preselectedStudentId?: string | null
  onCreated: (invoice: AdminInvoiceRow) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const currentYearMonth = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }, [])

  const defaultMonthLabel = useMemo(
    () => formatMonthLabel(currentYearMonth),
    [currentYearMonth]
  )

  const [academyPlans, setAcademyPlans] = useState<BillingPlanRow[]>(() =>
    plans.filter(
      (p) => !(p as BillingPlanRow & { trainer_id?: string | null }).trainer_id
    )
  )
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [invoicePlanId, setInvoicePlanId] = useState('')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(
    () => new Date().toISOString().split('T')[0]
  )
  const [filledFromContract, setFilledFromContract] = useState(false)
  const [creating, setCreating] = useState(false)

  const isStudentLocked = Boolean(preselectedStudentId)

  function applyStudentDefaults(
    studentId: string,
    availablePlans: BillingPlanRow[]
  ) {
    const activeContract = getActiveStudentContract(contracts, studentId)
    const parsed = parseContractBilling(activeContract)

    if (parsed && (parsed.amount || parsed.dueDay)) {
      const matchedPlan = parsed.planName
        ? availablePlans.find(
            (p) => p.name.toLowerCase() === parsed.planName?.toLowerCase()
          )
        : undefined

      setInvoicePlanId(matchedPlan?.id || '')
      setTitle(
        `${parsed.planName || matchedPlan?.name || 'Mensalidade'} — ${defaultMonthLabel}`
      )
      setAmount(
        parsed.amount ? parsed.amount.toFixed(2).replace('.', ',') : ''
      )
      setDueDate(
        parsed.dueDay
          ? buildDueDateForMonth(currentYearMonth, parsed.dueDay)
          : new Date().toISOString().split('T')[0]
      )
      setFilledFromContract(true)
      return
    }

    const first = availablePlans[0]
    setInvoicePlanId(first?.id || '')
    setTitle(
      first
        ? `${first.name} — ${defaultMonthLabel}`
        : `Mensalidade — ${defaultMonthLabel}`
    )
    setAmount(first ? Number(first.amount).toFixed(2).replace('.', ',') : '')
    setDueDate(new Date().toISOString().split('T')[0])
    setFilledFromContract(false)
  }

  useEffect(() => {
    if (!isOpen) return
    let active = true

    const initialStudentId = preselectedStudentId || students[0]?.id || ''
    setSelectedStudentId(initialStudentId)

    async function loadAcademyPlans() {
      const { data, error } = await supabase
        .from('billing_plans')
        .select(
          'id, gym_id, trainer_id, name, description, amount, billing_cycle_days, days_per_week, is_active, created_at'
        )
        .eq('gym_id', gymId)
        .is('trainer_id', null)
        .eq('is_active', true)
        .order('amount', { ascending: true })

      if (!active) return

      const list =
        !error && data
          ? (data as BillingPlanRow[])
          : plans.filter(
              (p) =>
                !(p as BillingPlanRow & { trainer_id?: string | null })
                  .trainer_id
            )

      setAcademyPlans(list)
      applyStudentDefaults(initialStudentId, list)
    }

    loadAcademyPlans()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedStudentId, gymId])

  if (!isOpen) return null

  function handleChangeStudent(studentId: string) {
    setSelectedStudentId(studentId)
    applyStudentDefaults(studentId, academyPlans)
  }

  function handleSelectPlan(planId: string) {
    setInvoicePlanId(planId)
    const plan = academyPlans.find((p) => p.id === planId)
    if (!plan) return
    setTitle(`${plan.name} — ${defaultMonthLabel}`)
    setAmount(Number(plan.amount).toFixed(2).replace('.', ','))
    setFilledFromContract(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.').trim())

    if (
      !selectedStudentId ||
      !title.trim() ||
      Number.isNaN(parsedAmount) ||
      parsedAmount <= 0 ||
      !dueDate
    ) {
      toast.error('Selecione o aluno e preencha descrição, valor e vencimento.')
      return
    }

    setCreating(true)
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        student_id: selectedStudentId,
        gym_id: gymId,
        title: title.trim(),
        amount: parsedAmount,
        due_date: dueDate,
        status: 'pending',
      })
      .select(
        'id, student_id, title, amount, due_date, status, payment_method, paid_at, created_at'
      )
      .single()

    setCreating(false)

    if (error || !data) {
      toast.error('Erro ao lançar cobrança: ' + (error?.message || ''))
      return
    }

    const studentObj = students.find((s) => s.id === selectedStudentId) || null
    onCreated({ ...(data as AdminInvoiceRow), student: studentObj })
    toast.success('Cobrança lançada!')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="flex items-center gap-2 min-w-0">
            <Wallet className="w-4 h-4 text-accent shrink-0" />
            <h2 className="text-base font-heading font-bold text-text-primary truncate">
              Lançar Cobrança para Aluno
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          {filledFromContract && (
            <div className="px-3.5 py-2.5 rounded-xl bg-accent/10 border border-accent/30 text-xs text-accent flex items-center gap-2">
              <FileSignature className="w-4 h-4 shrink-0" />
              <span>
                Valor e vencimento preenchidos automaticamente pelo contrato do
                aluno. Você pode editar antes de lançar.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              required
              disabled={isStudentLocked}
              value={selectedStudentId}
              onChange={(e) => handleChangeStudent(e.target.value)}
              className={`w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent ${
                isStudentLocked ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <option value="">Selecione o aluno...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>

            <select
              value={invoicePlanId}
              onChange={(e) => handleSelectPlan(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            >
              <option value="">Plano personalizado (digitar valor)</option>
              {academyPlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {formatBRL(Number(p.amount))} (
                  {formatFrequencyLabel(p.days_per_week)})
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Descrição (ex: Mensalidade Dezembro)"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <DollarSign className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="decimal"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Valor (ex: 150,00)"
                className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Lançar Cobrança
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}