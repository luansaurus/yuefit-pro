'use client'

import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CheckSquare,
  Flame,
  Loader2,
  Search,
  Square,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import CrudFormModal from '@/components/ui/CrudFormModal'

export type AttendanceStudentOption = {
  id: string
  name: string
  email: string | null
}

const PRESET_CLASSES = [
  'HIIT',
  'FitDance',
  'Funcional',
  'Spinning',
  'Pilates',
  'Alongamento',
]

export default function GroupClassAttendanceModal({
  isOpen,
  onClose,
  students,
}: {
  isOpen: boolean
  onClose: () => void
  students: AttendanceStudentOption[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [className, setClassName] = useState('HIIT')
  const [customClassName, setCustomClassName] = useState('')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const resolvedClassName = customClassName.trim() || className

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
    const ids = filteredStudents.map((s) => s.id)
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])))
  }

  async function handleRegisterAttendance() {
    if (!resolvedClassName) {
      toast.error('Escolha ou digite o nome da aula.')
      return
    }
    if (selectedIds.length === 0) {
      toast.error('Selecione pelo menos um aluno participante.')
      return
    }

    setSaving(true)
    const nowIso = new Date().toISOString()

    const payloads = selectedIds.map((userId) => ({
      user_id: userId,
      workout_id: null,
      custom_name: resolvedClassName,
      started_at: nowIso,
      completed_at: nowIso,
    }))

    const { error } = await supabase.from('workout_sessions').insert(payloads)
    setSaving(false)

    if (error) {
      toast.error('Erro ao registrar presença: ' + error.message)
      return
    }

    toast.success(
      `Presença em ${resolvedClassName} registrada para ${selectedIds.length} aluno(s)!`
    )
    setSelectedIds([])
    setCustomClassName('')
    onClose()
  }

  return (
    <CrudFormModal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      title="Registrar Aula Coletiva"
      subtitle="Marque quem participou — o treino já aparece no histórico e calendário do aluno"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Modalidade */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-accent" />
            Modalidade
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_CLASSES.map((item) => {
              const active = !customClassName.trim() && className === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setClassName(item)
                    setCustomClassName('')
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-accent text-[#030407] border-accent'
                      : 'bg-background border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>

          <input
            type="text"
            value={customClassName}
            onChange={(e) => setCustomClassName(e.target.value)}
            placeholder="Ou digite outra aula (ex: Zumba, Jump, Boxe)..."
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-xs outline-none focus:border-accent"
          />
        </div>

        {/* Busca + Seleção rápida */}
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
                  onClick={() => setSelectedIds([])}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary text-[11px] font-bold transition cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  Limpar
                </button>
              )}
            </div>

            <span className="text-xs text-text-secondary">
              Presentes:{' '}
              <strong className="text-accent">{selectedIds.length}</strong>
            </span>
          </div>
        </div>

        {/* Lista de alunos */}
        <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
          {filteredStudents.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-secondary">
              <Users className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
              Nenhum aluno encontrado.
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
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={saving || selectedIds.length === 0}
            onClick={handleRegisterAttendance}
            className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Confirmar {resolvedClassName} ({selectedIds.length})
          </button>
        </div>
      </div>
    </CrudFormModal>
  )
}