import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { OwnerPageHeader } from '../OwnerPageHeader'

export default function AnalyticsLoading() {
  return (
    <div>
      <OwnerPageHeader title="Platform Analytics" description="Aggregated performance metrics across all workspaces." />
      <div className="grid grid-cols-3 gap-4 mb-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </div>
      <SkeletonCard />
    </div>
  )
}
