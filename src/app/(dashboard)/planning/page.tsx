import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getCampaigns, getCampaignPostCounts } from '@/lib/actions/campaign'
import { getContents } from '@/lib/actions/content'
import PlanningClient from './PlanningClient'

export default async function PlanningPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .is('deleted_at', null)
    .limit(1)

  const workspaceId = workspaces?.[0]?.id || null

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">No workspace found. Create one first.</p>
      </div>
    )
  }

  const [campaigns, postCounts, contents] = await Promise.all([
    getCampaigns(workspaceId),
    getCampaignPostCounts(workspaceId),
    getContents(workspaceId),
  ])

  return (
    <PlanningClient
      workspaceId={workspaceId}
      campaigns={campaigns}
      postCounts={postCounts}
      contents={contents}
    />
  )
}
