import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { FolderOpen, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/data/users'
import Header from '@/components/Header'
import RoutineCard, { type RoutineCardItem } from '@/components/routine/RoutineCard'

export const instant = false

export default async function RoutinesManagementPage() {
  await connection()

  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  const profile = await getUserProfile(supabase, user.id)

  let query = supabase
    .from('routines')
    .select(`
      id,
      name,
      created_at,
      workouts (
        id,
        name,
        target_days,
        is_duo,
        workout_exercises (
          sort_order,
          target_sets,
          target_reps,
          notes,
          technique,
          exercises (name)
        )
      )
    `)
    .order('created_at', { ascending: false })

  if (profile.partnerId) {
    query = query.or(`user_id.eq.${user.id},user_id.eq.${profile.partnerId}`)
  } else {
    query = query.eq('user_id', user.id)
  }

  const { data: routines } = await query
  const routineList = (routines || []) as RoutineCardItem[]

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <Header />

        <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
          <div className="flex items-end justify-between gap-4 animate-fade-in-up">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
                Biblioteca
              </p>
              <h1 className="font-display-dramatic text-4xl text-text-primary mt-0.5">
                Minhas Fichas
              </h1>
              <p className="text-xs text-text-secondary mt-1">
                {routineList.length}{' '}
                {routineList.length === 1 ? 'ficha cadastrada' : 'fichas cadastradas'}
              </p>
            </div>

            <Link
              href="/routines/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs shadow-neon hover:brightness-110 active:scale-95 transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              Nova Ficha
            </Link>
          </div>

          <div className="space-y-5 animate-fade-in-up delay-100">
            {routineList.length > 0 ? (
              routineList.map((routine, index) => (
                <RoutineCard
                  key={routine.id}
                  routine={routine}
                  isLatest={index === 0}
                />
              ))
            ) : (
              <div className="text-center py-16 px-6 rounded-[2rem] bg-surface border border-border">
                <div className="w-16 h-16 rounded-2xl bg-secondary/20 text-white mx-auto flex items-center justify-center mb-5">
                  <FolderOpen className="w-8 h-8 text-accent" />
                </div>
                <h2 className="text-xl font-heading font-bold text-text-primary mb-2">
                  Biblioteca Vazia
                </h2>
                <p className="text-sm text-text-secondary mb-6 max-w-xs mx-auto">
                  Crie sua primeira ficha de treino ou importe automaticamente com IA.
                </p>
                <Link
                  href="/routines/new"
                  className="inline-flex items-center gap-2 bg-accent text-[#030407] px-6 py-3.5 rounded-full font-black text-sm hover:brightness-110 transition-all shadow-neon"
                >
                  <Plus className="w-4 h-4 stroke-[2.8]" />
                  Criar Nova Ficha
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}