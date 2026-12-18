export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      access_logs: {
        Row: {
          created_at: string
          event_type: string
          gym_id: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string
          gym_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          gym_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_logs_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_plans: {
        Row: {
          amount: number
          billing_cycle_days: number
          created_at: string
          days_per_week: number | null
          description: string | null
          gym_id: string | null
          id: string
          is_active: boolean
          name: string
          trainer_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          billing_cycle_days?: number
          created_at?: string
          days_per_week?: number | null
          description?: string | null
          gym_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          trainer_id?: string | null
        }
        Update: {
          amount?: number
          billing_cycle_days?: number
          created_at?: string
          days_per_week?: number | null
          description?: string | null
          gym_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "billing_plans_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_plans_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          created_at: string | null
          external_api_id: string | null
          gif_url: string | null
          id: string
          muscle_group: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          external_api_id?: string | null
          gif_url?: string | null
          id?: string
          muscle_group?: string | null
          name: string
        }
        Update: {
          created_at?: string | null
          external_api_id?: string | null
          gif_url?: string | null
          id?: string
          muscle_group?: string | null
          name?: string
        }
        Relationships: []
      }
      gym_members: {
        Row: {
          can_edit_own_routines: boolean
          created_at: string | null
          goal: string | null
          gym_id: string
          gym_plan_id: string | null
          id: string
          is_admin: boolean
          is_personal: boolean
          is_student: boolean
          notes: string | null
          role: string
          schedule_days: string[] | null
          schedule_time: string | null
          status: string
          trainer_id: string | null
          trainer_plan_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_edit_own_routines?: boolean
          created_at?: string | null
          goal?: string | null
          gym_id: string
          gym_plan_id?: string | null
          id?: string
          is_admin?: boolean
          is_personal?: boolean
          is_student?: boolean
          notes?: string | null
          role?: string
          schedule_days?: string[] | null
          schedule_time?: string | null
          status?: string
          trainer_id?: string | null
          trainer_plan_id?: string | null
          user_id: string
        }
        Update: {
          can_edit_own_routines?: boolean
          created_at?: string | null
          goal?: string | null
          gym_id?: string
          gym_plan_id?: string | null
          id?: string
          is_admin?: boolean
          is_personal?: boolean
          is_student?: boolean
          notes?: string | null
          role?: string
          schedule_days?: string[] | null
          schedule_time?: string | null
          status?: string
          trainer_id?: string | null
          trainer_plan_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_members_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_members_gym_plan_id_fkey"
            columns: ["gym_plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_members_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_members_trainer_plan_id_fkey"
            columns: ["trainer_plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          business_info: NonNullable<Json>
          created_at: string | null
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          owner_id: string | null
          primary_color: string | null
          secondary_color: string | null
          settings: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          business_info?: NonNullable<Json>
          created_at?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          owner_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          settings?: NonNullable<Json>
          slug: string
        }
        Update: {
          business_info?: NonNullable<Json>
          created_at?: string | null
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          owner_id?: string | null
          primary_color?: string | null
          secondary_color?: string | null
          settings?: NonNullable<Json>
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "gyms_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          gym_id: string | null
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          status: string
          student_id: string
          subscription_id: string | null
          title: string
          trainer_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          due_date: string
          gym_id?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          student_id: string
          subscription_id?: string | null
          title: string
          trainer_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          gym_id?: string | null
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          student_id?: string
          subscription_id?: string | null
          title?: string
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "student_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      module_entitlements: {
        Row: {
          created_at: string
          enabled: boolean
          expires_at: string | null
          granted_by: string | null
          gym_id: string
          id: string
          module: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          expires_at?: string | null
          granted_by?: string | null
          gym_id: string
          id?: string
          module: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          expires_at?: string | null
          granted_by?: string | null
          gym_id?: string
          id?: string
          module?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "module_entitlements_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_entitlements_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_entitlements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          created_at: string | null
          due_date: string
          gym_id: string
          id: string
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          status: string
          student_id: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string | null
          due_date: string
          gym_id: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          student_id: string
          subscription_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string | null
          due_date?: string
          gym_id?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          status?: string
          student_id?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          billing_cycle_days: number
          created_at: string | null
          description: string | null
          gym_id: string
          id: string
          is_active: boolean
          name: string
          price_cents: number
        }
        ComputedFields: never
        Insert: {
          billing_cycle_days?: number
          created_at?: string | null
          description?: string | null
          gym_id: string
          id?: string
          is_active?: boolean
          name: string
          price_cents: number
        }
        Update: {
          billing_cycle_days?: number
          created_at?: string | null
          description?: string | null
          gym_id?: string
          id?: string
          is_active?: boolean
          name?: string
          price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "plans_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      routines: {
        Row: {
          created_at: string | null
          created_by: string | null
          gym_id: string | null
          id: string
          is_active: boolean | null
          is_template: boolean
          name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          gym_id?: string | null
          id?: string
          is_active?: boolean | null
          is_template?: boolean
          name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          gym_id?: string | null
          id?: string
          is_active?: boolean | null
          is_template?: boolean
          name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "routines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routines_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routines_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      student_contracts: {
        Row: {
          billing_plan_id: string | null
          content: string
          content_hash: string | null
          created_at: string
          gym_id: string | null
          id: string
          signature_data_url: string | null
          signed_at: string | null
          signed_user_agent: string | null
          status: string
          student_id: string
          title: string
          trainer_id: string | null
        }
        ComputedFields: never
        Insert: {
          billing_plan_id?: string | null
          content: string
          content_hash?: string | null
          created_at?: string
          gym_id?: string | null
          id?: string
          signature_data_url?: string | null
          signed_at?: string | null
          signed_user_agent?: string | null
          status?: string
          student_id: string
          title: string
          trainer_id?: string | null
        }
        Update: {
          billing_plan_id?: string | null
          content?: string
          content_hash?: string | null
          created_at?: string
          gym_id?: string | null
          id?: string
          signature_data_url?: string | null
          signed_at?: string | null
          signed_user_agent?: string | null
          status?: string
          student_id?: string
          title?: string
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_contracts_billing_plan_id_fkey"
            columns: ["billing_plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_contracts_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_contracts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_contracts_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      student_subscriptions: {
        Row: {
          amount: number
          created_at: string
          due_day: number
          gym_id: string | null
          id: string
          plan_id: string | null
          plan_name: string
          started_at: string
          status: string
          student_id: string
          trainer_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          due_day?: number
          gym_id?: string | null
          id?: string
          plan_id?: string | null
          plan_name: string
          started_at?: string
          status?: string
          student_id: string
          trainer_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          due_day?: number
          gym_id?: string | null
          id?: string
          plan_id?: string | null
          plan_name?: string
          started_at?: string
          status?: string
          student_id?: string
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "billing_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_subscriptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_subscriptions_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string | null
          gym_id: string
          id: string
          next_due_date: string
          plan_id: string
          start_date: string
          status: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          gym_id: string
          id?: string
          next_due_date: string
          plan_id: string
          start_date?: string
          status?: string
          student_id: string
        }
        Update: {
          created_at?: string | null
          gym_id?: string
          id?: string
          next_due_date?: string
          plan_id?: string
          start_date?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_measurements: {
        Row: {
          abdomen_cm: number | null
          arm_left_cm: number | null
          arm_right_cm: number | null
          body_fat_percentage: number | null
          calf_left_cm: number | null
          calf_right_cm: number | null
          chest_cm: number | null
          height_cm: number | null
          hip_cm: number | null
          id: string
          lean_mass_kg: number | null
          notes: string | null
          recorded_at: string | null
          recorded_by: string | null
          thigh_left_cm: number | null
          thigh_right_cm: number | null
          user_id: string
          waist_cm: number | null
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          abdomen_cm?: number | null
          arm_left_cm?: number | null
          arm_right_cm?: number | null
          body_fat_percentage?: number | null
          calf_left_cm?: number | null
          calf_right_cm?: number | null
          chest_cm?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          lean_mass_kg?: number | null
          notes?: string | null
          recorded_at?: string | null
          recorded_by?: string | null
          thigh_left_cm?: number | null
          thigh_right_cm?: number | null
          user_id: string
          waist_cm?: number | null
          weight_kg: number
        }
        Update: {
          abdomen_cm?: number | null
          arm_left_cm?: number | null
          arm_right_cm?: number | null
          body_fat_percentage?: number | null
          calf_left_cm?: number | null
          calf_right_cm?: number | null
          chest_cm?: number | null
          height_cm?: number | null
          hip_cm?: number | null
          id?: string
          lean_mass_kg?: number | null
          notes?: string | null
          recorded_at?: string | null
          recorded_by?: string | null
          thigh_left_cm?: number | null
          thigh_right_cm?: number | null
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_measurements_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_measurements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          default_goal: string | null
          default_notes: string | null
          email: string | null
          id: string
          invite_token: string | null
          is_super_admin: boolean
          last_gym_id: string | null
          name: string
          onboarding_completed: boolean
          partner_id: string | null
          phone: string | null
          status: boolean | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          default_goal?: string | null
          default_notes?: string | null
          email?: string | null
          id?: string
          invite_token?: string | null
          is_super_admin?: boolean
          last_gym_id?: string | null
          name: string
          onboarding_completed?: boolean
          partner_id?: string | null
          phone?: string | null
          status?: boolean | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          default_goal?: string | null
          default_notes?: string | null
          email?: string | null
          id?: string
          invite_token?: string | null
          is_super_admin?: boolean
          last_gym_id?: string | null
          name?: string
          onboarding_completed?: boolean
          partner_id?: string | null
          phone?: string | null
          status?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "users_last_gym_id_fkey"
            columns: ["last_gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          created_at: string | null
          exercise_id: string
          id: string
          notes: string | null
          sort_order: number
          target_reps: string
          target_sets: number
          technique: string | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          exercise_id: string
          id?: string
          notes?: string | null
          sort_order: number
          target_reps: string
          target_sets: number
          technique?: string | null
          workout_id: string
        }
        Update: {
          created_at?: string | null
          exercise_id?: string
          id?: string
          notes?: string | null
          sort_order?: number
          target_reps?: string
          target_sets?: number
          technique?: string | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_logs: {
        Row: {
          created_at: string | null
          exercise_id: string
          id: string
          is_partner: boolean | null
          reps: number
          session_id: string
          set_number: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          exercise_id: string
          id?: string
          is_partner?: boolean | null
          reps: number
          session_id: string
          set_number: number
          weight: number
        }
        Update: {
          created_at?: string | null
          exercise_id?: string
          id?: string
          is_partner?: boolean | null
          reps?: number
          session_id?: string
          set_number?: number
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          cardio_distance: number | null
          cardio_minutes: number | null
          cardio_type: string | null
          completed_at: string | null
          custom_name: string | null
          gym_id: string | null
          id: string
          photo_path: string | null
          started_at: string | null
          user_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          cardio_distance?: number | null
          cardio_minutes?: number | null
          cardio_type?: string | null
          completed_at?: string | null
          custom_name?: string | null
          gym_id?: string | null
          id?: string
          photo_path?: string | null
          started_at?: string | null
          user_id: string
          workout_id?: string | null
        }
        Update: {
          cardio_distance?: number | null
          cardio_minutes?: number | null
          cardio_type?: string | null
          completed_at?: string | null
          custom_name?: string | null
          gym_id?: string | null
          id?: string
          photo_path?: string | null
          started_at?: string | null
          user_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string | null
          id: string
          is_duo: boolean | null
          name: string
          routine_id: string
          target_days: number[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_duo?: boolean | null
          name: string
          routine_id: string
          target_days?: number[] | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_duo?: boolean | null
          name?: string
          routine_id?: string
          target_days?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "workouts_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invite: { Args: { token: string }; Returns: undefined }
      can_manage_billing: {
        Args: { p_gym_id: string; p_trainer_id: string }
        Returns: boolean
      }
      can_manage_student_billing: {
        Args: { p_gym_id: string; p_student_id: string }
        Returns: boolean
      }
      can_view_user: { Args: { p_target_user_id: string }; Returns: boolean }
      complete_onboarding: {
        Args: {
          p_avatar_url?: string
          p_gym_id: string
          p_name: string
          p_phone?: string
        }
        Returns: undefined
      }
      ensure_exercises: {
        Args: { p_names: string[] }
        Returns: {
          exercise_id: string
          exercise_name: string
        }[]
      }
      get_my_partner_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_ai_import: {
        Args: { p_gym_id: string; p_user_id: string }
        Returns: boolean
      }
      has_gym_role: {
        Args: { p_gym_id: string; p_roles: string[] }
        Returns: boolean
      }
      is_gym_staff: { Args: { p_gym_id: string }; Returns: boolean }
      is_staff_of_user: { Args: { p_target_user_id: string }; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      save_routine: {
        Args: {
          p_gym_id?: string
          p_is_template?: boolean
          p_name: string
          p_routine_id: string
          p_target_user_id?: string
          p_workouts: Json
        }
        Returns: string
      }
      save_routine_for_student: {
        Args: {
          p_gym_id: string
          p_name: string
          p_routine_id: string
          p_target_user_id: string
          p_workouts: Json
        }
        Returns: string
      }
      set_student_routine_edit: {
        Args: { p_gym_id: string; p_student_id: string; p_value: boolean }
        Returns: undefined
      }
      sign_student_contract: {
        Args: {
          p_contract_id: string
          p_signature_data_url: string
          p_user_agent?: string
        }
        Returns: {
          content_hash: string
          signed_at: string
        }[]
      }
      toggle_student_trainer: {
        Args: { p_claim: boolean; p_gym_id: string; p_student_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
