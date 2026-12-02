import { redirect } from 'next/navigation'

// Tasks no longer exist in the UI.
export default async function WorkspaceTasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/workspace/${id}/dashboard`)
}
