import { PenSquare } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

export default function ContentPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Content
        </h1>
      </div>

      <EmptyState
        icon={PenSquare}
        title="No content yet"
        description="Your posts, drafts, and ideas will appear here. Create your first post to get started."
        actionLabel="Create your first post"
      />
    </div>
  )
}
