'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowRight, CalendarDays, Clock, ExternalLink, Table2, User, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EVENT_NAVIGATION, EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'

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
}

export function EventDetailsModal({ event, workspaceId, onClose }: EventDetailsModalProps) {
  const router = useRouter()
  const config = EVENT_TYPE_CONFIG[event.type]
  const Icon = config.icon
  // Only event types whose detail/landing pages exist today get a navigation
  // button. Campaign (Phase 08) and meeting/custom (no detail pages yet)
  // would 404 or loop back to the calendar, so they stay informational.
  const canNavigate =
    event.sourceId !== null &&
    event.sourceTable !== null &&
    (event.type === 'content' ||
      event.type === 'strategy' ||
      event.type === 'task' ||
      event.type === 'planning')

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${config.label} details`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
            style={{ backgroundColor: `${event.color}1a`, color: event.color }}
          >
            <Icon className="h-3.5 w-3.5" />
            {config.label}
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-4">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] break-words">
            {event.title}
          </h3>

          <div className="mt-4 space-y-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[var(--color-text-muted)]">Date</span>
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                {formatDateTime(event.startDate)}
              </span>
            </div>
            {event.endDate && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[var(--color-text-muted)]">Ends</span>
                <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                  {formatDateTime(event.endDate)}
                </span>
              </div>
            )}
            {event.status && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[var(--color-text-muted)]">Status</span>
                <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text-secondary)] capitalize">
                  {event.status.replace(/_/g, ' ')}
                </span>
              </div>
            )}
            {event.assignee && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[var(--color-text-muted)]">Assignee</span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                  <User className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {event.assignee.name}
                </span>
              </div>
            )}
            {event.sourceTable && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[var(--color-text-muted)]">Source</span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium capitalize text-[var(--color-text-primary)]">
                  <Table2 className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {event.sourceTable.replace(/_/g, ' ')}
                </span>
              </div>
            )}
          </div>

          {event.description && (
            <p className="mt-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {event.description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 rounded-b-[var(--radius-xl)]">
          {canNavigate && (
            <Button variant="primary" onClick={openSource}>
              Open {config.label}
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}
          {!canNavigate && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <CalendarDays className="h-3.5 w-3.5" />
              Informational event
              <ArrowRight className="h-3 w-3 opacity-0" aria-hidden />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
