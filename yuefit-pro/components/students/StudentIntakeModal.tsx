'use client'

import { useEffect, useState } from 'react'
import { Loader2, UserCheck, UserPlus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { useGymStudentAppEnabled } from '@/hooks/useGymStudentAppEnabled'
import { validateUserIdentity } from '@/components/users/UserIdentityFields'
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard'
import StudentInfoFields, {
  type StudentInfoErrors,
  type StudentInfoValues,
} from './StudentInfoFields'
import GymPlanSelector, {
  clampDueDay,
  type GymPlanRow,
  type GymPlanSelection,
} from './GymPlanSelector'
import TrainerPlanScheduleSelector, {
  type TrainerBillingPlanRow,
  type TrainerPlanScheduleSelection,
} from './TrainerPlanScheduleSelector'
import ExistingStudentPicker from './ExistingStudentPicker'

type Mode = 'existing' | 'new'

type StudentIntakeModalProps = {
  isOpen: boolean
  onClose: () => void
  gymId: string
  gymName: string
  gymSlug: string
  trainerId?: string | null
  availableStudents: TrainerStudentItem[]
  gymPlans: GymPlanRow[]
  trainerPlans?: TrainerBillingPlanRow[]
  showTrainerSection?: boolean
  onClaimExisting: (studentId: string) => Promise<boolean>
  onStudentCreated: (student: TrainerStudentItem) => void
  configuredTrainerSlots?: string[]
  occupiedTrainerSlots?: string[]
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

export default function StudentIntakeModal({
  isOpen,
  onClose,
  gymId,
  gymName,
  gymSlug,
  trainerId = null,
  availableStudents,
  gymPlans,
  trainerPlans = [],
  showTrainerSection = true,
  onClaimExisting,
  onStudentCreated,
  configuredTrainerSlots,
  occupiedTrainerSlots = [],
}: StudentIntakeModalProps) {
  const supabase = createClient()
  const toast = useToast()

  const { studentAppEnabled } = useGymStudentAppEnabled(isOpen ? gymId : null)

  const [mode, setMode] = useState<Mode>(
    availableStudents.length > 0 ? 'existing' : 'new'
  )
  const [claimingId, setClaimingId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<StudentInfoErrors>({})
  const [sendInviteEmail, setSendInviteEmail] = useState(false)

  const [info, setInfo] = useState<StudentInfoValues>({
    name: '',
    email: '',
    phone: '',
    gender: 'prefer_not_to_say',
    goal: 'Hipertrofia',
    notes: '',
  })

  const [gymPlan, setGymPlan] = useState<GymPlanSelection>({
    planId: gymPlans[0]?.id || '',
    dueDay: 10,
  })

  const [trainerPlan, setTrainerPlan] = useState<TrainerPlanScheduleSelection>({
    planId: trainerPlans[0]?.id || '',
    dueDay: 10,
    days: ['seg', 'qua', 'sex'],
    slot: '06:00',
    customSlot: '',
  })

  useEffect(() => {
    if (!studentAppEnabled) {
      setSendInviteEmail(false)
    }
  }, [studentAppEnabled])

  if (!isOpen) return null

  const normalizedTrainerId = trainerId?.trim() ? trainerId : null

  function resetAllFields() {
    setFieldErrors({})
    setSendInviteEmail(false)
    setInfo({
      name: '',
      email: '',
      phone: '',
      gender: 'prefer_not_to_say',
      goal: 'Hipertrofia',
      notes: '',
    })
    setGymPlan({
      planId: gymPlans[0]?.id || '',
      dueDay: 10,
    })
    setTrainerPlan({
      planId: trainerPlans[0]?.id || '',
      dueDay: 10,
      days: ['seg', 'qua', 'sex'],
      slot: '06:00',
      customSlot: '',
    })
    setMode(availableStudents.length > 0 ? 'existing' : 'new')
  }

  function handleDismissKeepDraft() {
    if (submitting || claimingId) return
    onClose()
  }

  function handleCancelAndClear() {
    if (submitting || claimingId) return
    resetAllFields()
    onClose()
  }

  async function handleClaim(studentId: string) {
    if (claimingId) return
    setClaimingId(studentId)
    const ok = await onClaimExisting(studentId)
    setClaimingId(null)
    if (ok) {
      resetAllFields()
      onClose()
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return

    const shouldSendInvite = studentAppEnabled && sendInviteEmail
    const nextErrors = validateUserIdentity(info, {
      emailRequired: shouldSendInvite,
    })
    setFieldErrors(nextErrors)

    if (nextErrors.name || nextErrors.email) {
      toast.error('Preencha os campos obrigatórios destacados antes de salvar.')
      const firstId = nextErrors.name ? 'student-info-name' : 'student-info-email'
      document.getElementById(firstId)?.focus()
      return
    }

    setSubmitting(true)

    const finalScheduleTime = trainerPlan.customSlot.trim() || trainerPlan.slot || null
    const chosenGymPlan = gymPlans.find((p) => p.id === gymPlan.planId) || null
    const chosenTrainerPlan =
      trainerPlans.find((p) => p.id === trainerPlan.planId) || null

    const safeGymDueDay = clampDueDay(gymPlan.dueDay)
    const safeTrainerDueDay = clampDueDay(trainerPlan.dueDay)

    try {
      const res = await fetch('/api/super-admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: info.name.trim(),
          email: info.email.trim() || null,
          phone: info.phone.trim() || null,
          gender: info.gender,
          gymId,
          gymSlug,
          role: 'student',
          isStudent: true,
          isAdmin: false,
          isPersonal: false,
          trainerId: normalizedTrainerId,
          sendInviteEmail: shouldSendInvite,
          redirectTo: `${window.location.origin}/auth/confirm`,
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        toast.error(data.error || 'Não foi possível cadastrar o aluno.')
        setSubmitting(false)
        return
      }

      const createdUserId: string | undefined = data.user?.id || data.id
      if (!createdUserId) {
        toast.error('Usuário criado, mas o ID não foi retornado pela API.')
        setSubmitting(false)
        return
      }

      const todayStr = new Date().toISOString().slice(0, 10)

      const memberPayload = {
        trainer_id: normalizedTrainerId,
        goal: info.goal.trim() || null,
        notes: info.notes.trim() || null,
        gym_plan_id: chosenGymPlan?.id || null,
        trainer_plan_id: showTrainerSection ? chosenTrainerPlan?.id || null : null,
        schedule_days:
          showTrainerSection && trainerPlan.days.length > 0
            ? trainerPlan.days
            : null,
        schedule_time: showTrainerSection ? finalScheduleTime : null,
      }

      const { error: memberError } = await supabase
        .from('gym_members')
        .update(memberPayload)
        .eq('gym_id', gymId)
        .eq('user_id', createdUserId)

      if (memberError) {
        console.warn('Aviso ao salvar detalhes em gym_members:', memberError.message)
      }

      if (chosenGymPlan) {
        await supabase.from('subscriptions').insert({
          gym_id: gymId,
          plan_id: chosenGymPlan.id,
          student_id: createdUserId,
          start_date: todayStr,
          next_due_date: computeNextDueDateForDay(
            safeGymDueDay,
            chosenGymPlan.billing_cycle_days || 30
          ),
          status: 'active',
        })
      }

      if (showTrainerSection && chosenTrainerPlan) {
        await supabase.from('student_subscriptions').insert({
          gym_id: gymId,
          trainer_id: normalizedTrainerId,
          student_id: createdUserId,
          plan_id: chosenTrainerPlan.id,
          plan_name: chosenTrainerPlan.name,
          amount: chosenTrainerPlan.amount,
          due_day: safeTrainerDueDay,
          started_at: todayStr,
          status: 'active',
        })
      }

      onStudentCreated({
        userId: createdUserId,
        name: info.name.trim(),
        email: info.email.trim() || null,
        phone: info.phone.trim() || null,
        avatarUrl: null,
        trainerId: normalizedTrainerId,
        workoutsCount: 0,
        lastWorkoutAt: null,
      })

      toast.success(
        data.inviteSent
          ? `Aluno ${info.name.trim()} cadastrado! Enviamos o e-mail para confirmar e criar a senha.`
          : `Aluno ${info.name.trim()} cadastrado com sucesso!`
      )

      resetAllFields()
      setSubmitting(false)
      onClose()
    } catch {
      toast.error('Erro de conexão ao cadastrar aluno.')
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={handleDismissKeepDraft}
    >
      <div
        className="w-full max-w-xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="min-w-0">
            <h2 className="text-base font-heading font-bold text-text-primary truncate">
              Novo Aluno • {gymName}
            </h2>
            <p className="text-xs text-text-secondary truncate">
              Vincule um aluno ativo na unidade ou cadastre um novo
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismissKeepDraft}
            disabled={submitting || !!claimingId}
            aria-label="Fechar e manter rascunho"
            title="Fechar e manter informações"
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-background border border-border">
            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'existing'
                  ? 'bg-accent text-[#030407]'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Aluno Existente ({availableStudents.length})
            </button>

            <button
              type="button"
              onClick={() => setMode('new')}
              className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'new'
                  ? 'bg-accent text-[#030407]'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Cadastrar Novo
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {mode === 'existing' ? (
            <ExistingStudentPicker
              gymName={gymName}
              students={availableStudents}
              claimingId={claimingId}
              onClaim={handleClaim}
              onSwitchToNew={() => setMode('new')}
              onCancel={handleCancelAndClear}
            />
          ) : (
            <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
              <StudentInfoFields
                value={info}
                errors={fieldErrors}
                onChange={setInfo}
                onClearError={(field) =>
                  setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
                }
                studentAppEnabled={studentAppEnabled}
                sendInviteEmail={sendInviteEmail}
                onToggleSendInvite={setSendInviteEmail}
              />

              <GymPlanSelector
                plans={gymPlans}
                value={gymPlan}
                onChange={setGymPlan}
              />

              {showTrainerSection && (
                <TrainerPlanScheduleSelector
                  plans={trainerPlans}
                  value={trainerPlan}
                  onChange={setTrainerPlan}
                  configuredSlots={configuredTrainerSlots}
                  occupiedSlots={occupiedTrainerSlots}
                />
              )}

              <div className="pt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelAndClear}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}