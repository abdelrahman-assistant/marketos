import { CalendarDays } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

export default function CalendarPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Calendar
        </h1>
      </div>

      <EmptyState
        icon={CalendarDays}
        title="Your schedule will appear here"
        description="Create and schedule content to see your publishing timeline."
      />
    </div>
  )
}
