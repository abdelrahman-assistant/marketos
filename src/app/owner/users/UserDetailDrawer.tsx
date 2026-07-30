'use client'

import { useState, useEffect } from 'react'
import {
  Mail, User, Calendar, Clock, CreditCard,
  Building2, Ban, CheckCircle, AlertCircle,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Drawer } from '@/components/ui/Drawer'
import { getUserDetail, type UserDetail } from '@/lib/actions/admin-users'

interface Props {
  userId: string | null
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
  if (!dateStr) return null
  try {
    return new Date(dateStr).toLocaleString()
  } catch {
    return dateStr
  }
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    suspended: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.active}`}>
      {status === 'active' ? <CheckCircle className="h-3 w-3" /> : <Ban className="h-3 w-3" />}
      {status}
    </span>
  )
}

export function UserDetailDrawer({ userId, onClose }: Props) {
  const [data, setData] = useState<UserDetail | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!userId) { setData(null); return }
    setLoading(true)
    getUserDetail(userId).then((d) => {
      setData(d)
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })
  }, [userId])

  return (
    <Drawer open={!!userId} onClose={onClose} title="User Details" wide>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center">
              <User className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">{data.display_name || data.email || 'Unknown'}</p>
              <StatusBadge status={data.status} />
            </div>
          </div>

          <Card>
            <div className="divide-y divide-[var(--color-border)]">
              <DetailRow icon={Mail} label="Email" value={data.email} />
              <DetailRow icon={User} label="Display name" value={data.display_name} />
              <DetailRow icon={CreditCard} label="Plan" value={data.plan} />
              <DetailRow icon={Calendar} label="Joined" value={formatDate(data.created_at)} />
              <DetailRow icon={Clock} label="Last sign in" value={formatDate(data.last_sign_in_at)} />
              <DetailRow icon={CheckCircle} label="Email confirmed" value={data.confirmed_at ? formatDate(data.confirmed_at) : 'No'} />
              <DetailRow icon={Building2} label="Workspaces" value={String(data.workspace_count)} />
            </div>
          </Card>

          {data.workspaces && data.workspaces.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">Workspaces</h3>
              <div className="space-y-2">
                {data.workspaces.map((w) => (
                  <Card key={w.id}>
                    <div className="flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="text-sm text-[var(--color-text-primary)] truncate">{w.name}</p>
                        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{new Date(w.created_at).toLocaleDateString()}</p>
                      </div>
                      <StatusBadge status={w.status} />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {data.workspaces && data.workspaces.length === 0 && (
            <Card>
              <div className="flex items-center justify-center py-6">
                <div className="text-center">
                  <Building2 className="h-6 w-6 text-[var(--color-text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--color-text-muted)]">No workspaces</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-6 w-6 text-[var(--color-text-muted)] mx-auto mb-2" />
            <p className="text-sm text-[var(--color-text-muted)]">Failed to load user details</p>
          </div>
        </div>
      )}
    </Drawer>
  )
}
