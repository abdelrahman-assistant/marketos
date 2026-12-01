'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell } from 'lucide-react'
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/lib/actions/notifications'
import { useRouter } from 'next/navigation'
import { useViewportClamp } from '@/lib/use-viewport-clamp'
import { useI18n } from '@/components/I18nProvider'

type Notification = {
  id: string
  title: string
  body: string
  link?: string | null
  isRead: boolean
  createdAt: string
}

export function NotificationBell({ initialCount = 0 }: { initialCount: number }) {
  const { t, dir } = useI18n()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(initialCount)
  const [loading, setLoading] = useState(false)
  const [now, setNow] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useViewportClamp(panelRef, open)
  const router = useRouter()

  // Polling unread count every 30 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!open) {
        const count = await getUnreadCount()
        if (count.ok) setUnreadCount(count.data)
      }
    }, 30000)
    return () => clearInterval(interval)
  }, [open])

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function handleOpen() {
    if (open) {
      setOpen(false)
      return
    }
    setNow(Date.now())
    setOpen(true)
    setLoading(true)
    const data = await getNotifications()
    if (data.ok) setNotifications(data.data)
    setUnreadCount(0)
    setLoading(false)
    await markAllAsRead()
  }

  async function handleNotificationClick(n: Notification) {
    if (!n.isRead) {
      await markAsRead(n.id)
    }
    setOpen(false)
    if (n.link) router.push(n.link)
  }

  function timeAgo(dateString: string) {
    const diff = (now || Date.parse(dateString)) - new Date(dateString).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return t('الآن')
    if (mins < 60) return t('منذ {n} دقيقة', { n: mins })
    const hours = Math.floor(mins / 60)
    if (hours < 24) return t('منذ {n} ساعة', { n: hours })
    return t('منذ {n} يوم', { n: Math.floor(hours / 24) })
  }

  return (
    <div ref={ref} className="relative">
      {/* Bell Button */}
      <button
        onClick={handleOpen}
        aria-label={t('الإشعارات')}
        className="relative flex items-center justify-center h-9 w-9 rounded-full hover:bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
      >
        <Bell aria-hidden="true" className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div ref={panelRef} dir={dir} className="fixed inset-x-2 top-16 w-auto sm:absolute sm:start-auto sm:end-0 sm:top-[calc(100%+0.5rem)] sm:mt-2 sm:w-[380px] max-w-[calc(100vw-1rem)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50">
            <span className="text-sm font-bold text-[var(--color-text-primary)]">{t('الإشعارات')}</span>
            {notifications.some((n) => !n.isRead) && (
              <button
                onClick={() => {
                  setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
                }}
                className="text-xs font-medium text-[var(--color-primary)] hover:underline"
              >
                {t('تحديد الكل كمقروء')}
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[60vh] overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="py-12 text-center text-sm text-[var(--color-text-muted)] flex flex-col items-center gap-3">
                <div className="w-5 h-5 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin"></div>
                {t('جاري التحميل...')}
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--color-surface-secondary)] flex items-center justify-center">
                  <Bell className="w-6 h-6 text-[var(--color-text-muted)]" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-[var(--color-text-secondary)]">{t('لا توجد إشعارات')}</p>
              </div>
            ) : (
              <div className="flex flex-col">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`w-full text-right px-4 py-3.5 hover:bg-[var(--color-surface-secondary)] transition-colors border-b border-[var(--color-border)] last:border-0 ${
                      !n.isRead ? 'bg-[var(--color-primary)]/5' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {!n.isRead && (
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-[var(--color-primary)] shrink-0 shadow-[0_0_8px_rgba(0,102,204,0.4)]" />
                      )}
                      <div className={!n.isRead ? '' : 'mr-5'}>
                        <p className={`text-sm leading-snug ${!n.isRead ? 'font-semibold text-[var(--color-text-primary)]' : 'font-medium text-[var(--color-text-secondary)]'}`}>
                          {n.title}
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1 leading-relaxed line-clamp-2">
                          {n.body}
                        </p>
                        <p className="text-[10px] text-[var(--color-text-muted)] mt-2 font-medium">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
