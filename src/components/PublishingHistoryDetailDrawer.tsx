'use client'

import { ExternalLink } from 'lucide-react'
import { Drawer } from '@/components/ui/Drawer'
import { Button } from '@/components/ui/Button'
import type { PublishingHistoryItem } from '@/types/admin-publishing'

const statusColors: Record<string, string> = {
  published: 'text-green-600 bg-green-100',
  failed: 'text-red-600 bg-red-100',
  canceled: 'text-gray-500 bg-gray-100',
}

function formatTimeTaken(seconds: number | null): string {
  if (!seconds) return '-'
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}

interface PublishingHistoryDetailDrawerProps {
  open: boolean
  onClose: () => void
  item: PublishingHistoryItem | null
}

export function PublishingHistoryDetailDrawer({
  open, onClose, item,
}: PublishingHistoryDetailDrawerProps) {
  if (!item) return null

  return (
    <Drawer open={open} onClose={onClose} title="Publishing Details" wide>
      <div className="space-y-6">
        <div>
          <label className="text-xs font-medium text-[var(--color-text-muted)]">Content Title</label>
          <p className="text-sm text-[var(--color-text-primary)] mt-1">{item.content_title}</p>
        </div>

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
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Attempted At</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{new Date(item.attempted_at).toLocaleString()}</p>
          </div>
          {item.published_at && (
            <div>
              <label className="text-xs font-medium text-[var(--color-text-muted)]">Published At</label>
              <p className="text-sm text-[var(--color-text-primary)] mt-1">{new Date(item.published_at).toLocaleString()}</p>
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Time Taken</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1">{formatTimeTaken(item.time_taken_seconds)}</p>
          </div>
        </div>

        {item.platform_post_url && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Post URL</label>
            <a
              href={item.platform_post_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-[var(--color-primary)] hover:underline mt-1"
            >
              {item.platform_post_url} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {item.platform_post_id && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Platform Post ID</label>
            <p className="text-sm text-[var(--color-text-primary)] mt-1 font-mono">{item.platform_post_id}</p>
          </div>
        )}

        {item.error_message && (
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)]">Error</label>
            <p className="text-sm text-[var(--color-danger)] mt-1 bg-[var(--color-danger)]/5 p-3 rounded-[var(--radius-md)]">
              {item.error_message}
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
