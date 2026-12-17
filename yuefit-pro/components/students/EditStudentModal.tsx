'use client'

import { useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard'
import type { TablesUpdate } from '@/lib/supabase/database.types'
import { formatPhoneMask } from './StudentInfoFields'
import GymPlanSelector, {
  clampDueDay,
  type GymPlanRow,
  type GymPlanSelection,
} from './GymPlanSelector'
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

function computeNextDueDateForDay(dueDay: number, billingCycleDays = 30): string {
  const safeDay = clampDueDay(dueDay)
  const now = new Date()
  const baseDate =
    billingCycleDays && billingCycleDays > 31
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + billingCycleDays)
      : new Date(now.getFullYear(), now.getMonth() + 1, safeDay)

  if (billingCycleDays && billingCycleDays > 31) {
    baseDate.setDate(safeDay)
  }

  return baseDate.toISOString().slice(0, 10)
}

type EditStudentModalProps = {
  student: TrainerStudentItem | null
  onClose: () => void
  gymId: string
  currentTrainerId: string
  isCurrentlyMine: boolean
  gymPlans: GymPlanRow[]
  trainerPlans: TrainerBillingPlanRow[]
  configuredTrainerSlots?: string[]
  occupiedTrainerSlots?: string[]
  onToggleClaim: (studentId: string, claim: boolean) => Promise<boolean>
  onSaved: (updatedStudent: TrainerStudentItem) => void
}

