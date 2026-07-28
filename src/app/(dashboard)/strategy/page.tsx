import { Target } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

export default function StrategyPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Strategy
        </h1>
      </div>

      <EmptyState
        icon={Target}
        title="Complete your strategy"
        description="Define your brand, goals, and audience to unlock smarter AI suggestions."
        actionLabel="Start strategy"
      />
    </div>
  )
}
