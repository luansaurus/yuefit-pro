'use client'

import { createContext, useContext } from 'react'

export interface GymSettings {
  enable_financial: boolean
  enable_ai_import: boolean
  allow_student_edit_routine: boolean
  auto_block_overdue_days: number
}

export interface GymData {
  id: string
  name: string
  slug: string
  logo_url: string | null
  primary_color: string
  secondary_color: string
  settings: GymSettings
}

export interface GymPermissions {
  isSuperAdmin: boolean
  isAdmin: boolean
  isPersonal: boolean
  isStudent: boolean
}

interface GymContextValue {
  gym: GymData
  permissions: GymPermissions
  memberStatus: 'active' | 'inactive' | 'overdue' | null
  gymPath: (path?: string) => string
}

const GymContext = createContext<GymContextValue | null>(null)

export function GymProvider({
  gym,
  permissions,
  memberStatus,
  children,
}: {
  gym: GymData
  permissions: GymPermissions
  memberStatus: 'active' | 'inactive' | 'overdue' | null
  children: React.ReactNode
}) {
  const gymPath = (path = '') => {
    const clean = path.startsWith('/') ? path : `/${path}`
    return `/${gym.slug}${clean === '/' ? '' : clean}`
  }

  return (
    <GymContext.Provider value={{ gym, permissions, memberStatus, gymPath }}>
      {children}
    </GymContext.Provider>
  )
}

export function useGym() {
  const ctx = useContext(GymContext)
  if (!ctx) {
    throw new Error('useGym deve ser usado dentro de um GymProvider.')
  }
  return ctx
}
export function useOptionalGym() {
  return useContext(GymContext)
}