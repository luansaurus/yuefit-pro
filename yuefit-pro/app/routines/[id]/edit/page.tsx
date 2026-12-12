import { use } from 'react'
import RoutineForm from '@/components/RoutineForm'

export const instant = false // Desativa o shell instantâneo para aguardar os parâmetros da URL

export default function EditRoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  
  return <RoutineForm routineId={id} />
}