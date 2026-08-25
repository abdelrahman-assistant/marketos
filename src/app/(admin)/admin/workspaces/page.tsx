import { Building2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'

export default function WorkspacesAdminPage() {
  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Workspaces</h1>
      <Card className="glass-card">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">Coming soon</p>
            <p className="text-xs text-[var(--color-text-muted)]">
              Browse, search, and manage all workspaces across users.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
