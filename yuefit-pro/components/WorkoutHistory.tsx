import { Activity } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/data/users'
import { getCompletedSessions } from '@/lib/data/sessions'
import HistorySessionCard from '@/components/history/HistorySessionCard'

export default async function WorkoutHistory({
  userId,
  limit,
}: {
  userId: string
  limit?: number
}) {
  const supabase = await createClient()

  const profile = await getUserProfile(supabase, userId)
  const sessions = await getCompletedSessions(supabase, userId, profile.partnerId, limit)

  const signedUrlsMap: Record<string, string> = {}
  const photoPaths = sessions
    .map((s: any) => s.photo_path)
    .filter((p: any): p is string => Boolean(p))

  if (photoPaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from('workout-photos')
      .createSignedUrls(photoPaths, 3600)

    if (signedList) {
      signedList.forEach((item) => {
        if (item.path && item.signedUrl) {
          signedUrlsMap[item.path] = item.signedUrl
        }
      })
    }
  }

  const getPreviousLog = (
    currentIndex: number,
    exerciseId: string,
    setNumber: number,
    searchingForPartnerLog: boolean
  ) => {
    for (let i = currentIndex + 1; i < sessions.length; i++) {
      const pastSession: any = sessions[i]
      const match = pastSession.workout_logs.find((log: any) => {
        if (log.exercise_id !== exerciseId || log.set_number !== setNumber) return false
        const isMyLog = pastSession.user_id === userId ? !log.is_partner : log.is_partner
        return searchingForPartnerLog ? !isMyLog : isMyLog
      })
      if (match) return match
    }
    return null
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12 px-6 rounded-[2rem] bg-surface border border-border animate-fade-in-up">
        <div className="w-14 h-14 rounded-2xl bg-secondary/20 text-accent mx-auto flex items-center justify-center mb-4">
          <Activity className="w-7 h-7" />
        </div>
        <p className="text-base font-heading font-bold text-text-primary mb-1">
          Sem histórico
        </p>
        <p className="text-xs text-text-secondary">
          Seus relatórios aparecerão aqui assim que você concluir um treino.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3 animate-fade-in-up delay-100">
      {sessions.map((session: any, sessionIndex: number) => (
        <HistorySessionCard
          key={session.id}
          session={session}
          sessionIndex={sessionIndex}
          userId={userId}
          isLatest={sessionIndex === 0}
          showLatestBadge={!limit}
          signedPhotoUrl={session.photo_path ? signedUrlsMap[session.photo_path] : null}
          getPreviousLog={getPreviousLog}
        />
      ))}
    </div>
  )
}