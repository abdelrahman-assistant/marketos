'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { SwotCategory, SwotPriority } from '@/types'
import { useI18n } from '@/components/I18nProvider'


const priorityOptions: { value: SwotPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const priorityStyles: Record<SwotPriority, string> = {
  low: 'text-[var(--color-text-muted)]',
  medium: 'text-[var(--color-warning)]',
  high: 'text-[var(--color-danger)]',
}

export interface SwotFormValues {
  title: string
  description: string
  priority: SwotPriority
  owner_id: string | null
  tags: string[]
  notes: string
}

export interface SwotCardFormProps {
  category: SwotCategory
  memberOptions: { id: string; name: string }[]
  initial?: Partial<SwotFormValues>
  onSave: (values: SwotFormValues) => Promise<void>
  onCancel: () => void
  saving?: boolean
}

function fieldClasses(input: string): string {
  return (
    'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow ' +
    input
  )
}

export function SwotCardForm({
  initial,
  memberOptions,
  onSave,
  onCancel,
  saving = false,
}: SwotCardFormProps) {
  const { t } = useI18n()
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [priority, setPriority] = useState<SwotPriority>(initial?.priority ?? 'medium')
  const [ownerId, setOwnerId] = useState<string>(initial?.owner_id ?? '')
  const [tagsText, setTagsText] = useState(initial?.tags?.join(', ') ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting || saving) return

    if (!title.trim()) {
      setError(t('Title is required'))
      return
    }
    if (!description.trim()) {
      setError(t('Description is required'))
      return
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10)
    if (tags.some((t) => t.length > 30)) {
      setError(t('Each tag must be 30 characters or fewer'))
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        owner_id: ownerId || null,
        tags,
        notes: notes.trim(),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to save card'))
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-[var(--radius-md)] border border-[var(--color-primary)]/40 bg-[var(--color-surface-secondary)] p-3"
    >
      <div>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('Card title')}
          maxLength={120}
          autoFocus
          className={fieldClasses(
            'h-9 font-medium',
          )}
        />
        <p className="mt-0.5 text-right text-[10px] text-[var(--color-text-muted)]">
          {title.length}/120
        </p>
      </div>

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t('What is this point about?')}
        rows={2}
        maxLength={2000}
        className={fieldClasses('resize-none py-2')}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-[var(--radius-md)] bg-[var(--color-surface)] p-0.5">
          {priorityOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPriority(opt.value)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors ${
                priority === opt.value
                  ? `${priorityStyles[opt.value]} bg-[var(--color-surface-secondary)] shadow-sm`
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {t(opt.label)}
            </button>
          ))}
        </div>

        {memberOptions.length > 0 && (
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="h-8 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            aria-label={t('Owner')}
          >
            <option value="">{t('No owner')}</option>
            {memberOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <input
        value={tagsText}
        onChange={(e) => setTagsText(e.target.value)}
        placeholder={t('Tags (comma separated, max 10)')}
        className={fieldClasses('h-8 text-xs')}
      />

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={t('Private notes (optional)')}
        rows={1}
        maxLength={2000}
        className={fieldClasses('resize-none text-xs leading-relaxed')}
      />

      {error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger)]/10 px-3 py-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" className="h-8 px-3 text-xs" onClick={onCancel}>
          <X className="h-3.5 w-3.5" />
          {t('Cancel')}
        </Button>
        <Button type="submit" className="h-8 px-3 text-xs" loading={submitting || saving}>
          <Plus className="h-3.5 w-3.5" />
          {t('Save card')}
        </Button>
      </div>
    </form>
  )
}