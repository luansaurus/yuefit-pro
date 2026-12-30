'use client'

import { Mail } from 'lucide-react'
import { USER_GENDER_OPTIONS, type UserGender } from '@/lib/constants/gender'

export type UserIdentityValues = {
  name: string
  email: string
  phone: string
  gender: UserGender
}

export type UserIdentityErrors = {
  name?: string
  email?: string
  password?: string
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

export function validateUserIdentity(
  values: UserIdentityValues,
  options: {
    emailRequired: boolean
    passwordRequired?: boolean
    password?: string
  }
): UserIdentityErrors {
  const errors: UserIdentityErrors = {}
  const trimmedEmail = values.email.trim()

  if (!values.name.trim()) {
    errors.name = 'Nome obrigatório — ainda não preenchido.'
  }

  if (options.emailRequired && !trimmedEmail) {
    errors.email = 'Informe o e-mail para continuar.'
  } else if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Informe um e-mail válido.'
  }

  if (options.passwordRequired && (!options.password || options.password.length < 6)) {
    errors.password = 'Informe uma senha temporária de no mínimo 6 caracteres.'
  }

  return errors
}

type UserIdentityFieldsProps = {
  idPrefix?: string
  value: UserIdentityValues
  errors?: UserIdentityErrors
  onChange: (next: UserIdentityValues) => void
  onClearError?: (field: keyof UserIdentityErrors) => void
  isStudentOnly: boolean
  studentAppEnabled: boolean
  sendInviteEmail: boolean
  onToggleSendInvite: (checked: boolean) => void
  password?: string
  onPasswordChange?: (next: string) => void
  showPhone?: boolean
  surfaceBg?: 'surface' | 'background'
}

export default function UserIdentityFields({
  idPrefix = 'user-identity',
  value,
  errors = {},
  onChange,
  onClearError,
  isStudentOnly,
  studentAppEnabled,
  sendInviteEmail,
  onToggleSendInvite,
  password = '',
  onPasswordChange,
  showPhone = true,
  surfaceBg = 'surface',
}: UserIdentityFieldsProps) {
  const canSendInvite = !isStudentOnly || studentAppEnabled
  const effectiveSendInvite = canSendInvite && sendInviteEmail
  const emailRequired = !isStudentOnly || effectiveSendInvite
  const showPasswordInput = !isStudentOnly && !effectiveSendInvite && Boolean(onPasswordChange)

  const inputBgClass = surfaceBg === 'background' ? 'bg-background' : 'bg-surface'
  const nameInvalid = Boolean(errors.name)
  const emailInvalid = Boolean(errors.email)
  const passwordInvalid = Boolean(errors.password)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            Nome <span className="text-red-400">*</span>
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            aria-required="true"
            aria-invalid={nameInvalid}
            value={value.name}
            onChange={(e) => {
              if (nameInvalid) onClearError?.('name')
              onChange({ ...value, name: e.target.value })
            }}
            placeholder="Nome completo"
            className={`w-full px-3.5 py-2 rounded-xl border ${inputBgClass} text-sm outline-none transition ${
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
            htmlFor={`${idPrefix}-email`}
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            E-mail{' '}
            {emailRequired ? (
              <span className="text-red-400">*</span>
            ) : (
              <span className="text-[10px] font-normal normal-case text-text-secondary/80">
                (opcional)
              </span>
            )}
          </label>
          <input
            id={`${idPrefix}-email`}
            type="email"
            aria-required={emailRequired}
            aria-invalid={emailInvalid}
            value={value.email}
            onChange={(e) => {
              if (emailInvalid) onClearError?.('email')
              onChange({ ...value, email: e.target.value })
            }}
            placeholder="pessoa@email.com"
            className={`w-full px-3.5 py-2 rounded-xl border ${inputBgClass} text-sm outline-none transition ${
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

      <div className={`grid grid-cols-1 ${showPhone ? 'sm:grid-cols-2' : ''} gap-3`}>
        {showPhone && (
          <div>
            <label
              htmlFor={`${idPrefix}-phone`}
              className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
            >
              Telefone / WhatsApp
            </label>
            <input
              id={`${idPrefix}-phone`}
              type="tel"
              inputMode="numeric"
              value={value.phone}
              onChange={(e) =>
                onChange({ ...value, phone: formatPhoneMask(e.target.value) })
              }
              placeholder="(43)99999-9999"
              className={`w-full px-3.5 py-2 rounded-xl border border-border ${inputBgClass} text-sm outline-none focus:border-accent`}
            />
          </div>
        )}

        <div>
          <label
            htmlFor={`${idPrefix}-gender`}
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            Gênero
          </label>
          <select
            id={`${idPrefix}-gender`}
            value={value.gender}
            onChange={(e) =>
              onChange({ ...value, gender: e.target.value as UserGender })
            }
            className={`w-full px-3.5 py-2 rounded-xl border border-border ${inputBgClass} text-sm outline-none focus:border-accent`}
          >
            {USER_GENDER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showPasswordInput && (
        <div>
          <label
            htmlFor={`${idPrefix}-password`}
            className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary mb-1"
          >
            Senha temporária <span className="text-red-400">*</span>
          </label>
          <input
            id={`${idPrefix}-password`}
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => {
              if (passwordInvalid) onClearError?.('password')
              onPasswordChange?.(e.target.value)
            }}
            placeholder="Mínimo 6 caracteres"
            className={`w-full px-3.5 py-2 rounded-xl border ${inputBgClass} text-sm outline-none transition ${
              passwordInvalid
                ? 'border-red-500 ring-2 ring-red-500/20 focus:border-red-400'
                : 'border-border focus:border-accent'
            }`}
          />
          {passwordInvalid && (
            <p className="mt-1 text-[11px] font-semibold text-red-400">
              {errors.password}
            </p>
          )}
        </div>
      )}

      {canSendInvite ? (
        <label
          className={`flex items-start gap-2.5 p-3 rounded-xl border border-border ${inputBgClass} cursor-pointer hover:border-accent/40 transition`}
        >
          <input
            type="checkbox"
            checked={sendInviteEmail}
            onChange={(e) => {
              if (!e.target.checked && emailInvalid) onClearError?.('email')
              onToggleSendInvite(e.target.checked)
            }}
            className="mt-0.5 rounded accent-accent"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
              Enviar convite de acesso por e-mail
            </p>
            <p className="text-[11px] text-text-secondary mt-0.5">
              {effectiveSendInvite
                ? 'A pessoa receberá um e-mail para confirmar o endereço e criar a própria senha.'
                : isStudentOnly
                  ? 'Marque esta opção se quiser liberar o acesso ao app para este aluno (exige e-mail).'
                  : 'Desmarcado: você define uma senha temporária e nenhum e-mail é enviado.'}
            </p>
          </div>
        </label>
      ) : (
        <p className="text-[11px] text-text-secondary">
          Acesso ao app para alunos desativado no plano desta academia — o e-mail é opcional e nenhum e-mail de confirmação será enviado.
        </p>
      )}
    </div>
  )
}