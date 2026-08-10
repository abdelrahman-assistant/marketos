'use client'

import { useState } from 'react'
import { CalendarPlus, CheckCircle2, FileText, ListChecks, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { createTask } from '@/lib/actions/tasks'
import { isPastDate } from '@/lib/calendar/validation'

interface QuickCreatePopoverProps {
  date: Date
  workspaceId: string
  onClose: () => void
  onAddContent: (date: Date) => void
  onCreated: () => void
}

function toDateInput(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function QuickCreatePopover({
  date,
  workspaceId,
  onClose,
  onAddContent,
  onCreated,
}: QuickCreatePopoverProps) {
  const { toast } = useToast()
  const [mode, setMode] = useState<'choose' | 'task'>('choose')
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(toDateInput(date))
  const [saving, setSaving] = useState(false)

  const dayLabel = date.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  const handleCreateTask = async () => {
    if (!title.trim()) {
      toast('error', 'Task title is required')
      return
    }
    setSaving(true)
    try {
      const dueIso = new Date(`${dueDate}T09:00:00`)
      if (isPastDate(dueIso.toISOString())) throw new Error('Cannot create a task with a past due date')
      await createTask(workspaceId, { title, due_date: dueIso.toISOString() })
      toast('success', 'Task created')
      onCreated()
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create task')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick create"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
              <CalendarPlus className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                {mode === 'choose' ? 'Quick create' : 'New task'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">{dayLabel}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === 'choose' ? (
          <div className="p-4 space-y-2">
            <button
              type="button"
              onClick={() => onAddContent(date)}
              className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-3.5 text-left hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 transition-all cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <FileText className="h-4.5 w-4.5 text-[var(--color-primary)]" />
              </span>
              <span>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">Add Content</span>
                <span className="block text-xs text-[var(--color-text-muted)]">
                  Planned date prefilled for {dayLabel}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('task')}
              className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-3.5 text-left hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 transition-all cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-info)]/10">
                <ListChecks className="h-4.5 w-4.5 text-[var(--color-info)]" />
              </span>
              <span>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">Add Task</span>
                <span className="block text-xs text-[var(--color-text-muted)]">
                  Due date prefilled for {dayLabel}
                </span>
              </span>
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3.5">
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              autoFocus
            />
            <Input
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={() => setMode('choose')} disabled={saving}>
                Back
              </Button>
              <Button variant="primary" onClick={handleCreateTask} loading={saving}>
                <CheckCircle2 className="h-4 w-4" />
                Create task
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
