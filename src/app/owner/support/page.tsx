import { MessageSquare } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'

const tickets = [
  { user: 'user@example.com', subject: 'Cannot connect Instagram account', status: 'open', date: '2025-07-28' },
  { user: 'test@demo.com', subject: 'Billing question about Pro plan', status: 'resolved', date: '2025-07-27' },
]

export default function OwnerSupportPage() {
  return (
    <div>
      <OwnerPageHeader title="Support" description="User support tickets and inquiries." />
      <div className="flex items-center justify-center py-12 text-[var(--color-text-muted)]">
        <div className="text-center">
          <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-50" />
          <p className="text-sm">Support ticket system coming soon.</p>
          <p className="text-xs mt-1">{tickets.length} sample tickets shown below.</p>
        </div>
      </div>
      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">User</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Subject</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Date</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t, i) => (
                <tr key={i} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{t.user}</td>
                  <td className="py-3 px-4 text-[var(--color-text-primary)]">{t.subject}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs capitalize ${t.status === 'open' ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}>{t.status}</span>
                  </td>
                  <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{t.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
