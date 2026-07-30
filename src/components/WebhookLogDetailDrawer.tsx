'use client'

import { Drawer } from '@/components/ui/Drawer'
import { Button } from '@/components/ui/Button'
import type { WebhookLog } from '@/types/admin-webhooks'

const directionColors: Record<string, string> = {
  incoming: 'text-green-600 bg-green-100',
  outgoing: 'text-blue-600 bg-blue-100',
}

const statusColors: Record<string, string> = {
  success: 'text-green-600 bg-green-100',
  failed: 'text-red-600 bg-red-100',
  pending: 'text-yellow-600 bg-yellow-100',
}

interface WebhookLogDetailDrawerProps {
  open: boolean
  onClose: () => void
  log: WebhookLog | null
}

export function WebhookLogDetailDrawer({ open, onClose, log }: WebhookLogDetailDrawerProps) {
  if (!log) return null

  return (
    <Drawer open={open} onClose={onClose} title="Webhook Details" wide>
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Event Type</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1 font-mono">{log.event_type}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Direction</label>
            <p className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full mt-1 ${directionColors[log.direction] || 'text-gray-500 bg-gray-100'}`}>
              {log.direction}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Status</label>
            <p className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full mt-1 ${log.status ? (statusColors[log.status] || 'text-gray-500 bg-gray-100') : 'text-gray-500 bg-gray-100'}`}>
              {log.status || 'N/A'}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Created At</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{new Date(log.created_at).toLocaleString()}</p>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-[var(--color-text-muted)]">Payload</label>
          <pre className="mt-1 p-3 bg-[var(--color-surface-secondary)] rounded-[var(--radius-md)] overflow-x-auto text-xs text-[var(--color-text-primary)] max-h-64 overflow-y-auto">
            {JSON.stringify(log.payload, null, 2)}
          </pre>
        </div>

        {log.response && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Response</label>
            <pre className="mt-1 p-3 bg-[var(--color-surface-secondary)] rounded-[var(--radius-md)] overflow-x-auto text-xs text-[var(--color-text-primary)] max-h-64 overflow-y-auto">
              {JSON.stringify(log.response, null, 2)}
            </pre>
          </div>
        )}

        {log.error_message && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Error</label>
            <p className="text-sm text-[var(--color-danger)] mt-1 bg-[var(--color-danger)]/5 p-3 rounded-[var(--radius-md)]">
              {log.error_message}
            </p>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--color-border)]">
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Drawer>
  )
}
