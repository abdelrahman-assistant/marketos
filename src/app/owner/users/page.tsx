import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminUsers } from '@/lib/actions/admin'

export default async function OwnerUsersPage() {
  let data: Awaited<ReturnType<typeof getAdminUsers>> | null = null
  let error: string | null = null

  try {
    data = await getAdminUsers()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load users'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Users" description="All registered platform users." />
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
        title="Users"
        description={`All registered platform users.${data ? ` ${data.length} total.` : ''}`}
      />
      {data && data.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Email</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Display Name</th>
                  <th className="text-center py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Workspaces</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Plan</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.email} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                    <td className="py-3 px-4 text-[var(--color-text-primary)]">{u.email || '—'}</td>
                    <td className="py-3 px-4 text-[var(--color-text-secondary)]">{u.displayName || '—'}</td>
                    <td className="py-3 px-4 text-center text-[var(--color-text-primary)]">{u.workspaceCount}</td>
                    <td className="py-3 px-4">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        u.plan === 'Pro' ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' :
                        u.plan === 'Starter' ? 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]' :
                        'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                      }`}>{u.plan}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--color-text-muted)]">No users registered yet.</p>
          </div>
        </Card>
      )}
    </div>
  )
}
