'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  Loader2,
  MessageCircle,
  Search,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import UserAvatar from '@/components/UserAvatar'
import Header from '../Header'

export type TrainerStudentItem = {
  userId: string
  name: string
  email: string | null
  phone: string | null
  avatarUrl: string | null
  trainerId: string | null
  workoutsCount: number
  lastWorkoutAt: string | null
}

type TabId = 'my_students' | 'available'

export default function TrainerDashboard({
  gymId,
  gymName,
  gymSlug,
  currentTrainerId,
  isAdmin,
  initialStudents,
}: {
  gymId: string
  gymName: string
  gymSlug: string
  currentTrainerId: string
  isAdmin: boolean
  initialStudents: TrainerStudentItem[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('my_students')
  const [students, setStudents] = useState<TrainerStudentItem[]>(initialStudents)
  const [search, setSearch] = useState('')
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null)

  const myStudents = students.filter((s) => s.trainerId === currentTrainerId)
  const availableStudents = students.filter(
    (s) => s.trainerId === null && s.userId !== currentTrainerId
  )

  const totalWorkoutsMyStudents = myStudents.reduce(
    (acc, s) => acc + s.workoutsCount,
    0
  )

  async function handleToggleClaim(studentId: string, claim: boolean) {
    setBusyStudentId(studentId)

    const { error } = await supabase.rpc('toggle_student_trainer', {
      p_gym_id: gymId,
      p_student_id: studentId,
      p_claim: claim,
    })

    setBusyStudentId(null)

    if (error) {
      toast.error(error.message || 'Não foi possível atualizar o vínculo.')
      return
    }

    setStudents((prev) =>
      prev.map((s) =>
        s.userId === studentId
          ? { ...s, trainerId: claim ? currentTrainerId : null }
          : s
      )
    )

    toast.success(
      claim ? 'Aluno vinculado à sua carteira!' : 'Aluno desvinculado.'
    )
  }

  const listToRender = (
    activeTab === 'my_students' ? myStudents : availableStudents
  ).filter((s) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      s.name.toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    )
  })

  function formatLastWorkout(dateStr: string | null) {
    if (!dateStr) return 'Sem treinos ainda'
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    })
  }

  function cleanPhoneForWhatsApp(phone: string) {
    const digits = phone.replace(/\D/g, '')
    return digits.startsWith('55') ? digits : `55${digits}`
  }

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <Header />
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        {/* Hero Card */}
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                  <ClipboardList className="w-3.5 h-3.5 text-accent" />
                  Área do Personal
                </span>
                <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                  {gymName}
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <Link
                    href={`/${gymSlug}/admin`}
                    className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition hidden sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href={`/${gymSlug}/student`}
                  className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  App Aluno
                </Link>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-3 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Meus Alunos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {myStudents.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-accent" />
                Disponíveis
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {availableStudents.length}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                Treinos
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {totalWorkoutsMyStudents}
              </span>
            </div>
          </div>
        </section>

        {/* Abas em Pílulas */}
        <div
          role="tablist"
          aria-label="Carteira de alunos"
          className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my_students'}
            onClick={() => setActiveTab('my_students')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'my_students'
                ? 'bg-accent text-[#030407] shadow-neon'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Meus Alunos ({myStudents.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'available'}
            onClick={() => setActiveTab('available')}
            className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'available'
                ? 'bg-accent text-[#030407] shadow-neon'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Sem Personal ({availableStudents.length})
          </button>
        </div>

        {/* Busca + Lista */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
          <div className="relative">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar aluno por nome ou e-mail..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm outline-none focus:border-accent"
            />
          </div>

          {listToRender.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <Dumbbell className="w-8 h-8 text-text-secondary/50 mx-auto" />
              <p className="text-sm font-semibold text-text-primary">
                {activeTab === 'my_students'
                  ? 'Nenhum aluno na sua carteira ainda'
                  : 'Nenhum aluno disponível sem personal'}
              </p>
              <p className="text-xs text-text-secondary">
                {activeTab === 'my_students'
                  ? 'Acesse a aba "Sem Personal" para vincular alunos.'
                  : 'Todos os alunos ativos já possuem acompanhamento.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {listToRender.map((student) => {
                const isBusy = busyStudentId === student.userId

                return (
                  <div
                    key={student.userId}
                    className="p-4 rounded-2xl border border-border bg-background/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        avatarUrl={student.avatarUrl}
                        userName={student.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{student.name}</p>
                        <p className="text-xs text-text-secondary truncate">
                          {student.workoutsCount} treinos • Último: {formatLastWorkout(student.lastWorkoutAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {student.phone && (
                        <a
                          href={`https://wa.me/${cleanPhoneForWhatsApp(student.phone)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl border border-border bg-surface text-emerald-400 hover:border-emerald-400/50 transition"
                          title="Chamar no WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}

                      {activeTab === 'my_students' ? (
                        <Link
  href={`/${gymSlug}/trainer/students/${student.userId}`}
  className="px-3 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1"
>
  Ficha
  <ChevronRight className="w-3.5 h-3.5" />
</Link>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleClaim(student.userId, true)}
                          className="px-3.5 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                          Assumir Aluno
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}