import { DashboardMetrics } from './DashboardMetrics'
import { DashboardProgress } from './DashboardProgress'
import { DashboardUpcoming } from './DashboardUpcoming'
import { DashboardActivity } from './DashboardActivity'
import type { DashboardData } from '@/lib/actions/dashboard'

export function Dashboard({ data }: { data: DashboardData }) {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 p-4 md:p-6">
      <DashboardMetrics data={data.metrics} />
      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardProgress data={data.progress} />
        <DashboardUpcoming items={data.upcoming} />
      </div>
      <DashboardActivity items={data.activity} />
    </div>
  )
}