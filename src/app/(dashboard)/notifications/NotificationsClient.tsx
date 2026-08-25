'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, CheckCheck } from 'lucide-react'
import { getNotifications, markAllNotificationsRead } from '@/lib/actions/notifications'
import type { AppNotification } from '@/lib/actions/notifications'
import { useI18n } from '@/components/I18nProvider'


const typeStyles: Record<AppNotification['type'], string> = {
  success: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  error: 'bg-red-500/10 text-red-600 border-red-500/30',
  warning: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  info: 'bg-sky-500/10 text-sky-600 border-sky-500/30',
}

export function NotificationsClient({
  workspaceId,
  initialNotifications,
}: {
  workspaceId: string | null
  initialNotifications: AppNotification[]
}) {
  const { t } = useI18n()
  const router = useRouter()
  const [notifications, setNotifications] = useState(initialNotifications)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!workspaceId) return
    const next = await getNotifications(workspaceId)
    setNotifications(next)
    router.refresh()
  }, [workspaceId, router])

  useEffect(() => {
    const interval = setInterval(refresh, 60000)
    return () => clearInterval(interval)
  }, [refresh])

  const handleMarkAllRead = async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      await markAllNotificationsRead(workspaceId)
      await refresh()
    } finally {
      setLoading(false)
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('Notifications')}</h1>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" />
            {t('Mark all read')}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] py-16 text-center">
          <Bell className="mb-3 h-10 w-10 text-[var(--color-text-secondary)]" />
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">{t('No notifications yet')}</p>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            {t('Publishing results will appear here.')}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-4 transition-colors ${
                n.is_read ? 'border-[var(--color-border)]' : 'border-[var(--color-primary)]/40 bg-[var(--color-surface-secondary)]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${typeStyles[n.type]}`}>
                      {t(n.type)}
                    </span>
                    <h2 className="truncate text-sm font-semibold">{n.title}</h2>
                  </div>
                  {n.body && <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{n.body}</p>}
                  {n.link && (
                    <a
                      href={n.link}
                      className="mt-1 inline-block text-xs font-medium text-[var(--color-primary)] hover:underline"
                    >
                      {t('View →')}
                    </a>
                  )}
                </div>
                <time className="shrink-0 text-xs text-[var(--color-text-secondary)]">
                  {new Date(n.created_at).toLocaleString()}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
