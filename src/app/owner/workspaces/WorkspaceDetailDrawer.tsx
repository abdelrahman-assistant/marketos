'use client'

import { useState, useEffect } from 'react'
import {
  Building2, Mail, User, Calendar, Clock, CreditCard,
  Users, FileText, Activity, Ban, CheckCircle, XCircle, AlertCircle,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Drawer } from '@/components/ui/Drawer'
import { getWorkspaceDetail, type WorkspaceDetail } from '@/lib/actions/admin-workspaces'

interface Props {
  workspaceId: string | null
  onClose: () => void
}

function DetailRow({ icon: Icon, label, value }: { icon: any; label: string; value: string | null }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
        <p className="text-sm text-[var(--color-text-primary)] break-words">{value || '—'}</p>
      </div>
    </div>
  )
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    suspended: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    archived: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
  }
  const icons: Record<string, any> = {
    active: CheckCircle,
    suspended: Ban,
    archived: XCircle,
  }
  const Icon = icons[status] || CheckCircle
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${styles[status] || styles.active}`}>
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  )
}

export function WorkspaceDetailDrawer({ workspaceId, onClose }: Props) {
  const [data, setData] = useState<WorkspaceDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!workspaceId) { setData(null); return }
    setLoading(true)
    setError(null)
    getWorkspaceDetail(workspaceId)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load details'))
      .finally(() => setLoading(false))
  }, [workspaceId])

  return (
    <Drawer open={!!workspaceId} onClose={onClose} title="Workspace Details" wide>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle className="h-8 w-8 text-[var(--color-danger)] mb-3" />
          <p className="text-sm text-[var(--color-danger)]">{error}</p>
        </div>
      ) : !data ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-[var(--color-text-muted)]">Select a workspace to view details.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{data.name}</h3>
              <StatusBadge status={data.status} />
            </div>
            <p className="text-sm text-[var(--color-text-secondary)]">{data.owner_email}</p>
          </div>

          {/* Overview */}
          <Card>
            <h4 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Overview</h4>
            <div className="grid grid-cols-2 gap-x-6">
              <DetailRow icon={User} label="Owner" value={data.owner_name || data.owner_email} />
              <DetailRow icon={Mail} label="Owner Email" value={data.owner_email} />
              <DetailRow icon={Calendar} label="Created" value={formatDate(data.created_at)} />
              <DetailRow icon={Clock} label="Last Activity" value={formatDate(data.activity_at)} />
              <DetailRow icon={CreditCard} label="Plan" value={`${data.plan}${data.plan_price > 0 ? ` — ${data.plan_price} EGP/mo` : ''}`} />
              <DetailRow icon={Users} label="Members" value={String(data.member_count)} />
              <DetailRow icon={FileText} label="Posts" value={String(data.content_count)} />
              {data.suspended_at && (
                <DetailRow icon={Ban} label="Suspended" value={formatDate(data.suspended_at)} />
              )}
              {data.deleted_at && (
                <DetailRow icon={XCircle} label="Archived" value={formatDate(data.deleted_at)} />
              )}
            </div>
          </Card>

          {/* Members */}
          <Card>
            <h4 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">
              Members ({data.members.length})
            </h4>
            {data.members.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">No members.</p>
            ) : (
              <div className="space-y-2">
                {data.members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2 border-b border-[var(--color-border)] last:border-0">
                    <div>
                      <p className="text-sm text-[var(--color-text-primary)]">{m.email || '—'}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {m.accepted ? 'Accepted' : 'Pending'}
                        {m.accepted_at ? ` — ${formatDate(m.accepted_at)}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full capitalize bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Content */}
          <Card>
            <h4 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">
              Recent Posts ({data.recent_content.length})
            </h4>
            {data.recent_content.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">No posts yet.</p>
            ) : (
              <div className="space-y-2">
                {data.recent_content.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2 border-b border-[var(--color-border)] last:border-0">
                    <div className="min-w-0 flex-1 mr-4">
                      <p className="text-sm text-[var(--color-text-primary)] truncate">{c.title || 'Untitled'}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {c.platform || 'No platform'} — {formatDate(c.updated_at)}
                      </p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                      c.status === 'published' ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' :
                      c.status === 'scheduled' ? 'bg-[var(--color-info)]/10 text-[var(--color-info)]' :
                      c.status === 'draft' ? 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]' :
                      'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                    }`}>
                      {c.status || 'draft'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </Drawer>
  )
}
