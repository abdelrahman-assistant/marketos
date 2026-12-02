'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export interface PublishAlerts {
  reconnect: { id: string; network: string; handle: string }[]
  failedCount: number
}

export function PublishAlertsBanner({ workspaceId, alerts }: { workspaceId: string; alerts: PublishAlerts | null }) {
  const { t } = useI18n()
  const sig = alerts ? JSON.stringify([alerts.reconnect.map((a) => a.id).sort(), alerts.failedCount]) : ''
  const storageKey = `publish_alerts_dismissed_${workspaceId}`
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try { setDismissed(!!sig && localStorage.getItem(storageKey) === sig) } catch { /* storage unavailable */ }
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  if (!alerts || (!alerts.reconnect.length && !alerts.failedCount) || dismissed) return null
  const dismiss = () => {
    try { localStorage.setItem(storageKey, sig) } catch { /* storage unavailable */ }
    setDismissed(true)
  }
  const names = alerts.reconnect.map((a) => `${a.network} @${a.handle}`).join(', ')
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">
      <span className="font-medium">
        {alerts.reconnect.length > 0
          ? `${t('محتاج إعادة ربط الحساب:')} ${names}`
          : `${t('منشورات فشلت في آخر 7 أيام:')} ${alerts.failedCount}`}
      </span>
      {alerts.reconnect.length > 0 && alerts.failedCount > 0 && (
        <span>{`${t('منشورات فشلت في آخر 7 أيام:')} ${alerts.failedCount}`}</span>
      )}
      <Link href={`/workspace/${workspaceId}/connect`} className="ms-auto rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-700">
        {alerts.reconnect.length > 0 ? t('أعد الربط الآن') : t('راجع وأعد المحاولة')}
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t('Dismiss')}
        className="rounded-md p-1 text-red-700/70 transition-colors hover:bg-red-500/20 hover:text-red-700 dark:text-red-300/70 dark:hover:text-red-200"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
