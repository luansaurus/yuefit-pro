'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useGymStudentAppEnabled(gymId: string | null | undefined) {
  const supabase = createClient()
  const [enabled, setEnabled] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!gymId) {
      setEnabled(false)
      setLoading(false)
      return
    }

    const targetGymId = gymId
    let active = true
    setLoading(true)

    async function load() {
      const { data, error } = await supabase
        .from('gyms')
        .select('settings')
        .eq('id', targetGymId)
        .maybeSingle()

      if (!active) return

      if (error) {
        setEnabled(false)
        setLoading(false)
        return
      }

      const settings = (data?.settings || {}) as Record<string, unknown>
      setEnabled(settings.enable_student_app === true)
      setLoading(false)
    }

    load()
    return () => {
      active = false
    }
  }, [gymId, supabase])

  return { studentAppEnabled: enabled, loadingStudentApp: loading }
}