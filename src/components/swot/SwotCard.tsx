'use client'

import { useState } from 'react'
import { GripVertical, Pencil, Trash2, Clock } from 'lucide-react'
import type { SwotCard as SwotCardType, SwotCategory } from '@/types'
import { SwotCardForm, type SwotFormValues } from './SwotCardForm'
import { priorityColors, priorityLabels } from './swot-meta'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


function timeAgo(iso: string, t: (s: string, vars?: Record<string, string | number>) => string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t('just now')
  if (mins < 60) return t('{mins}m ago', { mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('{hours}h ago', { hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('{days}d ago', { days })
  return fmtDate(new Date(iso), { month: 'short', day: 'numeric' })
}

export interface SwotCardProps {
  card: SwotCardType
  category: SwotCategory
  memberOptions: { id: string; name: string }[]
  canEdit: boolean
  onSave: (values: SwotFormValues) => Promise<void>
  onDelete: (card: SwotCardType) => void
  onDragStart: (cardId: string, category: SwotCategory) => void
  onDragEnd: () => void
  onDropBefore: (cardId: string, targetCardId: string, category: SwotCategory) => void
}

export function SwotCard({
  card,
  category,
  memberOptions,
  canEdit,
  onSave,
  onDelete,
  onDragStart,
  onDragEnd,
  onDropBefore,
}: SwotCardProps) {
  const { t } = useI18n()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  if (editing) {
    return (
      <SwotCardForm
        category={category}
        memberOptions={memberOptions}
        initial={{
          title: card.title,
          description: card.description,
          priority: card.priority,
          owner_id: card.owner_id,
          tags: card.tags,
          notes: card.notes,
        }}
        saving={saving}
        onSave={async (values) => {
          setSaving(true)
          try {
            await onSave(values)
            setEditing(false)
          } finally {
            setSaving(false)
          }
        }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  const owner = memberOptions.find((m) => m.id === card.owner_id)

  return (
    <div
      draggable={canEdit}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', card.id)
        onDragStart(card.id, category)
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        if (!canEdit) return
        e.preventDefault()
        e.stopPropagation()
        e.dataTransfer.dropEffect = 'move'
        if (!dragOver) setDragOver(true)
      }}
      onDragLeave={(e) => {
        e.stopPropagation()
        setDragOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragOver(false)
        const draggedId = e.dataTransfer.getData('text/plain')
        if (draggedId) onDropBefore(draggedId, card.id, category)
      }}
      className={`group rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-sm)] transition-all duration-150 ${
        dragOver ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/30' : ''
      } ${canEdit ? 'cursor-grab active:cursor-grabbing hover:border-[var(--color-primary)]/40' : ''}`}
    >
      <div className="mb-1.5 flex items-start gap-2">
        <span
          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${priorityColors[card.priority]}`}
          title={`Priority: ${t(priorityLabels[card.priority])}`}
          aria-label={`Priority: ${t(priorityLabels[card.priority])}`}
        />
        <h4 className="min-w-0 flex-1 text-sm font-semibold text-[var(--color-text-primary)]">
          {card.title}
        </h4>
        {canEdit && (
          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={() => setEditing(true)}
              className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
              aria-label={t('Edit card')}
              title={t('Edit')}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onDelete(card)}
              className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
              aria-label={t('Delete card')}
              title={t('Delete')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <GripVertical className="h-3.5 w-3.5 text-[var(--color-text-muted)]/60" aria-hidden />
          </div>
        )}
      </div>

      <p className="mb-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
        {card.description}
      </p>

      {(card.tags.length > 0 || owner) && (
        <div className="mb-2 flex flex-wrap items-center gap-1">
          {card.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]"
            >
              #{tag}
            </span>
          ))}
          {card.tags.length > 4 && (
            <span className="text-[10px] text-[var(--color-text-muted)]">+{card.tags.length - 4}</span>
          )}
          {owner && (
            <span
              className="ml-auto inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[10px] font-semibold text-[var(--color-primary)]"
              title={owner.name}
            >
              {owner.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      )}

      <p className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
        <Clock className="h-3 w-3" />
        {timeAgo(card.updated_at, t)}
      </p>
    </div>
  )
}