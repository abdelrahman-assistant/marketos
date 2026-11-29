'use client'

import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { createTask } from '@/lib/actions/tasks'
import { createMeeting, createCustomEvent } from '@/lib/actions/calendar'
import { EVENT_TYPE_CONFIG, type CalendarEventType } from '@/lib/calendar/types'
import { isPastDate } from '@/lib/calendar/validation'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


interface CellQuickAddProps {
  date: Date
  workspaceId: string
  onSaved: () => void
  onCancel: () => void
}

const INLINE_TYPES: CalendarEventType[] = ['task', 'meeting', 'custom']

function toStartIso(date: Date): string {
  const d = new Date(date)
  d.setMinutes(0, 0, 0)
  if (d.getHours() === 0) d.setHours(9)
  return d.toISOString()
}

export function CellQuickAdd({ date, workspaceId, onSaved, onCancel }: CellQuickAddProps) {
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [type, setType] = useState<CalendarEventType>('task')
  const [saving, setSaving] = useState(false)

  const dayLabel = fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric' })

  const handleSave = async () => {
    if (!title.trim() || saving) return
    setSaving(true)
    try {
      const startIso = toStartIso(date)
      if (isPastDate(startIso)) throw new Error(t('Cannot create an event on a past date'))
      if (type === 'task') {
        await createTask(workspaceId, {
          title: title.trim(),
          description: '',
          status: 'todo',
          due_date: startIso,
          assignee_id: null,
        })
      } else if (type === 'meeting') {
        await createMeeting(workspaceId, { title: title.trim(), startDate: startIso })
      } else {
        await createCustomEvent(workspaceId, { title: title.trim(), startDate: startIso })
      }
      onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onClick={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault()
        handleSave()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          onCancel()
        }
      }}
      className="mb-0.5 flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-primary)]/40 bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-md)]"
      aria-label={`Quick add on ${dayLabel}`}
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t('Event name')}
        className="h-7 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
      />
      <div className="flex items-center gap-1.5">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as CalendarEventType)}
          aria-label={t('Event type')}
          className="h-7 min-w-0 flex-1 cursor-pointer appearance-none rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 text-[11px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
        >
          {INLINE_TYPES.map((type) => (
            <option key={type} value={type}>
              {t(EVENT_TYPE_CONFIG[type].label)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          aria-label={t('Cancel')}
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <button
          type="submit"
          disabled={!title.trim() || saving}
          className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check className="h-3 w-3" strokeWidth={3} />
          {t('Save')}
        </button>
      </div>
    </form>
  )
}
