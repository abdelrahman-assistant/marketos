import { Skeleton } from '@/components/ui/Skeleton'
import { WorkspaceCardSkeleton } from './WorkspaceManager'

export default function WorkspacesLoading() {
  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)]" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-80" />
          </div>
          <Skeleton className="h-11 w-40 rounded-[var(--radius-md)]" />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-10 w-full lg:max-w-xs rounded-[var(--radius-md)]" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-72 rounded-[var(--radius-md)]" />
            <Skeleton className="h-10 w-32 rounded-[var(--radius-md)]" />
            <Skeleton className="h-10 w-20 rounded-[var(--radius-md)]" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <WorkspaceCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  )
}