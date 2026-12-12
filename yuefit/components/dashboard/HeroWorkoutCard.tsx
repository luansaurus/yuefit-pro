import Link from 'next/link'
import { Dumbbell, Play, Sparkles } from 'lucide-react'

type HeroWorkoutCardProps = {
  routineName: string
  workoutsCount: number
  hasOngoingWorkout: boolean
  targetHref: string
}

export default function HeroWorkoutCard({
  routineName,
  workoutsCount,
  hasOngoingWorkout,
  targetHref,
}: HeroWorkoutCardProps) {
  return (
    <div className="relative rounded-[2rem] bg-surface border border-border p-6 sm:p-7 overflow-hidden animate-fade-in-up delay-100">
      <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-white text-[11px] font-bold tracking-wide">
            <Dumbbell className="w-3.5 h-3.5" />
            {routineName}
          </span>
          <span className="text-xs font-semibold text-text-secondary">
            {workoutsCount} {workoutsCount === 1 ? 'treino' : 'treinos'}
          </span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-text-primary tracking-tight mb-5">
          {hasOngoingWorkout ? 'Treino em andamento' : 'Treino de Hoje'}
        </h2>

        <Link
          href={targetHref}
          className="w-full py-4 px-6 bg-accent text-[#030407] rounded-full font-black text-base flex items-center justify-center gap-2.5 shadow-neon hover:brightness-110 active:scale-[0.98] transition-all"
        >
          <Play className="w-5 h-5 fill-current" />
          {hasOngoingWorkout ? 'Continuar Treino' : 'Iniciar Treino'}
        </Link>

        <Link
          href="/workout/free"
          className="w-full mt-3 py-3 px-4 bg-surface-hover/70 border border-border text-text-secondary hover:text-text-primary hover:border-secondary/60 rounded-full font-bold text-xs flex items-center justify-center gap-2 transition-all"
        >
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          Registrar Treino Livre
        </Link>
      </div>
    </div>
  )
}