'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'

type Translate = (s: string) => string

const planLabel = (t: Translate, name?: string | null) => {
  if (!name) return '—'
  if (name === 'free') return t('Free')
  if (name === 'pro') return t('Pro')
  if (name === 'team') return t('Team')
  return name
}

interface WorkspaceDetails {
  id: string
  name: string
  createdAt: string
  suspendedAt: string | null
  archivedAt: string | null
  owner: { id: string; email: string; displayName: string | null; isTest: boolean }
  members: { id: string; email: string; displayName: string | null; role: string }[]
  channels: { id: string; network: string; handle: string; status: string; createdAt: string }[]
  storageBytes: number
  mediaCount: number
  contentCount: number
  lastActivityAt: string | null
  planName: string
  planStorageMb: number | null
  planChannelsLimit: number | null
}

function formatMb(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1)
}

export function WorkspaceDetailClient({ workspace }: { workspace: WorkspaceDetails }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const status = workspace.suspendedAt ? 'suspended' : workspace.archivedAt ? 'archived' : 'active'
  const storagePct = workspace.planStorageMb ? Math.min(100, (workspace.storageBytes / (workspace.planStorageMb * 1024 * 1024)) * 100) : 0

  const setStatus = async (action: 'suspend' | 'unsuspend' | 'archive' | 'restore') => {
    setBusy(action)
    try {
      const res = await fetch('/admin/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId: workspace.id, action, reason }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Request failed')
      toast('success', t('تم تنفيذ الإجراء'))
      router.refresh()
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/workspaces" className="text-sm text-[var(--color-primary)] hover:underline">
          {t('← مساحات العمل')}
        </Link>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{workspace.name}</h1>
        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
          status === 'active' ? 'bg-emerald-500/10 text-emerald-400'
          : status === 'suspended' ? 'bg-red-500/10 text-red-400'
          : 'bg-zinc-500/10 text-zinc-400'
        }`}>
          {status === 'active' ? t('نشط') : status === 'suspended' ? t('موقوف') : t('مؤرشف')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('نظرة عامة')}</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--color-text-muted)]">{t('المالك')}</dt>
              <dd>
                <Link href={`/admin/users/${workspace.owner.id}`} className="text-[var(--color-primary)] hover:underline" dir="ltr">
                  {workspace.owner.displayName || workspace.owner.email}
                </Link>
              </dd>
            </div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('الخطة')}</dt><dd className="text-[var(--color-text-primary)]">{planLabel(t, workspace.planName)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('تاريخ الإنشاء')}</dt><dd className="text-[var(--color-text-primary)]">{fmtDate(workspace.createdAt, { year: 'numeric', month: 'short', day: 'numeric' })}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('آخر نشاط')}</dt><dd className="text-[var(--color-text-primary)]">{workspace.lastActivityAt ? fmtDate(workspace.lastActivityAt, { year: 'numeric', month: 'short', day: 'numeric', time: true }) : t('لا يوجد نشاط')}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('المحتوى')}</dt><dd className="text-[var(--color-text-primary)]">{workspace.contentCount}</dd></div>
          </dl>

          <div className="mt-4">
            <div className="flex justify-between text-xs text-[var(--color-text-muted)] mb-1">
              <span>{t('التخزين')}</span>
              <span dir="ltr">{formatMb(workspace.storageBytes)} / {workspace.planStorageMb ?? '∞'} MB</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--color-surface)] overflow-hidden">
              <div className={`h-full rounded-full ${storagePct > 90 ? 'bg-red-500' : storagePct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${storagePct}%` }} />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('إجراءات')}</h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="ws-reason" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('السبب (يسجل في سجل التدقيق)')}</label>
              <input
                id="ws-reason" type="text" value={reason} onChange={(e) => setReason(e.target.value)}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {status === 'suspended' ? (
                <Button variant="primary" loading={busy === 'unsuspend'} onClick={() => setStatus('unsuspend')} className="px-4 py-2 text-sm">
                  {t('إلغاء الإيقاف')}
                </Button>
              ) : (
                <Button variant="danger" loading={busy === 'suspend'} onClick={() => setStatus('suspend')} className="px-4 py-2 text-sm">
                  {t('إيقاف')}
                </Button>
              )}
              {status === 'archived' ? (
                <Button variant="primary" loading={busy === 'restore'} onClick={() => setStatus('restore')} className="px-4 py-2 text-sm">
                  {t('استعادة من الأرشيف')}
                </Button>
              ) : (
                <Button variant="secondary" loading={busy === 'archive'} onClick={() => setStatus('archive')} className="px-4 py-2 text-sm">
                  {t('أرشفة')}
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">
            {t('القنوات')} <span className="text-xs font-normal text-[var(--color-text-muted)]" dir="ltr">{workspace.channels.length}{workspace.planChannelsLimit != null ? ` / ${workspace.planChannelsLimit}` : ''}</span>
          </h3>
          {workspace.channels.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('لا توجد قنوات مربوطة')}</p>
          ) : (
            <ul className="space-y-2">
              {workspace.channels.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--color-text-primary)]">{c.network} <span className="text-[var(--color-text-muted)]" dir="ltr">@{c.handle}</span></span>
                  <span className={`text-xs ${c.status === 'active' ? 'text-emerald-400' : 'text-amber-400'}`}>{c.status}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('الأعضاء')}</h3>
          {workspace.members.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('لا يوجد أعضاء')}</p>
          ) : (
            <ul className="space-y-2">
              {workspace.members.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--color-text-primary)]">{m.displayName || m.email}</span>
                  <span className="text-xs text-[var(--color-text-muted)]">{m.role}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
