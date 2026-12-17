'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckSquare, Copy, Loader2, Search, Square, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import CrudFormModal from '@/components/ui/CrudFormModal'
import type { RoutineWithWorkouts } from './StudentDetailView'

type SimpleStudent = {
  id: string
  name: string
  email: string | null
}

export default function ReplicateRoutineModal({
  isOpen,
  onClose,
  gymId,
  currentStudentId,
  routine,
}: {
  isOpen: boolean
  onClose: () => void
  gymId?: string
  currentStudentId: string
  routine: RoutineWithWorkouts | null
}) {
  const supabase = createClient()
  const toast = useToast()

  const [students, setStudents] = useState<SimpleStudent[]>([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [customName, setCustomName] = useState('')
  const [replicating, setReplicating] = useState(false)
useEffect(() => {
    if (!isOpen || !gymId || !routine) return
    const currentGymId = gymId
    let active = true

    setCustomName(routine.name)
    setSelectedIds([])
    setSearch('')

    async function loadStudents() {
      setLoadingStudents(true)
      const { data: members } = await supabase
        .from('gym_members')
        .select('user_id')
        .eq('gym_id', currentGymId)
        .eq('is_student', true)

      const ids = (members || [])
        .map((m) => m.user_id)
        .filter((id) => id !== currentStudentId)

      if (!active) return

      if (ids.length === 0) {
        setStudents([])
        setLoadingStudents(false)
        return
      }

      const { data: usersData } = await supabase
        .from('users')
        .select('id, name, email')
        .in('id', ids)

      if (!active) return

      const sorted = ((usersData || []) as SimpleStudent[]).sort((a, b) =>
        a.name.localeCompare(b.name)
      )
      setStudents(sorted)
      setLoadingStudents(false)
    }

    loadStudents()
    return () => {
      active = false
    }
  }, [isOpen, gymId, currentStudentId, routine, supabase])

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
    )
  }, [students, search])

  function toggleStudent(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  function handleSelectAllFiltered() {
    const filteredIds = filteredStudents.map((s) => s.id)
    setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])))
  }

  function handleClearSelection() {
    setSelectedIds([])
  }

  async function handleReplicate() {
    if (!routine || !gymId) return
    if (selectedIds.length === 0) {
      toast.error('Selecione pelo menos um aluno.')
      return
    }
    if (!customName.trim()) {
      toast.error('Informe o nome da ficha.')
      return
    }

    setReplicating(true)
    try {
      const sortedWorkouts = [...routine.workouts].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )

      for (const targetStudentId of selectedIds) {
        const payload = sortedWorkouts.map((w) => ({
          id: 'temp-' + crypto.randomUUID(),
          name: w.name,
          targetDays: w.target_days || [],
          isDuo: !!w.is_duo,
          exercises: [...(w.workout_exercises || [])]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((we) => ({
              name: we.exercises?.name || '',
              sets: String(we.target_sets),
              reps: we.target_reps,
              technique: we.technique || 'Padrão',
              notes: we.notes || '',
            })),
        }))

        const { error } = await supabase.rpc('save_routine_for_student', {
          p_routine_id: null as unknown as string,
          p_target_user_id: targetStudentId,
          p_gym_id: gymId,
          p_name: customName.trim(),
          p_workouts: payload,
        })

        if (error) throw error
      }

      toast.success(
        `Ficha replicada para ${selectedIds.length} aluno(s)! Cada um recebeu uma cópia independente.`
      )
      onClose()
    } catch (err: any) {
      toast.error('Erro ao replicar ficha: ' + (err?.message || ''))
    } finally {
      setReplicating(false)
    }
  }

  return (
    <CrudFormModal
      isOpen={isOpen}
      onClose={() => !replicating && onClose()}
      title="Replicar Ficha para Outros Alunos"
      subtitle="Cada aluno selecionado receberá uma cópia independente para edição individual"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Nome da ficha replicada */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary block mb-1.5">
            Nome da ficha para os alunos selecionados
          </label>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Ex: Hipertrofia ABC"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        {/* Busca + Ações rápidas */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aluno por nome ou e-mail..."
              className="w-full rounded-full border border-border bg-background pl-9 pr-4 py-2 text-xs outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-bold hover:bg-accent/25 transition cursor-pointer disabled:opacity-50"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Selecionar todos
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary text-[11px] font-bold transition cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Limpar
                </button>
              )}
            </div>

            <span className="text-xs text-text-secondary">
              Selecionados:{' '}
              <strong className="text-accent">{selectedIds.length}</strong>
            </span>
          </div>
        </div>

        {/* Lista de alunos */}
        <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
          {loadingStudents ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-text-secondary">
              <Loader2 className="w-4 h-4 animate-spin text-accent" />
              Carregando alunos...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary">
              <Users className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
              Nenhum outro aluno encontrado nesta academia.
            </div>
          ) : (
            filteredStudents.map((st) => {
              const checked = selectedIds.includes(st.id)
              return (
                <label
                  key={st.id}
                  className={`p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition ${
                    checked
                      ? 'border-accent/50 bg-accent/10'
                      : 'border-border bg-background/60 hover:border-white/20'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStudent(st.id)}
                    className="rounded accent-accent shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text-primary truncate">
                      {st.name}
                    </p>
                    {st.email && (
                      <p className="text-[11px] text-text-secondary truncate">
                        {st.email}
                      </p>
                    )}
                  </div>
                </label>
              )
            })
          )}
        </div>

        {/* Rodapé */}
        <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={replicating}
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={replicating || selectedIds.length === 0}
            onClick={handleReplicate}
            className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {replicating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            Replicar para {selectedIds.length} aluno(s)
          </button>
        </div>
      </div>
    </CrudFormModal>
  )
}