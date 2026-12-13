'use client'

import { useState } from 'react'
import { Check, Loader2, UserPlus } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import type { MembershipRow, UserRow } from './types'

export default function CreateUserForm({
  gymId,
  gymName,
  gyms,
  onCreated,
}: {
  gymId: string | null
  gymName?: string
  gyms?: { id: string; name: string; slug: string }[]
  onCreated: (user: UserRow, membership: MembershipRow | null) => void
}) {
  const toast = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [selectedGymId, setSelectedGymId] = useState<string>(gyms ? '' : gymId || '')
  const [isAdmin, setIsAdmin] = useState(false)
  const [isPersonal, setIsPersonal] = useState(false)
  const [isStudent, setIsStudent] = useState(true)
  const [creating, setCreating] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return

    setCreating(true)
    const res = await fetch('/api/super-admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
        gymId: gyms ? selectedGymId || null : gymId,
        isAdmin,
        isPersonal,
        isStudent,
      }),
    })

    const data = await res.json()
    setCreating(false)

    if (!res.ok) {
      toast.error(data.error || 'Erro ao criar usuário.')
      return
    }

    onCreated(data.user, data.membership)
    setName('')
    setEmail('')
    setPassword('')
    if (gyms) setSelectedGymId('')
    setIsAdmin(false)
    setIsPersonal(false)
    setIsStudent(true)

    toast.success(
      data.linkedExisting
        ? `Usuário "${data.user.name}" vinculado à academia!`
        : `Usuário "${data.user.name}" criado com sucesso!`
    )
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-accent" />
          Criar ou Vincular Usuário {gymName ? `em ${gymName}` : ''}
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          Se o e-mail já existir no sistema, a pessoa será vinculada automaticamente à academia escolhida.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome completo"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha temporária (6+)"
            className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        {gyms && (
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Vincular à academia (opcional)
            </label>
            <select
              value={selectedGymId}
              onChange={(e) => setSelectedGymId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
            >
              <option value="">Nenhuma academia (sem vínculo inicial)</option>
              {gyms.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} (/{g.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !isAdmin
                setIsAdmin(next)
                if (next) {
                  setIsPersonal(true)
                  setIsStudent(true)
                }
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                isAdmin
                  ? 'bg-accent text-[#030407] border-accent'
                  : 'bg-background text-text-secondary border-border'
              }`}
            >
              {isAdmin && <Check className="w-3 h-3 stroke-[3]" />}
              Admin
            </button>

            <button
              type="button"
              onClick={() => {
                if (isAdmin) return
                const next = !isPersonal
                setIsPersonal(next)
                if (next) setIsStudent(true)
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                isPersonal
                  ? 'bg-accent text-[#030407] border-accent'
                  : 'bg-background text-text-secondary border-border'
              }`}
            >
              {isPersonal && <Check className="w-3 h-3 stroke-[3]" />}
              Personal
            </button>

            <button
              type="button"
              onClick={() => {
                if (isAdmin || isPersonal) return
                setIsStudent(!isStudent)
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                isStudent
                  ? 'bg-accent text-[#030407] border-accent'
                  : 'bg-background text-text-secondary border-border'
              }`}
            >
              {isStudent && <Check className="w-3 h-3 stroke-[3]" />}
              Aluno
            </button>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2 rounded-full bg-accent text-[#030407] font-bold text-xs flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {creating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <UserPlus className="w-3.5 h-3.5" />
            )}
            Criar / Vincular
          </button>
        </div>
      </form>
    </section>
  )
}