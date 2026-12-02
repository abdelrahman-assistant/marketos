import { notFound } from 'next/navigation'
import { getUserDetails, getUserWorkspaces, getUserNotes, getAllPlans } from '@/lib/actions/admin'
import { must } from '@/lib/action-result'
import { UserDetailClient } from './UserDetailClient'

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [user, workspaces, notes, plans] = await Promise.all([
    getUserDetails(id),
    getUserWorkspaces(id),
    getUserNotes(id),
    getAllPlans(),
  ])
  if (!user.data) notFound()
  return (
    <UserDetailClient
      user={user.data}
      workspaces={must(workspaces)}
      notes={must(notes)}
      plans={plans.data || []}
    />
  )
}
