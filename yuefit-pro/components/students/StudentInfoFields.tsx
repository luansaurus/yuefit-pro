'use client'

import { Dumbbell } from 'lucide-react'
import UserIdentityFields, {
  formatPhoneMask,
  type UserIdentityErrors,
  type UserIdentityValues,
} from '@/components/users/UserIdentityFields'
import { USER_GENDER_OPTIONS, type UserGender } from '@/lib/constants/gender'

export { formatPhoneMask, USER_GENDER_OPTIONS, type UserGender }

const GOAL_OPTIONS = [
  'Hipertrofia',
  'Emagrecimento',
  'Condicionamento Físico',
  'Força',
  'Qualidade de Vida / Saúde',
]

export type StudentInfoValues = UserIdentityValues & {
  goal: string
  notes: string
}

export type StudentInfoErrors = UserIdentityErrors

type StudentInfoFieldsProps = {
  value: StudentInfoValues
  errors?: StudentInfoErrors
  onChange: (next: StudentInfoValues) => void
  onClearError?: (field: keyof StudentInfoErrors) => void
  studentAppEnabled?: boolean
  sendInviteEmail?: boolean
  onToggleSendInvite?: (checked: boolean) => void
}

export default function StudentInfoFields({
  value,
  errors = {},
  onChange,
  onClearError,
  studentAppEnabled = false,
  sendInviteEmail = false,
  onToggleSendInvite,
}: StudentInfoFieldsProps) {
  return (
    <div className="rounded-2xl border border-border bg-background/50 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
          <Dumbbell className="w-3.5 h-3.5" />
          1. Informações do Aluno
        </div>
        <span className="text-[10px] font-semibold text-text-secondary">
          <span className="text-red-400 font-bold">*</span> Campos obrigatórios
        </span>
      </div>

      <UserIdentityFields
        idPrefix="student-info"
        value={value}
        errors={errors}
        onChange={(identity) => onChange({ ...value, ...identity })}
        onClearError={onClearError}
        isStudentOnly={true}
        studentAppEnabled={studentAppEnabled}
        sendInviteEmail={sendInviteEmail}
        onToggleSendInvite={(checked) => onToggleSendInvite?.(checked)}
        surfaceBg="surface"
      />

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
          Objetivo do treino
        </label>
        <select
          value={value.goal}
          onChange={(e) => onChange({ ...value, goal: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
        >
          {GOAL_OPTIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
          Observações / Restrições
        </label>
        <textarea
          rows={2}
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
          placeholder="Lesões, restrições ou observações..."
          className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent resize-none"
        />
      </div>
    </div>
  )
}