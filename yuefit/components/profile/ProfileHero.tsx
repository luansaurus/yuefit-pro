import { Activity, Percent, Ruler, Scale } from 'lucide-react'
import ProfileAvatarUpload from '@/components/profile/ProfileAvatarUpload'

type ProfileHeroProps = {
  userId: string
  userName: string
  email: string
  memberSince: string
  avatarUrl: string | null
  currentWeight: number | null
  heightCm: number | null
  bodyFat: number | null
  workoutsCount: number
}

export default function ProfileHero({
  userId,
  userName,
  email,
  memberSince,
  avatarUrl,
  currentWeight,
  heightCm,
  bodyFat,
  workoutsCount,
}: ProfileHeroProps) {
  return (
    <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
      {/* Faixa superior em Secondary */}
      <div className="relative bg-secondary/90 px-6 pt-6 pb-8 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-5">
          <ProfileAvatarUpload
            userId={userId}
            userName={userName}
            initialAvatarUrl={avatarUrl}
          />

          <div className="min-w-0">
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
              Membro desde {memberSince}
            </span>
            <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
              {userName}
            </h1>
            <p className="text-xs text-white/70 mt-1.5 truncate">{email}</p>
          </div>
        </div>
      </div>

      {/* Barra de KPIs integrada */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-border bg-surface">
        <div className="p-4 flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-accent" />
            Peso Atual
          </span>
          <span className="metric-numeral text-2xl text-text-primary">
            {currentWeight !== null ? `${currentWeight} kg` : '--'}
          </span>
        </div>

        <div className="p-4 flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-accent" />
            Treinos
          </span>
          <span className="metric-numeral text-2xl text-text-primary">
            {workoutsCount}
          </span>
        </div>

        <div className="p-4 flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5 text-accent" />
            Altura
          </span>
          <span className="metric-numeral text-2xl text-text-primary">
            {heightCm !== null ? `${heightCm} cm` : '--'}
          </span>
        </div>

        <div className="p-4 flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Percent className="w-3.5 h-3.5 text-accent" />
            Gordura
          </span>
          <span className="metric-numeral text-2xl text-text-primary">
            {bodyFat !== null ? `${bodyFat}%` : '--'}
          </span>
        </div>
      </div>
    </section>
  )
}