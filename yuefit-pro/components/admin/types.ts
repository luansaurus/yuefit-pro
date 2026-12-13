import { Json } from "@/lib/supabase/database.types"

export type GymRow = {
  id: string
  name: string
  slug: string
  owner_id?: string | null
  logo_url: string | null
  primary_color: string | null
  is_active: boolean
  settings?: Json | Record<string, unknown> | null
}

export type UserRow = {
  id: string
  name: string
  email: string | null
  phone: string | null
  is_super_admin: boolean
  email_confirmed?: boolean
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