'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { SwotCard as SwotCardType, SwotCategory } from '@/types'
import { SwotCard } from './SwotCard'
import { SwotCardForm, type SwotFormValues } from './SwotCardForm'
import { categoryMeta } from './swot-meta'
import { useI18n } from '@/components/I18nProvider'


export interface SwotColumnProps {
  category: SwotCategory
  cards: SwotCardType[]
  memberOptions: { id: string; name: string }[]
  canEdit: boolean
  dragging: boolean
  onSave: (category: SwotCategory, values: SwotFormValues, cardId?: string) => Promise<void>
  onDelete: (card: SwotCardType) => void
  onDragStart: (cardId: string, category: SwotCategory) => void
  onDragEnd: () => void
  onDropBefore: (cardId: string, targetCardId: string, category: SwotCategory) => void
  onDropAtEnd: (cardId: string, category: SwotCategory) => void
}

export function SwotColumn({
  category,
  cards,
  memberOptions,
  canEdit,
  dragging,
  onSave,
  onDelete,
  onDragStart,
  onDragEnd,
  onDropBefore,
  onDropAtEnd,
}: SwotColumnProps) {
  const { t } = useI18n()
  const [adding, setAdding] = useState(false)
  const meta = categoryMeta[category]
  const [dropTarget, setDropTarget] = useState(false)

  const empty = cards.length === 0

  return (
    <section
      onDragOver={(e) => {
        if (!canEdit || !dragging) return
        e.preventDefault()
        setDropTarget(true)
      }}
      onDragLeave={() => setDropTarget(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDropTarget(false)
        const cardId = e.dataTransfer.getData('text/plain')
        if (cardId) onDropAtEnd(cardId, category)
      }}
      className={`flex flex-col rounded-[var(--radius-lg)] border bg-[var(--color-surface-secondary)]/60 transition-colors ${
        dropTarget ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20' : 'border-[var(--color-border)]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.chip}`}
          >
            {t(meta.label)}
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">{cards.length}</span>
          <span className="hidden text-[10px] uppercase tracking-wide text-[var(--color-text-muted)] xl:inline">
            {meta.hint}
          </span>
        </div>
        {canEdit && !adding && (
          <button
            onClick={() => setAdding(true)}
            className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('Add card')}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-2.5">
        {adding && (
          <SwotCardForm
            category={category}
            memberOptions={memberOptions}
            onSave={async (values) => {
              await onSave(category, values)
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        )}

        {empty && !adding && (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-8 text-center">
             <p className={`mb-1 text-lg font-semibold ${meta.accent}`}>{t(meta.label)}</p>
             <p className="mb-3 text-xs text-[var(--color-text-muted)]">
               {t('Add your first')} {t(meta.label)} {t('point')}
             </p>
            {canEdit && (
              <button
                onClick={() => setAdding(true)}
                className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('Add card')}
              </button>
            )}
          </div>
        )}

        {cards.map((card) => (
          <SwotCard
            key={card.id}
            card={card}
            category={category}
            memberOptions={memberOptions}
            canEdit={canEdit}
            onSave={async (values) => {
              await onSave(category, values, card.id)
            }}
            onDelete={onDelete}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDropBefore={onDropBefore}
          />
        ))}
      </div>
    </section>
  )
}