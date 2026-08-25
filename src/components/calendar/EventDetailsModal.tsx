'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarDays, Clock, ExternalLink, Table2, User, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PlatformTile } from '@/components/platform-icons'
import { EVENT_NAVIGATION, EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'
import { isPastDate } from '@/lib/calendar/validation'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'


function formatDateTime(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(/T\d{2}:\d{2}/.test(iso) ? { hour: 'numeric', minute: '2-digit' } : {}),
  })
}

interface EventDetailsModalProps {
  event: CalendarEvent
  workspaceId: string
  onClose: () => void
  /** Moves the event to a new date/time (keyboard alternative to drag & drop). */
  onMove?: (event: CalendarEvent, iso: string) => Promise<boolean | undefined>
}

const MOVABLE_TYPES: CalendarEvent['type'][] = ['task', 'content', 'planning', 'meeting', 'custom']

function toDateInput(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function EventDetailsModal({ event, workspaceId, onClose, onMove }: EventDetailsModalProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()
  const [moveOpen, setMoveOpen] = useState(false)
  const [moveDate, setMoveDate] = useState(toDateInput(new Date(event.startDate)))
  const [moving, setMoving] = useState(false)
  const config = EVENT_TYPE_CONFIG[event.type] || EVENT_TYPE_CONFIG.custom
  const Icon = config.icon
  const canNavigate =
    event.sourceId !== null &&
    event.sourceTable !== null &&
    (event.type === 'content' ||
      event.type === 'strategy' ||
      event.type === 'task' ||
      event.type === 'planning')
  const canMove = !!onMove && MOVABLE_TYPES.includes(event.type)

  const handleMove = async () => {
    if (!onMove || !moveDate) return
    const target = new Date(`${moveDate}T12:00:00`)
    if (Number.isNaN(target.getTime())) return
    const iso = target.toISOString()
    if (isSameIsoDay(iso, event.startDate)) {
      toast('error', t('Choose a different date'))
      return
    }
    if (isPastDate(iso)) {
      toast('error', t("Can't move events to past dates"))
      return
    }
    setMoving(true)
    try {
      await onMove(event, iso)
      toast('success', t('Event moved'))
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to move event'))
    } finally {
      setMoving(false)
    }
  }

  function isSameIsoDay(a: string, b: string): boolean {
    const da = new Date(a)
    const db = new Date(b)
    return (
      da.getFullYear() === db.getFullYear() &&
      da.getMonth() === db.getMonth() &&
      da.getDate() === db.getDate()
    )
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const openSource = () => {
    const path = EVENT_NAVIGATION[event.type](workspaceId, event.sourceId!)
    if (path) router.push(path)
  }

  const platforms = event.type === 'content' && event.platforms?.length ? event.platforms : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${t(config.label)} details`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl animate-in fade-in-0 zoom-in-95 duration-150"
      >
        {/* Header background glow */}
        <div
          className="absolute top-0 left-0 right-0 h-28 opacity-15 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${event.color}, transparent 70%)`,
          }}
        />

        <div className="relative flex items-center justify-between px-6 pt-5 pb-3">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-sm"
              style={{
                backgroundColor: `color-mix(in srgb, ${event.color} 20%, transparent)`,
                color: event.color,
                border: `1px solid color-mix(in srgb, ${event.color} 40%, transparent)`,
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(config.label)}
            </span>

            {platforms && (
              <div className="flex items-center gap-1">
                {platforms.map((p) => (
                  <PlatformTile key={p} platform={p} className="h-4 w-4 rounded-[4px]" />
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            aria-label={t('Close')}
            className="cursor-pointer p-1.5 rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative px-6 py-3">
          <h3 className="text-xl font-bold text-[var(--color-text-primary)] break-words leading-tight">
            {event.title}
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-4">
            <div className="flex items-center justify-between py-1 border-b border-[var(--color-border)]/50 last:border-b-0">
              <span className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
                <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {t('Start Date & Time')}
              </span>
              <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatDateTime(event.startDate)}
              </span>
            </div>

            {event.endDate && (
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-border)]/50 last:border-b-0">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {t('End Date')}
                </span>
                <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {formatDateTime(event.endDate)}
                </span>
              </div>
            )}

            {event.status && (
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-border)]/50 last:border-b-0">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        event.status === 'published'
                          ? '#10b981'
                          : event.status === 'scheduled'
                          ? '#3b82f6'
                          : event.status === 'in_progress'
                          ? '#f59e0b'
                          : '#94a3b8',
                    }}
                  />
                  {t('Status')}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize"
                  style={{
                    backgroundColor:
                      event.status === 'published'
                        ? 'rgba(16, 185, 129, 0.15)'
                        : event.status === 'scheduled'
                        ? 'rgba(59, 130, 246, 0.15)'
                        : event.status === 'in_progress'
                        ? 'rgba(245, 158, 11, 0.15)'
                        : 'rgba(148, 163, 184, 0.15)',
                    color:
                      event.status === 'published'
                        ? '#10b981'
                        : event.status === 'scheduled'
                        ? '#3b82f6'
                        : event.status === 'in_progress'
                        ? '#f59e0b'
                        : '#94a3b8',
                  }}
                >
                  {t(event.status.replace(/_/g, ' '))}
                </span>
              </div>
            )}

            {event.assignee && (
              <div className="flex items-center justify-between py-1 border-b border-[var(--color-border)]/50 last:border-b-0">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
                  <User className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {t('Assignee')}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)]/20 text-[10px] font-bold text-[var(--color-primary)]">
                    {event.assignee.name.charAt(0)}
                  </span>
                  {event.assignee.name}
                </span>
              </div>
            )}

            {event.sourceTable && (
              <div className="flex items-center justify-between py-1">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)]">
                  <Table2 className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {t('Source Type')}
                </span>
                <span className="text-xs font-semibold capitalize text-[var(--color-text-primary)]">
                  {event.sourceTable.replace(/_/g, ' ')}
                </span>
              </div>
            )}
          </div>

          {event.description && (
            <div className="mt-4 rounded-xl border border-[var(--color-border)]/70 bg-[var(--color-surface)] p-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
              <p className="font-semibold text-[var(--color-text-primary)] mb-1 text-[11px] uppercase tracking-wider">
                {t('Description')}
              </p>
              <p className="whitespace-pre-line">{event.description}</p>
            </div>
          )}
        </div>

        {moveOpen && (
          <div className="flex items-center gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-6 py-3">
            <input
              type="date"
              value={moveDate}
              onChange={(e) => setMoveDate(e.target.value)}
              aria-label={t('Move to date')}
              className="h-9 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-primary)] transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            <Button size="sm" variant="primary" onClick={handleMove} loading={moving}>
              {t('Move')}
            </Button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 rounded-b-[var(--radius-xl)]">
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onClose} className="h-9 px-4 text-xs font-medium">
              {t('Close')}
            </Button>
            {canMove && (
              <Button
                variant="secondary"
                onClick={() => setMoveOpen((v) => !v)}
                className="h-9 px-4 text-xs font-medium"
              >
                {moveOpen ? t('Cancel move') : t('Move to…')}
              </Button>
            )}
          </div>

          {canNavigate && (
            <Button variant="primary" onClick={openSource} className="h-9 px-4 text-xs font-medium">
               {t('Open')} {t(config.label)}
              <ExternalLink className="h-3.5 w-3.5 ml-1" />
            </Button>
          )}

          {!canNavigate && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <CalendarDays className="h-3.5 w-3.5" />
              {t('Informational Event')}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
