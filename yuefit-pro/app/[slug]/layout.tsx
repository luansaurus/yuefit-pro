import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { getGymBySlug, getCurrentGymMembership } from '@/lib/data/gym'
import { GymProvider } from '@/contexts/GymContext'

export const instant = false

export default async function GymLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}) {
  await connection()

  const { slug } = await params
  const gym = await getGymBySlug(slug)

  if (!gym) {
    notFound()
  }

  const { permissions, status } = await getCurrentGymMembership(gym.id)

  return (
    <GymProvider gym={gym} permissions={permissions} memberStatus={status}>
      <div
        style={
          {
            '--gym-primary': gym.primary_color,
            '--gym-secondary': gym.secondary_color,
          } as React.CSSProperties
        }
        className="min-h-screen"
      >
        {children}
      </div>
    </GymProvider>
  )
}