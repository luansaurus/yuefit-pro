'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Check,
  Dumbbell,
  Flame,
  Play,
  Search,
  User,
  Users,
  X,
} from 'lucide-react'
import GroupClassAttendanceModal from './GroupClassAttendanceModal'

export type TrainerStudentWorkoutSummary = {
  id: string
  name: string
  target_days: number[] | null
  exercisesCount: number
}

export type TrainerStudentWithWorkouts = {
  id: string
  name: string
  email: string | null
  routineName: string | null
  workouts: TrainerStudentWorkoutSummary[]
}

export default function TrainerWorkoutHub({
  gymSlug,
  todayDayOfWeek,
  students,
  myWorkoutContent,
}: {
  gymSlug: string
  todayDayOfWeek: number
  students: TrainerStudentWithWorkouts[]
  myWorkoutContent: React.ReactNode
}) {
  const [mode, setMode] = useState<'mine' | 'students'>('students')
  const [search, setSearch] = useState('')
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null)
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false)

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return students
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
    )
  }, [students, search])

  const selectedStudents = useMemo(
    () => students.filter((s) => selectedStudentIds.includes(s.id)),
    [students, selectedStudentIds]
  )

  const focusedStudent =
    selectedStudents.find((s) => s.id === focusedStudentId) ||
    selectedStudents[0] ||
    null

  function toggleStudentSelection(studentId: string) {
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        const next = prev.filter((id) => id !== studentId)
        if (focusedStudentId === studentId) {
          setFocusedStudentId(next[0] || null)
        }
        return next
      }
      if (!focusedStudentId) {
        setFocusedStudentId(studentId)
      }
      return [...prev, studentId]
    })
  }

  return (
    <div className={selectedStudents.length > 0 ? 'pb-24' : ''}>
      {/* Barra de modo do Personal + Aula Coletiva */}
      <div className="max-w-xl mx-auto px-5 mt-5 space-y-3">
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-surface border border-border">
          <button
            type="button"
            onClick={() => setMode('students')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'students'
                ? 'bg-accent text-[#030407] shadow-neon'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Treinar Alunos ({students.length})
          </button>

          <button
            type="button"
            onClick={() => setMode('mine')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'mine'
                ? 'bg-accent text-[#030407] shadow-neon'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Meu Treino
          </button>
        </div>

        {/* Atalho Aula Coletiva (HIIT / FitDance) */}
        <button
          type="button"
          onClick={() => setIsAttendanceModalOpen(true)}
          className="w-full p-4 rounded-3xl border border-dashed border-accent/40 bg-surface hover:border-accent transition flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-heading font-bold text-text-primary">
                Aula Coletiva (HIIT, FitDance...)
              </p>
              <p className="text-xs text-text-secondary truncate">
                Marque presença das alunas para aparecer no app delas
              </p>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-accent text-[#030407] text-[11px] font-black shrink-0">
            Chamada
          </span>
        </button>
      </div>

      {mode === 'mine' ? (
        myWorkoutContent
      ) : (
        <main className="max-w-xl mx-auto px-5 mt-6 space-y-5">
          {/* Seleção de alunos no turno */}
          <section className="rounded-[2rem] bg-surface border border-border p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-heading font-bold text-text-primary">
                Selecione um ou mais alunos para treinar agora
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Os alunos selecionados ficam fixados na barra inferior para troca rápida.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aluno por nome..."
                className="w-full pl-9 pr-4 py-2 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
              />
            </div>

            {filteredStudents.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-6">
                Nenhum aluno encontrado.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {filteredStudents.map((st) => {
                  const isSelected = selectedStudentIds.includes(st.id)
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => toggleStudentSelection(st.id)}
                      className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        isSelected
                          ? 'border-accent bg-accent/10'
                          : 'border-border bg-background/60 hover:border-white/20'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-text-primary truncate">
                          {st.name}
                        </p>
                        <p className="text-[11px] text-text-secondary truncate">
                          {st.routineName
                            ? `${st.routineName} • ${st.workouts.length} treino(s)`
                            : 'Sem ficha ativa'}
                        </p>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? 'bg-accent border-accent text-[#030407]'
                            : 'border-border bg-surface text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* Treinos do aluno focado */}
          {focusedStudent && (
            <section className="rounded-[2rem] bg-surface border border-border p-5 space-y-3.5 animate-fade-in-up">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    Treinos de {focusedStudent.name}
                  </span>
                  <h3 className="text-lg font-heading font-bold text-text-primary truncate">
                    {focusedStudent.routineName || 'Sem ficha ativa'}
                  </h3>
                </div>

                <Link
                  href={`/${gymSlug}/trainer/students/${focusedStudent.id}`}
                  className="text-xs font-bold text-text-secondary hover:text-accent shrink-0"
                >
                  Ver ficha
                </Link>
              </div>

              {focusedStudent.workouts.length === 0 ? (
                <p className="text-xs text-text-secondary text-center py-6">
                  Este aluno ainda não possui treinos cadastrados.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {focusedStudent.workouts.map((w) => {
                    const isToday = w.target_days?.includes(todayDayOfWeek)
                    return (
                      <Link
                        key={w.id}
                        href={`/${gymSlug}/student/workout/${w.id}?studentId=${focusedStudent.id}&studentName=${encodeURIComponent(focusedStudent.name)}`}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                          isToday
                            ? 'border-accent/60 bg-accent/10 hover:bg-accent/15'
                            : 'border-border bg-background/60 hover:border-accent/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                            <Dumbbell className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-text-primary truncate">
                                {w.name}
                              </p>
                              {isToday && (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-accent text-[#030407]">
                                  Hoje
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-text-secondary">
                              {w.exercisesCount} exercício(s)
                            </p>
                          </div>
                        </div>

                        <span className="px-3 py-1.5 rounded-full bg-accent text-[#030407] text-xs font-black flex items-center gap-1 shrink-0">
                          <Play className="w-3 h-3 fill-current" />
                          Iniciar
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {/* Barra fixa inferior com os nomes dos alunos selecionados */}
      {selectedStudents.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="max-w-xl mx-auto space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Alunos em treino agora ({selectedStudents.length})
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {selectedStudents.map((st) => {
                const isFocused = focusedStudent?.id === st.id && mode === 'students'
                return (
                  <div
                    key={st.id}
                    className={`shrink-0 inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full text-xs font-bold border transition ${
                      isFocused
                        ? 'bg-accent text-[#030407] border-accent'
                        : 'bg-surface border-border text-text-primary'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMode('students')
                        setFocusedStudentId(st.id)
                      }}
                      className="cursor-pointer"
                    >
                      {st.name.split(' ')[0]}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStudentSelection(st.id)}
                      aria-label={`Remover ${st.name}`}
                      className="p-0.5 rounded-full hover:bg-black/15 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <GroupClassAttendanceModal
        isOpen={isAttendanceModalOpen}
        onClose={() => setIsAttendanceModalOpen(false)}
        students={students.map((s) => ({
          id: s.id,
          name: s.name,
          email: s.email,
        }))}
      />
    </div>
  )
}