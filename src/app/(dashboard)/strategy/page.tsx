import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { StrategyDashboard } from '@/components/StrategyDashboard'

export default async function StrategyPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user?.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          Create a workspace to get started.
        </p>
      </div>
    )
  }

  return <StrategyDashboard workspaceId={workspaceId} />
}
