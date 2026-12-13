'use client'

import { useState } from 'react'
import { Check, Loader2, UserPlus } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import type { MembershipRow, UserRow } from './types'

export default function CreateUserForm({
  gymId,
  gymName,
  onCreated,
}: {
  gymId: string | null
  gymName?: string
  onCreated: (user: UserRow, membership: MembershipRow | null) => void
}) {
  const toast = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [isPersonal, setIsPersonal] = useState(false)
  const [isStudent, setIsStudent] = useState(true)
  const [creating, setCreating] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !password) return

    setCreating(true)
    const res = await fetch('/api/super-admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
        gymId,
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
    setIsAdmin(false)
    setIsPersonal(false)
    setIsStudent(true)
    toast.success(`Usuário "${data.user.name}" criado com sucesso!`)
  }

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-6 space-y-4">
      <h2 className="font-heading font-bold text-base flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-accent" />
        Criar Novo Usuário {gymName ? `em ${gymName}` : ''}
      </h2>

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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                ['Admin', isAdmin, setIsAdmin],
                ['Personal', isPersonal, setIsPersonal],
                ['Aluno', isStudent, setIsStudent],
              ] as const
            ).map(([label, val, setter]) => (
              <button
                key={label}
                type="button"
                onClick={() => setter(!val)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                  val
                    ? 'bg-accent text-[#030407] border-accent'
                    : 'bg-background text-text-secondary border-border'
                }`}
              >
                {val && <Check className="w-3 h-3 stroke-[3]" />}
                {label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2 rounded-full bg-accent text-[#030407] font-bold text-xs flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
            Criar Usuário
          </button>
        </div>
      </form>
    </section>
  )
}