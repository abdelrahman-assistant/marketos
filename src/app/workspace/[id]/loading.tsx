import { Card } from '@/components/ui/Card'

export default function WorkspaceLoading() {
  return (
    <div className="flex h-screen w-full bg-[var(--color-page)]">
      <aside className="hidden w-64 shrink-0 animate-pulse flex-col border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-4 lg:flex">
        <div className="mb-6 flex items-center gap-3">
          <div className="h-8 w-8 rounded-[var(--radius-md)] bg-[var(--color-surface-hover)]" />
          <div className="h-4 w-24 rounded bg-[var(--color-surface-hover)]" />
        </div>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="mb-2 h-9 rounded-[var(--radius-md)] bg-[var(--color-surface-hover)]" />
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6">
          <div className="h-4 w-40 rounded bg-[var(--color-surface-hover)]" />
          <div className="h-8 w-32 rounded-full bg-[var(--color-surface-hover)]" />
        </div>
        <div className="flex-1 space-y-6 p-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-24 rounded-[var(--radius-lg)] bg-[var(--color-surface-secondary)]" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="h-56">
              <div className="h-4 w-32 animate-pulse rounded bg-[var(--color-surface-hover)]" />
            </Card>
            <Card className="h-56">
              <div className="h-4 w-32 animate-pulse rounded bg-[var(--color-surface-hover)]" />
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}