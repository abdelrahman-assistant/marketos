import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getNotifications } from '@/lib/actions/notifications'
import { getUserWorkspaceId } from '@/lib/workspace'
import { NotificationsClient } from './NotificationsClient'

export default async function NotificationsPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const workspaceId = await getUserWorkspaceId()

  const notifications = workspaceId ? await getNotifications(workspaceId) : []

  return <NotificationsClient workspaceId={workspaceId} initialNotifications={notifications} />
}