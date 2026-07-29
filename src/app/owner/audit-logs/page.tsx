import { Clock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'

export default function OwnerAuditLogsPage() {
  return (
    <div>
      <OwnerPageHeader title="Audit Logs" description="Track administrative actions across the platform." />
      <div className="flex items-center justify-center py-12 text-[var(--color-text-muted)]">
        <div className="text-center">
          <Clock className="h-8 w-8 mx-auto mb-3 opacity-50" />
          <p className="text-sm">Audit logging system coming soon.</p>
        </div>
      </div>
      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Action</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Admin</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Target</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Date</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-8 text-center text-xs text-[var(--color-text-muted)]" colSpan={4}>No audit logs yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
