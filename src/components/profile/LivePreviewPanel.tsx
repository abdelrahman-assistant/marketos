'use client'

import { useEffect, useState } from 'react'
import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import { ProfilePreview } from '@/components/profile/ProfilePreview'

export function LivePreviewPanel({
  state,
  isPro,
  publicUrl,
}: {
  state: ProfileFormState
  isPro: boolean
  publicUrl: string
}) {
  const [debounced, setDebounced] = useState(state)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(state), 500)
    return () => clearTimeout(t)
  }, [state])

  return (
    <aside className="hidden w-[340px] shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)] lg:block rtl:border-l rtl:border-r-0">
      <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-2">
        <span className="text-xs font-medium text-[var(--color-text-secondary)]">معاينة</span>
        <a
          href={publicUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-2 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface)]"
        >
          فتح في تاب جديد
        </a>
      </div>
      <div className="h-[calc(100vh-9rem)]">
        <ProfilePreview state={debounced} />
      </div>
    </aside>
  )
}
