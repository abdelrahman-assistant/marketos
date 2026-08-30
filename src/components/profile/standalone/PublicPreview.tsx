'use client'

import { useEffect, useState } from 'react'
import { EyeOff, Loader2 } from 'lucide-react'

interface PublicPreviewProps {
  username: string
  device: 'desktop' | 'mobile'
  reloadKey: number
}

export function PublicPreview({ username, device, reloadKey }: PublicPreviewProps) {
  const [status, setStatus] = useState<'checking' | 'ready' | 'fallback'>('checking')

  useEffect(() => {
    setStatus('checking')
    fetch(`/u/${username}`)
      .then((res) => setStatus(res.ok ? 'ready' : 'fallback'))
      .catch(() => setStatus('fallback'))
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
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-md)]">
      {/* Hint banner */}
      <div className="border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1.5 text-center text-xs text-[var(--color-text-muted)]">
        البيانات غير المحفوظة ستظهر بعد الحفظ
      </div>

      {/* iframe wrapper — controls mobile vs desktop width */}
      <div
        className={`flex min-h-0 flex-1 justify-center overflow-hidden bg-[var(--color-page)] ${
          device === 'mobile' ? 'items-start p-4' : 'items-stretch'
        }`}
      >
        <iframe
          key={reloadKey}
          src={`/u/${username}?t=${reloadKey}`}
          title="معاينة البروفايل"
          className={`h-full border-0 ${
            device === 'mobile' ? 'w-[390px] rounded-2xl border border-[var(--color-border)] shadow-2xl' : 'w-full'
          }`}
        />
      </div>
    </div>
  )
}