'use client'

import { useMemo, useState } from 'react'
import { Check, Loader2, Search } from 'lucide-react'
import UserAvatar from '@/components/UserAvatar'
import type { TrainerStudentItem } from '@/components/trainer/TrainerDashboard'

type ExistingStudentPickerProps = {
  gymName: string
  students: TrainerStudentItem[]
  claimingId: string | null
  onClaim: (studentId: string) => Promise<void>
  onSwitchToNew: () => void
  onCancel: () => void
}

export default function ExistingStudentPicker({
  gymName,
  students,
  claimingId,
  onClaim,
  onSwitchToNew,
  onCancel,
}: ExistingStudentPickerProps) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return students
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q)
    )
  }, [students, search])

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Buscar aluno ativo em ${gymName}...`}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-8 text-center space-y-2 rounded-2xl border border-dashed border-border bg-background/40 p-4">
          <p className="text-sm font-semibold text-text-primary">
            Nenhum aluno disponível encontrado nesta academia
          </p>
          <button
            type="button"
            onClick={onSwitchToNew}
            className="px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-bold cursor-pointer"
          >
            Cadastrar Novo Aluno
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((student) => {
            const isClaiming = claimingId === student.userId
            return (
              <div
                key={student.userId}
                className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    avatarUrl={student.avatarUrl}
                    userName={student.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text-primary truncate">
                      {student.name}
                    </p>
                    <p className="text-xs text-text-secondary truncate">
                      {student.email || student.phone || 'Ativo na unidade'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!!claimingId}
                  onClick={() => onClaim(student.userId)}
                  className="px-3.5 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {isClaiming ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Vincular
                </button>
              </div>
            )
          })}
        </div>
      )}

      <div className="pt-2 flex items-center justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={!!claimingId}
          className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}