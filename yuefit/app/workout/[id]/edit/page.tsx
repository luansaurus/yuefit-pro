import EditSessionForm from '@/components/EditSessionForm'

export const instant = false

export default async function EditWorkoutSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <EditSessionForm sessionId={id} />
}