export default function EditStudentModal({
  student,
  onClose,
  gymId,
  currentTrainerId,
  isCurrentlyMine,
  gymPlans,
  trainerPlans,
  configuredTrainerSlots = DEFAULT_TRAINER_TIME_SLOTS,
  occupiedTrainerSlots = [],
  onToggleClaim,
  onSaved,
}: EditStudentModalProps) {
  const supabase = createClient()
  const toast = useToast()

  const [loadingDetails, setLoadingDetails] = useState(false)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [goal, setGoal] = useState('Hipertrofia')
  const [notes, setNotes] = useState('')
  const [claimToMe, setClaimToMe] = useState(isCurrentlyMine)

  const [gymPlan, setGymPlan] = useState<GymPlanSelection>({
    planId: '',
    dueDay: 10,
  })

  const [trainerPlan, setTrainerPlan] = useState<TrainerPlanScheduleSelection>({
    planId: '',
    dueDay: 10,
    days: ['seg', 'qua', 'sex'],
    slot: DEFAULT_TRAINER_TIME_SLOTS[0],
    customSlot: '',
  })

  useEffect(() => {
    if (!student) return
    let active = true

    setName(student.name)
    setPhone(student.phone ? formatPhoneMask(student.phone) : '')
    setClaimToMe(student.trainerId === currentTrainerId)
    setGoal('Hipertrofia')
    setNotes('')
    setGymPlan({ planId: '', dueDay: 10 })
    setTrainerPlan({
      planId: '',
      dueDay: 10,
      days: ['seg', 'qua', 'sex'],
      slot: configuredTrainerSlots[0] || DEFAULT_TRAINER_TIME_SLOTS[0],
      customSlot: '',
    })

    async function loadStudentMemberData() {
      if (!student) return
      setLoadingDetails(true)

      const [{ data: memberRow }, { data: subRow }, { data: trainerSubRow }] =
        await Promise.all([
          supabase
            .from('gym_members')
            .select(
              'goal, notes, gym_plan_id, trainer_plan_id, schedule_days, schedule_time' as string
            )
            .eq('gym_id', gymId)
            .eq('user_id', student.userId)
            .maybeSingle(),
          supabase
            .from('subscriptions')
            .select('plan_id, next_due_date')
            .eq('gym_id', gymId)
            .eq('student_id', student.userId)
            .eq('status', 'active')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from('student_subscriptions')
            .select('plan_id, due_day')
            .eq('gym_id', gymId)
            .eq('student_id', student.userId)
            .eq('status', 'active')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ])

      if (!active) return

      const m = memberRow as Record<string, unknown> | null

      if (m) {
        if (typeof m.goal === 'string' && m.goal.trim()) setGoal(m.goal)
        if (typeof m.notes === 'string') setNotes(m.notes)

        const resolvedGymPlanId =
          (typeof m.gym_plan_id === 'string' && m.gym_plan_id) ||
          subRow?.plan_id ||
          ''

        let resolvedGymDueDay = 10
        if (subRow?.next_due_date) {
          const dayFromDate = Number(subRow.next_due_date.slice(8, 10))
          if (!Number.isNaN(dayFromDate) && dayFromDate >= 1) {
            resolvedGymDueDay = clampDueDay(dayFromDate)
          }
        }

        setGymPlan({
          planId: resolvedGymPlanId,
          dueDay: resolvedGymDueDay,
        })

        const resolvedTrainerPlanId =
          (typeof m.trainer_plan_id === 'string' && m.trainer_plan_id) ||
          trainerSubRow?.plan_id ||
          ''

        const parsedDays = Array.isArray(m.schedule_days)
          ? m.schedule_days.filter(
              (d: unknown): d is string => typeof d === 'string'
            )
          : ['seg', 'qua', 'sex']

        const rawSlot =
          typeof m.schedule_time === 'string' ? m.schedule_time.trim() : ''

        const isKnownSlot = rawSlot
          ? configuredTrainerSlots.includes(rawSlot)
          : true

        setTrainerPlan({
          planId: resolvedTrainerPlanId,
          dueDay: trainerSubRow?.due_day
            ? clampDueDay(Number(trainerSubRow.due_day))
            : 10,
          days: parsedDays,
          slot:
            isKnownSlot && rawSlot
              ? rawSlot
              : configuredTrainerSlots[0] || '06:00',
          customSlot: !isKnownSlot && rawSlot ? rawSlot : '',
        })
      }

      setLoadingDetails(false)
    }

    loadStudentMemberData()
    return () => {
      active = false
    }
  }, [student, gymId, currentTrainerId, configuredTrainerSlots, supabase])

  if (!student) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!student || saving) return

    if (!name.trim()) {
      toast.error('Informe o nome do aluno.')
      return
    }

    setSaving(true)

    try {
      const cleanedPhone = phone.trim() || null
      const { error: userError } = await supabase
        .from('users')
        .update({
          name: name.trim(),
          phone: cleanedPhone,
        })
        .eq('id', student.userId)

      if (userError) {
        toast.error('Erro ao atualizar dados: ' + userError.message)
        setSaving(false)
        return
      }

      const currentlyMine = student.trainerId === currentTrainerId
      let nextTrainerId = student.trainerId

      if (claimToMe && !currentlyMine) {
        const ok = await onToggleClaim(student.userId, true)
        if (ok) nextTrainerId = currentTrainerId
      } else if (!claimToMe && currentlyMine) {
        const ok = await onToggleClaim(student.userId, false)
        if (ok) nextTrainerId = null
      }

      const finalScheduleTime =
        trainerPlan.customSlot.trim() || trainerPlan.slot || null
      const chosenGymPlan =
        gymPlans.find((p) => p.id === gymPlan.planId && isValidUuid(p.id)) ||
        null
      const chosenTrainerPlan =
        trainerPlans.find(
          (p) => p.id === trainerPlan.planId && isValidUuid(p.id)
        ) || null

      const memberPayload: TablesUpdate<'gym_members'> & {
        goal?: string | null
        notes?: string | null
        gym_plan_id?: string | null
        trainer_plan_id?: string | null
        schedule_days?: string[] | null
        schedule_time?: string | null
      } = {
        goal: goal.trim() || null,
        notes: notes.trim() || null,
        gym_plan_id: chosenGymPlan?.id || null,
        trainer_plan_id: chosenTrainerPlan?.id || null,
        schedule_days: trainerPlan.days.length > 0 ? trainerPlan.days : null,
        schedule_time: finalScheduleTime,
      }

      const { error: memberError } = await supabase
        .from('gym_members')
        .update(memberPayload)
        .eq('gym_id', gymId)
        .eq('user_id', student.userId)

      if (memberError) {
        toast.error('Erro ao salvar plano e horários: ' + memberError.message)
        setSaving(false)
        return
      }

      const todayStr = new Date().toISOString().slice(0, 10)
      const safeGymDueDay = clampDueDay(gymPlan.dueDay)
      const safeTrainerDueDay = clampDueDay(trainerPlan.dueDay)

      // Sincroniza plano da academia em subscriptions
      if (chosenGymPlan) {
        const nextDue = computeNextDueDateForDay(
          safeGymDueDay,
          chosenGymPlan.billing_cycle_days || 30
        )

        const { data: existingSub } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('gym_id', gymId)
          .eq('student_id', student.userId)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (existingSub?.id) {
          await supabase
            .from('subscriptions')
            .update({
              plan_id: chosenGymPlan.id,
              next_due_date: nextDue,
            })
            .eq('id', existingSub.id)
        } else {
          await supabase.from('subscriptions').insert({
            gym_id: gymId,
            plan_id: chosenGymPlan.id,
            student_id: student.userId,
            start_date: todayStr,
            next_due_date: nextDue,
            status: 'active',
          })
        }
      }

      // Sincroniza plano do personal em student_subscriptions
      if (chosenTrainerPlan) {
        const { data: existingTrainerSub } = await supabase
          .from('student_subscriptions')
          .select('id')
          .eq('gym_id', gymId)
          .eq('student_id', student.userId)
          .eq('status', 'active')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (existingTrainerSub?.id) {
          await supabase
            .from('student_subscriptions')
            .update({
              trainer_id: nextTrainerId || currentTrainerId,
              plan_id: chosenTrainerPlan.id,
              plan_name: chosenTrainerPlan.name,
              amount: chosenTrainerPlan.amount,
              due_day: safeTrainerDueDay,
            })
            .eq('id', existingTrainerSub.id)
        } else {
          await supabase.from('student_subscriptions').insert({
            gym_id: gymId,
            trainer_id: nextTrainerId || currentTrainerId,
            student_id: student.userId,
            plan_id: chosenTrainerPlan.id,
            plan_name: chosenTrainerPlan.name,
            amount: chosenTrainerPlan.amount,
            due_day: safeTrainerDueDay,
            started_at: todayStr,
            status: 'active',
          })
        }
      }

      onSaved({
        ...student,
        name: name.trim(),
        phone: cleanedPhone,
        trainerId: nextTrainerId,
      })

      toast.success('Aluno, planos e horários atualizados!')
      setSaving(false)
      onClose()
    } catch {
      toast.error('Erro de conexão ao salvar alterações.')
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
              Editar Aluno
            </h2>
            <p className="text-xs text-text-secondary truncate">
              {student.email || student.name}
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

        {loadingDetails ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-text-secondary">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
            Carregando planos e horários do aluno...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4">
            <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Nome <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneMask(e.target.value))}
                    placeholder="(43)99999-9999"
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Objetivo
                  </label>
                  <input
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
                    Observações
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Restrições ou notas..."
                    className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-surface text-xs text-text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={claimToMe}
                  onChange={(e) => setClaimToMe(e.target.checked)}
                  className="rounded accent-accent"
                />
                <span>Manter este aluno vinculado à minha carteira</span>
              </label>
            </div>

            <GymPlanSelector
              plans={gymPlans}
              value={gymPlan}
              onChange={setGymPlan}
            />

            <TrainerPlanScheduleSelector
              plans={trainerPlans}
              value={trainerPlan}
              onChange={setTrainerPlan}
              configuredSlots={configuredTrainerSlots}
              occupiedSlots={occupiedTrainerSlots}
            />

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
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Salvar alterações
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}