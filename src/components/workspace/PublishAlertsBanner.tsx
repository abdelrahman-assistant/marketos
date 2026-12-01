'use client'

import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'

export interface PublishAlerts {
  reconnect: { id: string; network: string; handle: string }[]
  failedCount: number
}

export function PublishAlertsBanner({ workspaceId, alerts }: { workspaceId: string; alerts: PublishAlerts | null }) {
  const { t } = useI18n()
  if (!alerts || (!alerts.reconnect.length && !alerts.failedCount)) return null
  const names = alerts.reconnect.map((a) => `${a.network} @${a.handle}`).join(', ')
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">
      <span className="font-medium">
        {alerts.reconnect.length > 0
          ? `${t('محتاج إعادة ربط الحساب:')} ${names}`
          : `${alerts.failedCount} ${t('منشورات فشل نشرها في آخر 7 أيام')}`}
      </span>
      {alerts.reconnect.length > 0 && alerts.failedCount > 0 && (
        <span>{`${alerts.failedCount} ${t('منشورات فشل نشرها في آخر 7 أيام')}`}</span>
      )}
      <Link href={`/workspace/${workspaceId}/connect`} className="ms-auto rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-700">
        {alerts.reconnect.length > 0 ? t('أعد الربط الآن') : t('راجع وأعد المحاولة')}
      </Link>
    </div>
  )
}
