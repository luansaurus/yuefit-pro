import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/data/users'
import { getActiveRoutine } from '@/lib/data/routines'
import { getCompletedSessions, getOngoingSession } from '@/lib/data/sessions'
import { getUserGymsForSwitcher } from '@/lib/data/gymSwitcher'
import UserAvatar from '@/components/UserAvatar'
import type { WeekSessionItem } from '@/components/dashboard/WeekStrip'
import HeroWorkoutCard from '@/components/dashboard/HeroWorkoutCard'
import DashboardInteractiveSection from '@/components/dashboard/DashboardInteractiveSection'
import GymClosureBanner from '@/components/student/GymClosureBanner'
import GymSwitcherCard from '@/components/student/GymSwitcherCard'
import type { GymBusinessInfo } from '@/components/admin/types'

export const instant = false

const WEEK_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

function getStartOfWeek(date: Date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function toDateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default async function Dashboard({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()
  const { slug } = await params
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect(`/${slug}/login`)
  }

  const profile = await getUserProfile(supabase, user.id)
  const userName = profile.name || user.user_metadata?.name || 'Atleta'
  const firstName = userName.split(' ')[0]
  const partnerId = profile.partnerId
  const avatarUrl = profile.avatarUrl

  const latestRoutine = await getActiveRoutine(supabase, user.id, partnerId)
  const validSessions: WeekSessionItem[] = (
    await getCompletedSessions(supabase, user.id, partnerId)
  ).map((s: any) => ({
    ...s,
    workouts: s.workouts || (s.custom_name ? { name: s.custom_name } : null),
  }))

  const ongoingSession =
    (await getOngoingSession(supabase, user.id)) ??
    (partnerId ? await getOngoingSession(supabase, partnerId) : null)
  const hasOngoingWorkout = !!ongoingSession
  const targetHref = hasOngoingWorkout
    ? `/${slug}/student/workout/${ongoingSession.workout_id}`
    : `/${slug}/student/workout/start`

  const [
    { count: pendingInvoicesCount },
    { count: pendingContractsCount },
    { data: gymData },
    { data: membershipData },
    userGyms,
  ] = await Promise.all([
    supabase
      .from('invoices')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', user.id)
      .eq('status', 'pending'),
    supabase
      .from('student_contracts')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', user.id)
      .eq('status', 'pending_signature'),
    supabase
      .from('gyms')
      .select('id, name, settings, business_info')
      .eq('slug', slug)
      .maybeSingle(),
    supabase
      .from('gym_members')
      .select('is_personal, gyms!inner(slug)')
      .eq('user_id', user.id)
      .eq('gyms.slug', slug)
      .eq('status', 'active')
      .maybeSingle(),
    getUserGymsForSwitcher(supabase, user.id),
  ])

  const gymName = gymData?.name || 'Academia'
  const gymSettings = (gymData?.settings || {}) as Record<string, boolean>
  const hasFinancialModule = gymSettings.enable_financial !== false
  const businessInfo = (gymData?.business_info || {}) as GymBusinessInfo
  const isPersonal = Boolean(membershipData?.is_personal)

  // Agrupa sessões concluídas por dia (YYYY-MM-DD)
  const sessionsByDay = new Map<string, WeekSessionItem[]>()
  for (const session of validSessions) {
    if (!session.completed_at) continue
    const refDate = new Date(session.started_at || session.completed_at)
    const key = toDateKey(refDate)
    const current = sessionsByDay.get(key) || []
    current.push(session)
    sessionsByDay.set(key, current)
  }

  // Datas da semana atual (Seg a Dom) e sugestão por dia da ficha
  const now = new Date()
  const startOfWeek = getStartOfWeek(now)
  const todayKey = toDateKey(now)
  const routineWorkouts = Array.isArray(latestRoutine?.workouts)
    ? latestRoutine.workouts
    : []

  const suggestedWorkoutsByDay: Record<string, string | null> = {}

  const weekDays = WEEK_LABELS.map((label, idx) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + idx)
    const dateKey = toDateKey(d)

    suggestedWorkoutsByDay[dateKey] =
      routineWorkouts.length > 0
        ? routineWorkouts[idx % routineWorkouts.length]?.name || 'Treino da Ficha'
        : null

    return {
      dateKey,
      label,
      dayNumber: d.getDate(),
      isToday: dateKey === todayKey,
      sessions: sessionsByDay.get(dateKey) || [],
    }
  })

  // Contagem das últimas 5 semanas (para o Bento)
  const weeklyBars = Array.from({ length: 5 }, (_, idx) => {
    const weeksAgo = 4 - idx
    const weekStart = new Date(startOfWeek)
    weekStart.setDate(startOfWeek.getDate() - weeksAgo * 7)
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 7)

    const count = validSessions.filter((s) => {
      if (!s.completed_at) return false
      const dt = new Date(s.completed_at)
      return dt >= weekStart && dt < weekEnd
    }).length

    return {
      label: weeksAgo === 0 ? 'Hoje' : `S-${weeksAgo}`,
      count,
    }
  })

  const weeklyCompleted = weeklyBars[weeklyBars.length - 1]?.count || 0
  const workoutsInRoutine = routineWorkouts.length
  const weeklyGoal = workoutsInRoutine > 0 ? Math.min(workoutsInRoutine, 6) : 4

  const todayFormatted = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <main className="max-w-xl mx-auto px-5 mt-6">
          <div className="mb-5 flex items-center gap-3.5 animate-fade-in-up">
            <Link
              href={`/${slug}/student/profile`}
              aria-label="Abrir perfil"
              className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <UserAvatar
                avatarUrl={avatarUrl}
                userName={userName}
                size="md"
                className="hover:scale-105 transition-transform"
              />
            </Link>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary capitalize">
                {todayFormatted}
              </p>
              <h1 className="font-display-dramatic text-4xl sm:text-5xl text-text-primary mt-0.5 truncate">
                Olá, {firstName}
              </h1>
            </div>
          </div>

          <GymClosureBanner
            closures={businessInfo.closures}
            gymName={gymName}
          />

          <GymSwitcherCard
            userId={user.id}
            currentSlug={slug}
            gymName={gymName}
            businessInfo={businessInfo}
            gyms={userGyms}
          />

          {/* Atalho direto do Personal para iniciar treinos de alunos ou aulas coletivas */}
          {isPersonal && (
            <Link
              href={`/${slug}/student/workout/start`}
              className="mb-5 p-4 rounded-3xl bg-surface border border-accent/40 hover:border-accent transition-all flex items-center justify-between gap-3 group animate-fade-in-up"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-accent text-[#030407] flex items-center justify-center shrink-0 shadow-neon">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary">
                    Treinar Alunos &amp; Aulas
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    Acompanhe cargas dos alunos ou marque presença em HIIT / FitDance
                  </p>
                </div>
              </div>

              <ArrowUpRight className="w-5 h-5 text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </Link>
          )}

          {latestRoutine ? (
            <div className="space-y-5">
              <HeroWorkoutCard
                routineName={latestRoutine.name}
                workoutsCount={workoutsInRoutine}
                hasOngoingWorkout={hasOngoingWorkout}
                targetHref={targetHref}
              />

              <DashboardInteractiveSection
                weekDays={weekDays}
                suggestedWorkoutsByDay={suggestedWorkoutsByDay}
                allWorkoutsHref={`/${slug}/student/workout/start`}
                weeklyCompleted={weeklyCompleted}
                weeklyGoal={weeklyGoal}
                weeklyBars={weeklyBars}
                workoutsInRoutine={workoutsInRoutine}
                totalSessions={validSessions.length}
              />
            </div>
          ) : (
            <div className="space-y-5">
              {hasOngoingWorkout && (
                <HeroWorkoutCard
                  routineName="Treino em Andamento"
                  workoutsCount={1}
                  hasOngoingWorkout={true}
                  targetHref={targetHref}
                />
              )}

              <div className="text-center py-16 px-6 rounded-[2rem] bg-surface border border-border animate-fade-in-up delay-100">
                <div className="w-16 h-16 rounded-2xl bg-secondary/20 text-white mx-auto flex items-center justify-center mb-5">
                  <Activity className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-heading font-bold text-text-primary mb-2">
                  Sem ficha ativa
                </h2>
                <p className="text-sm text-text-secondary mb-6 max-w-xs mx-auto">
                  Monte seu primeiro pacote de treinos ou registre um treino livre agora mesmo.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    href={`/${slug}/student/routines/new`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-accent text-[#030407] px-6 py-3.5 rounded-full font-black text-sm hover:brightness-110 transition-all shadow-neon"
                  >
                    <Plus className="w-4 h-4" />
                    Criar Ficha
                  </Link>
                  <Link
                    href={`/${slug}/student/workout/free`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-surface-hover border border-border text-text-primary px-6 py-3.5 rounded-full font-bold text-sm hover:border-secondary/60 transition-all"
                  >
                    <Sparkles className="w-4 h-4 text-accent" />
                    Treino Livre
                  </Link>
                </div>
              </div>
            </div>
          )}

          {hasFinancialModule && (
            <Link
              href={`/${slug}/student/financial`}
              className="mt-5 p-4 rounded-3xl bg-surface border border-border hover:border-accent/50 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary">
                    Financeiro &amp; Contratos
                  </p>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    {pendingContractsCount
                      ? `${pendingContractsCount} contrato(s) aguardando assinatura`
                      : pendingInvoicesCount
                        ? `${pendingInvoicesCount} mensalidade(s) em aberto`
                        : 'Consulte suas mensalidades e contratos'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(pendingContractsCount || 0) + (pendingInvoicesCount || 0) > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                    {(pendingContractsCount || 0) + (pendingInvoicesCount || 0)}
                  </span>
                )}
                <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors" />
              </div>
            </Link>
          )}
        </main>
      </div>
    </div>
  )
}