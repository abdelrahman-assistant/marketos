'use client'

import Image from 'next/image'
import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  X, Clock, Calendar as CalendarIcon, User,
  ExternalLink, Trash2, CheckCircle2, ChevronDown, Check,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PlatformTile } from '@/components/platform-icons'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import { EVENT_NAVIGATION, EVENT_TYPE_CONFIG, type CalendarEvent } from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'
import { isPastDate } from '@/lib/calendar/validation'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getWorkspaceMembers, type MemberWithProfile } from '@/lib/actions/members'
import { updateCalendarEvent, deleteCalendarEvent } from '@/lib/actions/calendar'
import { updateContent } from '@/lib/actions/content'
import { updateTask } from '@/lib/actions/tasks'
import { updatePlanningItem } from '@/lib/actions/planning'
import { fmtDate } from '@/lib/format-localized'

interface CalendarRightPanelProps {
  event: CalendarEvent
  workspaceId: string
  onClose: () => void
  onEventUpdated: () => void
}

function toDateInput(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toTimeInput(iso: string | null): string {
  if (!iso) return '09:00'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '09:00'
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

function formatFullDateRange(event: CalendarEvent): string {
  const start = new Date(event.startDate)
  if (Number.isNaN(start.getTime())) return ''
  const dateStr = fmtDate(start, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  if (event.allDay) return `${dateStr} (All day)`
  const startTime = formatTime(event.startDate)
  if (!event.endDate) return `${dateStr} · ${startTime}`
  const endTime = formatTime(event.endDate)
  return `${dateStr} · ${startTime} – ${endTime}`
}

export function CalendarRightPanel({
  event,
  workspaceId,
  onClose,
  onEventUpdated,
}: CalendarRightPanelProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  const config = EVENT_TYPE_CONFIG[event.type] || EVENT_TYPE_CONFIG.custom
  const TypeIcon = config.icon

  // Form state initialized from selected event
  const [title, setTitle] = useState(event.title)
  const [description, setDescription] = useState(event.description || '')
  const [dateStr, setDateStr] = useState(() => toDateInput(event.startDate))
  const [startTime, setStartTime] = useState(() => toTimeInput(event.startDate))
  const [endTime, setEndTime] = useState(() => (event.endDate ? toTimeInput(event.endDate) : ''))
  const [allDay, setAllDay] = useState(event.allDay)
  const [assigneeId, setAssigneeId] = useState<string>(event.assignee?.id || '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [assigneeDropdownOpen, setAssigneeDropdownOpen] = useState(false)

  // Reset form when event changes
   
  useEffect(() => {
    // Reset form fields when the selected event changes (keyed-by-prop pattern).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle(event.title)
    setDescription(event.description || '')
    setDateStr(toDateInput(event.startDate))
    setStartTime(toTimeInput(event.startDate))
    setEndTime(event.endDate ? toTimeInput(event.endDate) : '')
    setAllDay(event.allDay)
    setAssigneeId(event.assignee?.id || '')
  }, [event])

  // Load workspace members for assignee selection
  useEffect(() => {
    let active = true
    getWorkspaceMembers(workspaceId)
      .then((data) => {
        if (active) setMembers(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [workspaceId])

  const canNavigate =
    event.sourceId !== null &&
    event.sourceTable !== null &&
    (event.type === 'content' ||
      event.type === 'strategy' ||
      event.type === 'task' ||
      event.type === 'planning')

  const isReadOnly = event.type === 'holiday' || event.type === 'campaign' || event.type === 'strategy'
  const canDelete = event.sourceId !== null && (event.type === 'meeting' || event.type === 'custom')

  const openSource = () => {
    const path = EVENT_NAVIGATION[event.type](workspaceId, event.sourceId!)
    if (path) router.push(path)
  }

  const handleSave = async () => {
    if (isReadOnly) return
    if (!title.trim()) {
      toast('error', t('Title is required'))
      return
    }

    if (!dateStr) {
      toast('error', t('Date is required'))
      return
    }

    // Build new start ISO
    const startHourMin = allDay ? '00:00:00' : `${startTime || '09:00'}:00`
    const targetDate = new Date(`${dateStr}T${startHourMin}`)
    if (Number.isNaN(targetDate.getTime())) {
      toast('error', t('Invalid date format'))
      return
    }
    const newStartIso = targetDate.toISOString()

    // Validate past dates if schedule moved
    if (newStartIso !== event.startDate && isPastDate(newStartIso)) {
      toast('error', t("Can't schedule events in the past"))
      return
    }

    // Build new end ISO
    let newEndIso: string | null = null
    if (!allDay && endTime) {
      const endTarget = new Date(`${dateStr}T${endTime}:00`)
      if (!Number.isNaN(endTarget.getTime())) {
        newEndIso = endTarget.toISOString()
      }
    }

    setSaving(true)
    try {
      if (event.type === 'meeting' || event.type === 'custom') {
        await updateCalendarEvent(event.sourceId!, {
          title: title.trim(),
          description: description.trim() || undefined,
          startDate: newStartIso,
          endDate: newEndIso,
          allDay,
        })
      } else if (event.type === 'task') {
        await updateTask(event.sourceId!, {
          title: title.trim(),
          description: description.trim(),
          due_date: newStartIso,
          assignee_id: assigneeId || null,
        })
      } else if (event.type === 'content') {
        await updateContent(event.sourceId!, {
          planned_at: newStartIso,
          caption: description.trim() || undefined,
        })
      } else if (event.type === 'planning') {
        await updatePlanningItem(event.sourceId!, {
          planned_date: newStartIso,
          topic: title.trim(),
          notes: description.trim() || undefined,
        })
      }

      toast('success', t('Event updated successfully'))
      onEventUpdated()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to update event'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = () => {
    if (!canDelete || !event.sourceId) return
    setConfirmDelete(true)
  }

  const doDelete = async () => {
    if (!canDelete || !event.sourceId) return
    setConfirmDelete(false)
    setDeleting(true)
    try {
      await deleteCalendarEvent(event.sourceId)
      toast('success', t('Event deleted'))
      onEventUpdated()
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to delete event'))
    } finally {
      setDeleting(false)
    }
  }

  const selectedMember = useMemo(() => {
    if (!assigneeId) return null
    return members.find((m) => m.user_id === assigneeId) || null
  }, [members, assigneeId])

  const platforms = event.type === 'content' && event.platforms?.length ? event.platforms : null

  return (
    <aside
      aria-label={t('Event details')}
      className="flex h-full w-full flex-col bg-[var(--color-surface)] border-l border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] shadow-lg overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shrink-0"
            style={{
              backgroundColor: `color-mix(in srgb, ${event.color} 18%, transparent)`,
              color: event.color,
              border: `1px solid color-mix(in srgb, ${event.color} 35%, transparent)`,
            }}
          >
            <TypeIcon className="h-3 w-3" />
            {t(config.label)}
          </span>

          {event.status && (
            <ContentStatusBadge status={event.status} />
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Form Body */}
      <div className="flex-1 p-4 space-y-4">
        {/* Title */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
            {t('Event Title')}
          </label>
          {isReadOnly ? (
            <p className="text-sm font-semibold text-[var(--color-text-primary)] break-words">
              {event.title}
            </p>
          ) : (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('Event title')}
              className="w-full h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-transparent transition-all"
            />
          )}
        </div>

        {/* Current Date + Time range display badge */}
        <div className="flex items-center gap-2 p-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]/70 border border-[var(--color-border)]/60 text-xs text-[var(--color-text-secondary)]">
          <Clock className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
          <span className="font-medium truncate">{formatFullDateRange(event)}</span>
        </div>

        {/* Platforms (if content) */}
        {platforms && (
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
              {t('Publishing to')}
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {platforms.map((p) => (
                <div key={p} className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-primary)]">
                  <PlatformTile platform={p} className="h-4 w-4 rounded-[3px]" />
                  <span className="capitalize">{p}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Edit Schedule Section */}
        {!isReadOnly && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {t('Edit Schedule')}
              </span>
              <label className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="rounded-[3px] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <span>{t('All Day')}</span>
              </label>
            </div>

            {/* Date input */}
            <div>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-transparent transition-all"
              />
            </div>

            {/* Time inputs */}
            {!allDay && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[var(--color-text-muted)] mb-1">
                    {t('Start Time')}
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-8 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--color-text-muted)] mb-1">
                    {t('End Time')}
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full h-8 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Assigned To Section */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5 flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            {t('Assigned to')}
          </label>

          {isReadOnly ? (
            event.assignee ? (
              <div className="flex items-center gap-2 p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs">
                {event.assignee.avatar ? (
                  <Image
                    src={event.assignee.avatar}
                    alt=""
                    width={20}
                    height={20}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[10px] font-bold text-[var(--color-primary)]">
                    {event.assignee.name.charAt(0)}
                  </span>
                )}
                <span className="font-medium text-[var(--color-text-primary)]">{event.assignee.name}</span>
              </div>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)] italic">{t('Unassigned')}</p>
            )
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setAssigneeDropdownOpen((v) => !v)}
                className="flex w-full h-9 items-center justify-between gap-2 px-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-left cursor-pointer hover:border-[var(--color-primary)]/40 transition-colors"
              >
                {selectedMember ? (
                  <div className="flex items-center gap-2 min-w-0">
                    {selectedMember.avatar_url ? (
                      <Image
                        src={selectedMember.avatar_url}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[10px] font-bold text-[var(--color-primary)]">
                        {(selectedMember.display_name || selectedMember.email || '?').charAt(0)}
                      </span>
                    )}
                    <span className="truncate font-medium text-[var(--color-text-primary)]">
                      {selectedMember.display_name || selectedMember.email}
                    </span>
                  </div>
                ) : event.assignee ? (
                  <div className="flex items-center gap-2 min-w-0">
                    {event.assignee.avatar ? (
                      <Image
                        src={event.assignee.avatar}
                        alt=""
                        width={20}
                        height={20}
                        className="h-5 w-5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[10px] font-bold text-[var(--color-primary)]">
                        {event.assignee.name.charAt(0)}
                      </span>
                    )}
                    <span className="truncate font-medium text-[var(--color-text-primary)]">
                      {event.assignee.name}
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--color-text-muted)]">{t('Unassigned')}</span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-muted)] shrink-0" />
              </button>

              {assigneeDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg p-1 animate-in fade-in-0 zoom-in-95 duration-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAssigneeId('')
                      setAssigneeDropdownOpen(false)
                    }}
                    className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[10px]">
                      —
                    </span>
                    <span>{t('Unassigned')}</span>
                    {assigneeId === '' && <Check className="h-3.5 w-3.5 ml-auto text-[var(--color-primary)]" />}
                  </button>

                  {members.map((m) => {
                    const id = m.user_id || ''
                    const name = m.display_name || m.email || t('Member')
                    const isSelected = assigneeId === id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setAssigneeId(id)
                          setAssigneeDropdownOpen(false)
                        }}
                        className="flex w-full items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] text-xs text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                      >
                        {m.avatar_url ? (
                          <Image
                            src={m.avatar_url}
                            alt=""
                            width={20}
                            height={20}
                            className="h-5 w-5 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[10px] font-bold text-[var(--color-primary)]">
                            {name.charAt(0)}
                          </span>
                        )}
                        <span className="truncate flex-1 text-left">{name}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-[var(--color-primary)]" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Description Field */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
            {t('Description')}
          </label>
          {isReadOnly ? (
            event.description ? (
              <p className="text-xs text-[var(--color-text-secondary)] whitespace-pre-line leading-relaxed p-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50">
                {event.description}
              </p>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)] italic">{t('No description')}</p>
            )
          ) : (
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('Add description or notes…')}
              rows={3}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-transparent transition-all resize-none"
            />
          )}
        </div>

        {/* Quick link to source document */}
        {canNavigate && (
          <div className="pt-2">
            <Button
              variant="secondary"
              onClick={openSource}
              className="w-full h-8 text-xs font-medium justify-center gap-1.5"
            >
              <span>{t('Open')} {t(config.label)}</span>
              <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      {/* Footer Action Buttons */}
      <div className="p-4 border-t border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface-secondary)]/40 shrink-0 space-y-2">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={onClose}
            className="flex-1 h-9 text-xs font-medium"
            disabled={saving}
          >
            {t('Cancel')}
          </Button>

          {!isReadOnly && (
            <Button
              variant="primary"
              onClick={handleSave}
              loading={saving}
              className="flex-1 h-9 text-xs font-semibold"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t('Save')}
            </Button>
          )}
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="flex w-full items-center justify-center gap-1.5 py-1 text-xs text-[var(--color-danger)] hover:underline opacity-80 hover:opacity-100 transition-opacity cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('Delete event')}
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void doDelete()}
        title={t('Delete event')}
        message={t('Are you sure you want to delete this event?')}
        confirmLabel={t('Delete event')}
        variant="danger"
        loading={deleting}
      />
    </aside>
  )
}
