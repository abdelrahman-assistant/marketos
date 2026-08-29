'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { ContentPickerModal } from '@/components/profile/ContentPickerModal'
import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import { FREE_PORTFOLIO_ITEM_LIMIT } from '@/lib/portfolio'

const cardClass =
  'overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]'

export function PortfolioItemsTab({
  state,
  update,
  isPro,
  contentItems,
  workspaceId,
}: {
  state: ProfileFormState
  update: (patch: Partial<ProfileFormState>) => void
  isPro: boolean
  contentItems: { id: string; title: string; caption: string; mediaUrls: string[]; platform: string }[]
  workspaceId: string
}) {
  const { toast } = useToast()
  const [pickerOpen, setPickerOpen] = useState(false)

  const selected = contentItems.filter((c) => state.portfolioItemIds.includes(c.id))
  const atFreeLimit = !isPro && selected.length >= FREE_PORTFOLIO_ITEM_LIMIT

  const toggle = (id: string) => {
    if (state.portfolioItemIds.includes(id)) {
      update({ portfolioItemIds: state.portfolioItemIds.filter((x) => x !== id) })
    } else {
      if (!isPro && state.portfolioItemIds.length >= FREE_PORTFOLIO_ITEM_LIMIT) {
        toast('error', 'وصلت للحد المجاني (6)')
        return
      }
      update({ portfolioItemIds: [...state.portfolioItemIds, id] })
    }
  }

  const move = (index: number, dir: -1 | 1) => {
    if (!isPro) return
    const next = [...state.portfolioItemIds]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    update({ portfolioItemIds: next })
  }

  if (contentItems.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--color-border)] p-8 text-center">
        <p className="text-sm text-[var(--color-text-secondary)]">لا يوجد محتوى بعد — أضف محتواك أولاً</p>
        <a href={`/workspace/${workspaceId}/content`} className="mt-3 inline-block text-sm font-medium text-[var(--color-primary)]">
          إضافة محتوى
        </a>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setPickerOpen(true)} className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">
          إضافة من المحتوى
        </button>
        {!isPro && (
          <span className="rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-xs text-[var(--color-text-muted)]">
            {selected.length}/{FREE_PORTFOLIO_ITEM_LIMIT} مضاف
          </span>
        )}
      </div>

      {selected.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">لم تتم إضافة أي عناصر بعد.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {selected.map((item, i) => (
            <div key={item.id} className={cardClass}>
              {item.mediaUrls[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.mediaUrls[0]} alt={item.title} className="h-32 w-full object-cover" />
              )}
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{item.title}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{item.platform}</p>
                </div>
                <div className="flex items-center gap-1">
                  {isPro && (
                    <>
                      <button onClick={() => move(i, -1)} className="px-1 text-[var(--color-text-muted)]" aria-label="تحريك لأعلى">↑</button>
                      <button onClick={() => move(i, 1)} className="px-1 text-[var(--color-text-muted)]" aria-label="تحريك لأسفل">↓</button>
                    </>
                  )}
                  <button onClick={() => toggle(item.id)} className="px-2 text-sm text-[var(--color-danger)]">
                    إزالة
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {atFreeLimit && (
        <p className="rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 px-3 py-2 text-xs text-[var(--color-warning)]">
          وصلت للحد المجاني (6 عناصر). ترقية للـ Pro لإضافة أكثر.
        </p>
      )}

      {pickerOpen && (
        <ContentPickerModal
          contentItems={contentItems}
          selectedIds={state.portfolioItemIds}
          isPro={isPro}
          onToggle={toggle}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}
