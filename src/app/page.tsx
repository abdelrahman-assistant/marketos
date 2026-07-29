import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/actions/workspace'
import { getDashboardData } from '@/lib/actions/dashboard'
import { getWorkspaceRole } from '@/lib/actions/members'
import { DashboardContent } from '@/components/DashboardContent'
import { DashboardShell } from '@/components/DashboardShell'
import { MarketingPage } from './MarketingPage'

export default async function HomePage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return <MarketingPage />
  }

  const workspaces = await getWorkspaces()

  if (workspaces.length === 0) {
    redirect('/workspace/create')
  }

  const workspace = workspaces[0]
  const [data, role] = await Promise.all([
    getDashboardData(workspace.id),
    getWorkspaceRole(workspace.id),
  ])

  return (
    <DashboardShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Dashboard
        </h1>
      </div>
      <DashboardContent workspaceId={workspace.id} data={data} role={role} />
    </DashboardShell>
  )
}
