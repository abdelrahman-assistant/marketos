'use client'

import { FREE_PORTFOLIO_ITEM_LIMIT } from '@/lib/portfolio'

export function ContentPickerModal({
  contentItems,
  selectedIds,
  isPro,
  onToggle,
  onClose,
}: {
  contentItems: { id: string; title: string; caption: string; mediaUrls: string[]; platform: string }[]
  selectedIds: string[]
  isPro: boolean
  onToggle: (id: string) => void
  onClose: () => void
}) {
  const atFreeLimit = !isPro && selectedIds.length >= FREE_PORTFOLIO_ITEM_LIMIT

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">اختر من المحتوى</h3>
          <button onClick={onClose} className="text-[var(--color-text-muted)]">✕</button>
        </div>

        {!isPro && (
          <p className="mb-3 text-xs text-[var(--color-text-muted)]">
            {selectedIds.length}/{FREE_PORTFOLIO_ITEM_LIMIT} مضاف
          </p>
        )}

        <div className="space-y-2">
          {contentItems.map((c) => {
            const checked = selectedIds.includes(c.id)
            const disabled = !checked && atFreeLimit
            return (
              <label
                key={c.id}
                className={`flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2 ${
                  disabled ? 'opacity-50' : ''
                }`}
              >
                <input type="checkbox" checked={checked} disabled={disabled} onChange={() => onToggle(c.id)} />
                {c.mediaUrls[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.mediaUrls[0]} alt={c.title} className="h-10 w-10 rounded object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-[var(--color-text-primary)]">{c.title}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{c.platform}</p>
                </div>
              </label>
            )
          })}
        </div>

        {atFreeLimit && (
          <p className="mt-3 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 px-3 py-2 text-xs text-[var(--color-warning)]">
            وصلت للحد المجاني. ترقية للـ Pro لإضافة أكثر.
          </p>
        )}
      </div>
    </div>
  )
}
