import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminWorkspaces } from '@/lib/actions/admin'

export default async function OwnerWorkspacesPage() {
  let data: Awaited<ReturnType<typeof getAdminWorkspaces>> | null = null
  let error: string | null = null

  try {
    data = await getAdminWorkspaces()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load workspaces'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Workspaces" description="All workspaces across the platform." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  return (
    <div>
      <OwnerPageHeader
        title="Workspaces"
        description={`All workspaces across the platform.${data ? ` ${data.length} total.` : ''}`}
      />
      {data && data.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Name</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Owner</th>
                  <th className="text-center py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Members</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Plan</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Created</th>
                </tr>
              </thead>
              <tbody>
                {data.map((w) => (
                  <tr key={w.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)]">{w.name}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{w.ownerEmail || '—'}</td>
                    <td className="py-3 px-4 text-center text-[var(--color-text-primary)]">{w.memberCount}</td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        w.plan === 'Pro' ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' :
                        w.plan === 'Starter' ? 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]' :
                        'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                      }`}>{w.plan}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-xs ${w.status === 'Active' ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]'}`}>{w.status}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{new Date(w.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--color-text-muted)]">No workspaces created yet.</p>
          </div>
        </Card>
      )}
    </div>
  )
}
