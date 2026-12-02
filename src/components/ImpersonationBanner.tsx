'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useI18n } from '@/components/I18nProvider'

export function ImpersonationBanner() {
  const [busy, setBusy] = useState(false)
  const router = useRouter()
  const { t } = useI18n()

  const stop = async () => {
    setBusy(true)
    try {
      await fetch('/api/impersonation/stop', { method: 'POST' })
      router.push('/admin')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center justify-center gap-3 bg-amber-500/90 px-4 py-2 text-sm font-semibold text-black">
      <span>{t('وضع انتحال الهوية: أنت تتصفح كمستخدم آخر')}</span>
      <button
        type="button"
        onClick={stop}
        disabled={busy}
        className="rounded-lg bg-black/80 px-3 py-1 text-xs text-white hover:bg-black disabled:opacity-50"
      >
        {busy ? t('جاري الإنهاء...') : t('إنهاء وضع الانتحال')}
      </button>
    </div>
  )
}
