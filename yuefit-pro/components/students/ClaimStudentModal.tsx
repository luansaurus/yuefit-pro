'use client'

import { useEffect, useState } from 'react'
import { Loader2, UserPlus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard'
import type { TablesUpdate } from '@/lib/supabase/database.types'
import { clampDueDay } from './GymPlanSelector'
import TrainerPlanScheduleSelector, {
  type TrainerBillingPlanRow,
  type TrainerPlanScheduleSelection,
} from './TrainerPlanScheduleSelector'
import { DEFAULT_TRAINER_TIME_SLOTS } from '@/lib/data/trainerAvailability'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}

function computeNextDueDate(dueDay: number): string {
  const safeDay = clampDueDay(dueDay)
  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth(), safeDay)
  // Se o dia de vencimento deste mês já passou, joga para o próximo mês
  if (target < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
    target.setMonth(target.getMonth() + 1)
  }
  const y = target.getFullYear()
  const m = String(target.getMonth() + 1).padStart(2, '0')
  const d = String(target.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

type ClaimStudentModalProps = {
  student: TrainerStudentItem | null
  onClose: () => void
  gymId: string
  trainerId: string
  trainerPlans: TrainerBillingPlanRow[]
  configuredTrainerSlots?: string[]
  occupiedTrainerSlots?: string[]
  onClaimed: (updatedStudent: TrainerStudentItem) => void
}

export default function ClaimStudentModal({
  student,
  onClose,
  gymId,
  trainerId,
  trainerPlans,
  configuredTrainerSlots = DEFAULT_TRAINER_TIME_SLOTS,
  occupiedTrainerSlots = [],
  onClaimed,
}: ClaimStudentModalProps) {
  const supabase = createClient()
  const toast = useToast()

  const [saving, setSaving] = useState(false)
  const [generateFirstInvoice, setGenerateFirstInvoice] = useState(true)
  const [selection, setSelection] = useState<TrainerPlanScheduleSelection>({
    planId: '',
    dueDay: 10,
    days: ['seg', 'qua', 'sex'],
    slot: DEFAULT_TRAINER_TIME_SLOTS[0],
    customSlot: '',
  })

  useEffect(() => {
    if (!student) return
    const occupiedSet = new Set(occupiedTrainerSlots)
    const firstVacant =
      configuredTrainerSlots.find((s) => !occupiedSet.has(s)) ||
      configuredTrainerSlots[0] ||
      DEFAULT_TRAINER_TIME_SLOTS[0]

    setSelection({
      planId: trainerPlans[0]?.id || '',
      dueDay: 10,
      days: ['seg', 'qua', 'sex'],
      slot: firstVacant,
      customSlot: '',
    })
    setGenerateFirstInvoice(true)
  }, [student, trainerPlans, configuredTrainerSlots, occupiedTrainerSlots])

  if (!student) return null

  const chosenPlan =
    trainerPlans.find((p) => p.id === selection.planId && isValidUuid(p.id)) ||
    null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!student || saving) return

    setSaving(true)

    try {
      // 1. Vincula o aluno à carteira do personal
      const { error: claimError } = await supabase.rpc('toggle_student_trainer', {
        p_gym_id: gymId,
        p_student_id: student.userId,
        p_claim: true,
      })

      if (claimError) {
        toast.error(claimError.message || 'Não foi possível vincular o aluno.')
        setSaving(false)
        return
      }

      // 2. Salva dias, horário e plano do personal em gym_members
      const finalScheduleTime =
        selection.customSlot.trim() || selection.slot || null
      const finalDays = selection.days.length > 0 ? selection.days : null

      const memberPayload: TablesUpdate<'gym_members'> & {
        trainer_plan_id?: string | null
        schedule_days?: string[] | null
        schedule_time?: string | null
      } = {
        trainer_plan_id: chosenPlan?.id || null,
        schedule_days: finalDays,
        schedule_time: finalScheduleTime,
      }

      const { error: memberError } = await supabase
        .from('gym_members')
        .update(memberPayload)
        .eq('gym_id', gymId)
        .eq('user_id', student.userId)

      if (memberError) {
        toast.error('Aluno vinculado, mas houve erro ao salvar agenda: ' + memberError.message)
      }

      // 3. Cria/atualiza assinatura do personal e gera 1ª mensalidade se marcado
      if (chosenPlan) {
        const todayStr = new Date().toISOString().slice(0, 10)
        const safeDueDay = clampDueDay(selection.dueDay)

        const { data: existingSub } = await supabase
          .from('student_subscriptions')
          .select('id')
          .eq('gym_id', gymId)
          .eq('student_id', student.userId)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        let subscriptionId: string | null = existingSub?.id ?? null

        if (subscriptionId) {
          await supabase
            .from('student_subscriptions')
            .update({
              trainer_id: trainerId,
              plan_id: chosenPlan.id,
              plan_name: chosenPlan.name,
              amount: chosenPlan.amount,
              due_day: safeDueDay,
            })
            .eq('id', subscriptionId)
        } else {
          const { data: createdSub } = await supabase
            .from('student_subscriptions')
            .insert({
              gym_id: gymId,
              trainer_id: trainerId,
              student_id: student.userId,
              plan_id: chosenPlan.id,
              plan_name: chosenPlan.name,
              amount: chosenPlan.amount,
              due_day: safeDueDay,
              started_at: todayStr,
              status: 'active',
            })
            .select('id')
            .single()

          subscriptionId = createdSub?.id ?? null
        }

        if (generateFirstInvoice) {
          const dueDate = computeNextDueDate(safeDueDay)
          const monthLabel = new Date(`${dueDate}T12:00:00`).toLocaleDateString(
            'pt-BR',
            { month: 'long', year: 'numeric' }
          )

          await supabase.from('invoices').insert({
            gym_id: gymId,
            trainer_id: trainerId,
            student_id: student.userId,
            subscription_id: subscriptionId,
            title: `${chosenPlan.name} — ${monthLabel}`,
            amount: chosenPlan.amount,
            due_date: dueDate,
            status: 'pending',
          })
        }
      }

      onClaimed({
        ...student,
        trainerId,
        planName: chosenPlan?.name ?? student.planName ?? null,
        scheduleDays: finalDays ?? [],
        scheduleTime: finalScheduleTime,
      })

      toast.success('Aluno vinculado com agenda e plano configurados!')
      setSaving(false)
      onClose()
    } catch {
      toast.error('Erro de conexão ao vincular aluno.')
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="min-w-0">
            <h2 className="text-base font-heading font-bold text-text-primary truncate">
              Vincular Aluno à Carteira
            </h2>
            <p className="text-xs text-text-secondary truncate">
              {student.name} {student.email ? `• ${student.email}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4">
          <TrainerPlanScheduleSelector
            plans={trainerPlans}
            value={selection}
            onChange={setSelection}
            configuredSlots={configuredTrainerSlots}
            occupiedSlots={occupiedTrainerSlots}
          />

          {chosenPlan && (
            <label className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-border bg-background/50 text-xs text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={generateFirstInvoice}
                onChange={(e) => setGenerateFirstInvoice(e.target.checked)}
                className="rounded accent-accent"
              />
              <span>
                Lançar primeira mensalidade automaticamente ({chosenPlan.name})
              </span>
            </label>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer shadow-neon"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserPlus className="w-3.5 h-3.5" />
              )}
              Confirmar vínculo
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}