import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import Header from '@/components/Header'
import WorkoutHistory from '@/components/WorkoutHistory'

export const instant = false

export default async function HistoryPage() {
  await connection()
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()
  if (authError || !user) redirect('/login')

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background relative selection:bg-accent/30 selection:text-accent overflow-hidden">
      <div className="relative z-10">
        <Header />

        <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
          <div className="flex items-center gap-3.5 animate-fade-in-up">
            <Link
              href="/"
              aria-label="Voltar ao início"
              className="p-2 rounded-full bg-surface border border-border text-text-secondary hover:text-text-primary hover:border-white/15 active:scale-95 transition-all shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
                Desempenho
              </p>
              <h1 className="font-display-dramatic text-4xl text-text-primary mt-0.5">
                Relatório de Treinos
              </h1>
            </div>
          </div>

          <WorkoutHistory userId={user.id} />
        </main>
      </div>
    </div>
  )
}