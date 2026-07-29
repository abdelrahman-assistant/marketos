import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminAiUsage } from '@/lib/actions/admin'

export default async function OwnerAiUsagePage() {
  let data: Awaited<ReturnType<typeof getAdminAiUsage>> | null = null
  let error: string | null = null

  try {
    data = await getAdminAiUsage()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load AI usage data'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="AI Usage" description="Platform-wide AI generation usage." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  return (
    <div>
      <OwnerPageHeader title="AI Usage" description="Platform-wide AI generation usage." />
      <Card>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <p className="text-sm text-[var(--color-text-muted)]">AI usage tracking not yet implemented.</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">Total workspaces: {data?.total || 0}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
