'use client'

import { use } from 'react'
import WorkoutExecution from '@/components/workout/WorkoutExecution'

export default function WorkoutExecutionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return <WorkoutExecution workoutId={id} />
}