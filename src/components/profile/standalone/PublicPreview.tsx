'use client'

import { useEffect, useState } from 'react'
import { EyeOff, Loader2 } from 'lucide-react'

interface PublicPreviewProps {
  username: string
  device: 'desktop' | 'tablet' | 'mobile'
  reloadKey: number
  lang?: 'ar' | 'en'
  theme?: 'light' | 'dark'
}

export function PublicPreview({ username, device, reloadKey, lang = 'ar', theme = 'light' }: PublicPreviewProps) {
  const [status, setStatus] = useState<'checking' | 'ready' | 'fallback'>('checking')
  const [checkedKey, setCheckedKey] = useState<string>(`${username}:${reloadKey}`)

  const checkKey = `${username}:${reloadKey}`
  if (checkedKey !== checkKey) {
    setCheckedKey(checkKey)
    setStatus('checking')
  }

  useEffect(() => {
    let cancelled = false
    fetch(`/u/${username}`)
      .then((res) => {
        if (!cancelled) setStatus(res.ok ? 'ready' : 'fallback')
      })
      .catch(() => {
        if (!cancelled) setStatus('fallback')
      })
    return () => {
      cancelled = true
    }
  }, [username, reloadKey])

  if (status === 'checking') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--color-primary)]" />
      </div>
    )
  }

  if (status === 'fallback') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-[var(--color-text-muted)]">
        <EyeOff className="h-8 w-8" />
        <p className="max-w-[240px] text-center text-sm">احفظ البروفايل أولاً لتظهر المعاينة</p>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Hint banner */}
      <div className="flex shrink-0 items-center justify-center border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1.5 text-center text-xs text-[var(--color-text-muted)]">
        البيانات غير المحفوظة ستظهر بعد الحفظ
      </div>

      {/* iframe wrapper — fixed height so the frame scrolls internally */}
      <div
        className={`flex min-h-0 flex-1 justify-center overflow-hidden bg-[var(--color-page)] ${
          device === 'desktop' ? 'items-stretch' : 'items-start p-4'
        }`}
      >
        <iframe
          key={reloadKey}
          src={`/u/${username}?t=${reloadKey}&lang=${lang}&theme=${theme}`}
          title="معاينة البروفايل"
          className={`h-full border-0 ${
            device === 'mobile'
              ? 'w-full max-w-[390px] shrink-0 rounded-2xl border border-[var(--color-border)] shadow-2xl'
              : device === 'tablet'
                ? 'w-full max-w-[768px] shrink-0 rounded-2xl border border-[var(--color-border)] shadow-2xl'
                : 'w-full max-w-full'
          }`}
        />
      </div>
    </div>
  )
}