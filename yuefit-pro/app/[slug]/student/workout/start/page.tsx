import { connection } from 'next/server'
import { notFound, redirect } from 'next/navigation'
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
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import { getUserProfile } from '@/lib/data/users'
import { getActiveRoutine } from '@/lib/data/routines'
import { WEEK_DAYS } from '@/lib/constants'
import { getTodayInAppTimezone } from '@/lib/date'
import WorkoutSelectorCard, {
  type SelectorWorkout,
} from '@/components/workout/WorkoutSelectorCard'
import TrainerWorkoutHub, {
  type TrainerStudentWithWorkouts,
} from '@/components/workout/TrainerWorkoutHub'

export const instant = false

export default async function WorkoutSelectorPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()
  const { slug } = await params

  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const { user, permissions } = await getCurrentGymMembership(gym.id)
  if (!user) redirect(`/${slug}/login`)

  const supabase = await createClient()
  const profile = await getUserProfile(supabase, user.id)
  const now = getTodayInAppTimezone()
  const todayDayOfWeek = now.getDay()

  const latestRoutine = await getActiveRoutine(
    supabase,
    user.id,
    profile.partnerId
  )

  // Se for personal, carrega os alunos ativos da academia e suas fichas ativas
  let trainerStudents: TrainerStudentWithWorkouts[] = []
  if (permissions.isPersonal) {
    const { data: members } = await supabase
      .from('gym_members')
      .select(`
        user_id,
        users!user_id!inner ( id, name, email, is_super_admin )
      `)
      .eq('gym_id', gym.id)
      .eq('is_student', true)
      .eq('status', 'active')

    const validUsers = (members || [])
      .map((m: any) => m.users)
      .filter((u: any) => u && !u.is_super_admin)

    const studentIds = validUsers.map((u: any) => u.id as string)

    const routinesByStudent = new Map<
      string,
      { name: string; workouts: TrainerStudentWithWorkouts['workouts'] }
    >()

    if (studentIds.length > 0) {
      const { data: routinesData } = await supabase
        .from('routines')
        .select(`
          id, user_id, name, is_active, created_at,
          workouts (
            id, name, target_days,
            workout_exercises ( id )
          )
        `)
        .eq('gym_id', gym.id)
        .in('user_id', studentIds)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      for (const r of (routinesData || []) as any[]) {
        if (routinesByStudent.has(r.user_id)) continue
        routinesByStudent.set(r.user_id, {
          name: r.name,
          workouts: (r.workouts || []).map((w: any) => ({
            id: w.id,
            name: w.name,
            target_days: w.target_days || [],
            exercisesCount: Array.isArray(w.workout_exercises)
              ? w.workout_exercises.length
              : 0,
          })),
        })
      }
    }

    trainerStudents = validUsers
      .map((u: any) => {
        const activeRoutine = routinesByStudent.get(u.id)
        return {
          id: u.id,
          name: u.name,
          email: u.email || null,
          routineName: activeRoutine?.name || null,
          workouts: activeRoutine?.workouts || [],
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  const workouts = ((latestRoutine?.workouts || []) as SelectorWorkout[])
  const todayWorkouts = workouts.filter((w: any) =>
    w.target_days?.includes(todayDayOfWeek)
  )
  const otherWorkouts = workouts.filter(
    (w: any) => !w.target_days || !w.target_days.includes(todayDayOfWeek)
  )

  const myWorkoutContent = !latestRoutine ? (
    <div className="max-w-xl mx-auto px-5 mt-10 text-center">
      <div className="w-full rounded-[2rem] bg-surface border border-border p-8">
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
            href={`/${slug}/student/routines/new`}
            className="w-full py-3.5 px-6 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.8]" />
            Criar Minha Primeira Ficha
          </Link>
          <Link
            href={`/${slug}/student/workout/free`}
            className="w-full py-3.5 px-6 rounded-full bg-surface-hover border border-border text-text-primary font-bold text-sm hover:border-secondary/60 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            Treino Livre
          </Link>
        </div>
      </div>
    </div>
  ) : (
    <main className="max-w-xl mx-auto px-5 mt-6 space-y-8">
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

      <section className="space-y-3.5 animate-fade-in-up delay-100">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-text-secondary">
            Para Hoje
          </h2>
          <span className="text-xs font-semibold text-accent">
            {todayWorkouts.length > 0
              ? `${todayWorkouts.length} agendado`
              : 'Descanso'}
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

      <section className="animate-fade-in-up delay-150">
        <Link
          href={`/${slug}/student/workout/free`}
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
  )

  return (
    <div className="min-h-screen pb-16 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <header className="h-18 border-b border-border bg-background/85 backdrop-blur-xl sticky top-0 z-30">
          <div className="max-w-xl mx-auto px-5 h-full flex items-center justify-between gap-3">
            <Link
              href={`/${slug}/student`}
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

        {permissions.isPersonal ? (
          <TrainerWorkoutHub
            gymSlug={slug}
            todayDayOfWeek={todayDayOfWeek}
            students={trainerStudents}
            myWorkoutContent={myWorkoutContent}
          />
        ) : (
          myWorkoutContent
        )}
      </div>
    </div>
  )
}