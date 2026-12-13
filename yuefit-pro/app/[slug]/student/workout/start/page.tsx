import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Dumbbell,
  Plus,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/data/users'
import { getActiveRoutine } from '@/lib/data/routines'
import { WEEK_DAYS } from '@/lib/constants'
import { getTodayInAppTimezone } from '@/lib/date'
import WorkoutSelectorCard, {
  type SelectorWorkout,
} from '@/components/workout/WorkoutSelectorCard'

export const instant = false

export default async function WorkoutSelectorPage() {
  await connection()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  const profile = await getUserProfile(supabase, user.id)
  const now = getTodayInAppTimezone()
  const todayDayOfWeek = now.getDay()

  const latestRoutine = await getActiveRoutine(supabase, user.id, profile.partnerId)

  if (!latestRoutine) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-5 text-center">
        <div className="w-full max-w-md rounded-[2rem] bg-surface border border-border p-8">
          <div className="w-16 h-16 rounded-2xl bg-secondary/20 text-white mx-auto flex items-center justify-center mb-5">
            <Activity className="w-8 h-8 text-accent" />
          </div>
          <h1 className="font-display-dramatic text-3xl text-text-primary mb-2">
            Sem ficha ativa
          </h1>
          <p className="text-sm text-text-secondary mb-7">
            Monte sua primeira rotina ou registre um treino livre agora mesmo.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/routines/new"
              className="w-full py-3.5 px-6 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              Criar Minha Primeira Ficha
            </Link>
            <Link
              href="/workout/free"
              className="w-full py-3.5 px-6 rounded-full bg-surface-hover border border-border text-text-primary font-bold text-sm hover:border-secondary/60 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-accent" />
              Treino Livre
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const workouts = (latestRoutine.workouts || []) as SelectorWorkout[]
  const todayWorkouts = workouts.filter((w: any) =>
    w.target_days?.includes(todayDayOfWeek)
  )
  const otherWorkouts = workouts.filter(
    (w: any) => !w.target_days || !w.target_days.includes(todayDayOfWeek)
  )

  return (
    <div className="min-h-screen pb-16 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30">
          <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary hover:border-white/15 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Início
            </Link>

            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-text-secondary">
              Escolher Treino
            </span>

            <div className="w-16" />
          </div>
        </header>

        <main className="max-w-xl mx-auto px-5 mt-6 space-y-8">
          {/* Cabeçalho da Ficha */}
          <div className="animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/25 text-text-primary text-[11px] font-bold mb-2.5">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              {WEEK_DAYS[todayDayOfWeek]}
            </span>
            <h1 className="font-display-dramatic text-4xl sm:text-5xl text-text-primary">
              {latestRoutine.name}
            </h1>
            <p className="text-sm text-text-secondary mt-1.5">
              Escolha o treino sugerido de hoje ou qualquer outro da ficha.
            </p>
          </div>

          {/* Recomendado para Hoje */}
          <section className="space-y-3.5 animate-fade-in-up delay-100">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-text-secondary">
                Para Hoje
              </h2>
              <span className="text-xs font-semibold text-accent">
                {todayWorkouts.length > 0 ? `${todayWorkouts.length} agendado` : 'Descanso'}
              </span>
            </div>

            {todayWorkouts.length > 0 ? (
              <div className="space-y-4">
                {todayWorkouts.map((workout) => (
                  <WorkoutSelectorCard
                    key={workout.id}
                    workout={workout}
                    isToday={true}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[2rem] bg-surface border border-dashed border-border p-6 text-center">
                <p className="text-sm font-heading font-bold text-text-primary">
                  Nenhum treino agendado para hoje
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  Aproveite o descanso ou escolha outro treino da lista abaixo.
                </p>
              </div>
            )}
          </section>

          {/* Atalho de Treino Livre */}
          <section className="animate-fade-in-up delay-150">
            <Link
              href="/workout/free"
              className="group flex items-center justify-between gap-4 p-5 rounded-3xl bg-surface border border-border hover:border-accent/50 transition-all"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-11 h-11 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary">
                    Registrar Treino Livre
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Cardio, corrida ou treino avulso fora da ficha
                  </p>
                </div>
              </div>

              <ArrowUpRight className="w-5 h-5 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
            </Link>
          </section>

          {/* Outros treinos da ficha */}
          {otherWorkouts.length > 0 && (
            <section className="space-y-3.5 animate-fade-in-up delay-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-text-secondary flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5" />
                  Demais Treinos
                </h2>
                <span className="text-xs font-semibold text-text-secondary">
                  {otherWorkouts.length} opções
                </span>
              </div>

              <div className="space-y-3.5">
                {otherWorkouts.map((workout) => (
                  <WorkoutSelectorCard
                    key={workout.id}
                    workout={workout}
                    isToday={false}
                  />
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}