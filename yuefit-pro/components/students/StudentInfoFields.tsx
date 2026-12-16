'use client'

import { Dumbbell } from 'lucide-react'

const GOAL_OPTIONS = [
  'Hipertrofia',
  'Emagrecimento',
  'Condicionamento Físico',
  'Força',
  'Qualidade de Vida / Saúde',
]

export type StudentInfoValues = {
  name: string
  email: string
  phone: string
  goal: string
  notes: string
}

export type StudentInfoErrors = {
  name?: string
  email?: string
}

type StudentInfoFieldsProps = {
  value: StudentInfoValues
  errors?: StudentInfoErrors
  onChange: (next: StudentInfoValues) => void
  onClearError?: (field: keyof StudentInfoErrors) => void
  showInviteHint?: boolean
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11)
  if (digits.length === 0) return ''
  if (digits.length <= 2) return `(${digits}`
  const ddd = digits.slice(0, 2)
  const rest = digits.slice(2)
  if (rest.length <= 4) return `(${ddd})${rest}`
  if (rest.length <= 8) {
    return `(${ddd})${rest.slice(0, 4)}-${rest.slice(4)}`
  }
  return `(${ddd})${rest.slice(0, 5)}-${rest.slice(5)}`
}

export default function StudentInfoFields({
  value,
  errors = {},
  onChange,
  onClearError,
  showInviteHint = true,
}: StudentInfoFieldsProps) {
  const nameInvalid = Boolean(errors.name)
  const emailInvalid = Boolean(errors.email)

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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="student-info-name"
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            Nome <span className="text-red-400">*</span>
          </label>
          <input
            id="student-info-name"
            type="text"
            aria-required="true"
            aria-invalid={nameInvalid}
            value={value.name}
            onChange={(e) => {
              if (nameInvalid) onClearError?.('name')
              onChange({ ...value, name: e.target.value })
            }}
            placeholder="Nome completo"
            className={`w-full px-3.5 py-2 rounded-xl border bg-surface text-sm outline-none transition ${
              nameInvalid
                ? 'border-red-500 ring-2 ring-red-500/20 focus:border-red-400'
                : 'border-border focus:border-accent'
            }`}
          />
          {nameInvalid && (
            <p className="mt-1 text-[11px] font-semibold text-red-400">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="student-info-email"
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            E-mail <span className="text-red-400">*</span>
          </label>
          <input
            id="student-info-email"
            type="email"
            aria-required="true"
            aria-invalid={emailInvalid}
            value={value.email}
            onChange={(e) => {
              if (emailInvalid) onClearError?.('email')
              onChange({ ...value, email: e.target.value })
            }}
            placeholder="aluno@email.com"
            className={`w-full px-3.5 py-2 rounded-xl border bg-surface text-sm outline-none transition ${
              emailInvalid
                ? 'border-red-500 ring-2 ring-red-500/20 focus:border-red-400'
                : 'border-border focus:border-accent'
            }`}
          />
          {emailInvalid && (
            <p className="mt-1 text-[11px] font-semibold text-red-400">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      {showInviteHint && (
        <p className="text-[11px] text-text-secondary">
          O aluno receberá um e-mail para confirmar o endereço e criar a própria senha.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1">
            Telefone
          </label>
          <input
            type="tel"
            inputMode="numeric"
            value={value.phone}
            onChange={(e) =>
              onChange({ ...value, phone: formatPhoneMask(e.target.value) })
            }
            placeholder="(43)99999-9999"
            className="w-full px-3.5 py-2 rounded-xl border border-border bg-surface text-sm outline-none focus:border-accent"
          />
        </div>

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