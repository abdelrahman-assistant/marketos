import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import '@/styles/calendar.css'

export default async function CalendarPage() {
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
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Calendar
          </h1>
        </div>
        <div className="flex flex-col items-center justify-center py-16">
          <p className="text-sm text-[var(--color-text-muted)]">
            No workspace found. Create one first.
          </p>
        </div>
      </div>
    )
  }

  const planInfo = await getCurrentPlanInfo()
  const canPublish = planInfo.plan.has_publishing

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Calendar
        </h1>
        <CalendarShareButton workspaceId={workspaceId} />
      </div>
      <CalendarView workspaceId={workspaceId} canPublish={canPublish} />
    </div>
  )
}
