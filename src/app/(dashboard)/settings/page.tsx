import { Card } from '@/components/ui/Card'

export default function SettingsPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Settings
        </h1>
      </div>

      <Card className="max-w-lg">
        <p className="text-sm text-[var(--color-text-muted)]">
          Workspace settings will appear here.
        </p>
      </Card>
    </div>
  )
}
