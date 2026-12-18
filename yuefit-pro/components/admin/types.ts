import type { Json } from '@/lib/supabase/database.types'

export type OpeningHoursSlot = {
  closed?: boolean
  open?: string
  close?: string
}

export type GymClosure = {
  id: string
  title: string
  start_date: string // YYYY-MM-DD
  end_date?: string  // YYYY-MM-DD (opcional, para recesso de vários dias)
  is_closed: boolean
  open?: string      // usado quando is_closed === false (horário especial)
  close?: string
  message?: string
}

export type GymBusinessInfo = {
  address?: string
  whatsapp?: string
  instagram?: string
  facebook?: string
  website?: string
  hours?: {
    weekdays?: OpeningHoursSlot
    saturday?: OpeningHoursSlot
    sunday?: OpeningHoursSlot
    holidays?: OpeningHoursSlot
  }
  closures?: GymClosure[]
  amenities?: string[]
  equipment?: string[]
}

export type BillingPlanRow = {
  id: string
  gym_id: string | null
  name: string
  description: string | null
  amount: number
  billing_cycle_days: number
  days_per_week: number | null
  is_active: boolean
  created_at: string
}

export type GymRow = {
  id: string
  name: string
  slug: string
  logo_url: string | null
  primary_color: string | null
  secondary_color?: string | null
  owner_id?: string | null
  is_active: boolean
  settings?: Json | Record<string, unknown> | null
  business_info?: GymBusinessInfo | Json | null
}

export type UserRow = {
  id: string
  name: string
  email: string | null
  phone?: string | null
  is_super_admin?: boolean
  email_confirmed?: boolean
  status?: boolean | null
  created_at?: string | null
}

export type MembershipRow = {
  id: string
  gym_id: string
  user_id: string
  is_admin: boolean
  is_personal: boolean
  is_student: boolean
  status: string
}

