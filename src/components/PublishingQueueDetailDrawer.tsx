'use client'

import { Drawer } from '@/components/ui/Drawer'
import { Button } from '@/components/ui/Button'
import type { PublishingQueueItem } from '@/types/admin-publishing'

interface PublishingQueueDetailDrawerProps {
  open: boolean
  onClose: () => void
  item: PublishingQueueItem | null
  onRetry: (id: string) => void
  onCancel: (id: string) => void
}

const statusColors: Record<string, string> = {
  queued: 'text-blue-600 bg-blue-100',
  publishing: 'text-yellow-600 bg-yellow-100',
  published: 'text-green-600 bg-green-100',
  failed: 'text-red-600 bg-red-100',
  canceled: 'text-gray-500 bg-gray-100',
}

export function PublishingQueueDetailDrawer({
  open, onClose, item, onRetry, onCancel,
}: PublishingQueueDetailDrawerProps) {
  if (!item) return null

  return (
    <Drawer open={open} onClose={onClose} title="Publishing Details" wide>
      <div className="space-y-6">
        <div>
          <label className="text-xs font-medium text-[var(--color-text-muted)]">Content Title</label>
          <p className="text-sm text-[var(--color-text-primary)] mt-1">{item.content_title}</p>
        </div>

        {item.content_caption && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Caption</label>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1 whitespace-pre-wrap line-clamp-6">{item.content_caption}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Workspace</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{item.workspace_name}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">User</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{item.user_email || 'Unknown'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Platform</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1 capitalize">{item.platform}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Connected Account</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{item.connected_account_name || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Status</label>
            <p className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full mt-1 ${statusColors[item.status] || 'text-gray-500 bg-gray-100'}`}>
              {item.status}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Scheduled At</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">
              {item.scheduled_at ? new Date(item.scheduled_at).toLocaleString() : 'Not scheduled'}
            </p>
          </div>
        </div>

        {item.error_message && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Error</label>
            <p className="text-sm text-[var(--color-danger)] mt-1 bg-[var(--color-danger)]/5 p-3 rounded-[var(--radius-md)]">
              {item.error_message}
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 pt-4 border-t border-[var(--color-border)]">
          {['queued', 'failed'].includes(item.status) && (
            <Button onClick={() => onRetry(item.id)}>
              Retry Publishing
            </Button>
          )}
          {['queued', 'publishing'].includes(item.status) && (
            <Button variant="danger" onClick={() => onCancel(item.id)}>
              Cancel Publishing
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Drawer>
  )
}
