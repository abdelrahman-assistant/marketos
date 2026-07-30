import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { OwnerPageHeader } from '../OwnerPageHeader'

export default function PaymentsLoading() {
  return (
    <div>
      <OwnerPageHeader title="Payments" description="Payment transactions across the platform." />
      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-6 w-24" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <SkeletonCard />
    </div>
  )
}
