import { Skeleton } from '@/components/ui/Skeleton'
import { OwnerPageHeader } from '../OwnerPageHeader'

export default function SettingsLoading() {
  return (
    <div>
      <OwnerPageHeader title="Platform Settings" description="Configure global platform settings." />
      <div className="space-y-6">
        <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-4">
          <Skeleton className="h-4 w-24" />
          <div className="space-y-4">
            <div className="space-y-1">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-9 w-full" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        </div>
        <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-4">
          <Skeleton className="h-4 w-24" />
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-56" />
          <Skeleton className="h-8 w-32 rounded-[var(--radius-md)]" />
        </div>
      </div>
    </div>
  )
}
