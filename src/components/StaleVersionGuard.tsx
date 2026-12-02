'use client'

import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

const STALE_RE = /Failed to find Server Action|was not found on the server|UnrecognizedActionError/

function messageOf(x: unknown): string {
  if (!x) return ''
  if (typeof x === 'string') return x
  if (x instanceof Error) return x.message
  try {
    return String(x)
  } catch {
    return ''
  }
}

/**
 * A deploy replaces every server-action ID. A tab left open across a deploy
 * keeps the old client bundle, and from then on every button that calls a
 * server action fails silently (UnrecognizedActionError) until the page is
 * reloaded. Detect that exact failure and offer a one-tap refresh instead of
 * leaving the app looking dead.
 */
export function StaleVersionGuard() {
  const { t } = useI18n()
  const [stale, setStale] = useState(false)

  useEffect(() => {
    if (stale) return
    const onRejection = (e: PromiseRejectionEvent) => {
      if (STALE_RE.test(messageOf(e.reason))) setStale(true)
    }
    const onError = (e: ErrorEvent) => {
      if (STALE_RE.test(e.message)) setStale(true)
    }
    window.addEventListener('unhandledrejection', onRejection)
    window.addEventListener('error', onError)
    return () => {
      window.removeEventListener('unhandledrejection', onRejection)
      window.removeEventListener('error', onError)
    }
  }, [stale])

  if (!stale) return null

  return (
    <div
      role="alert"
      className="fixed inset-x-0 bottom-0 z-[100] flex items-center justify-center gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] shadow-lg"
    >
      <span>{t('MarketOS was updated. Refresh to keep working.')}</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 font-medium text-white hover:opacity-90"
      >
        <RefreshCw className="h-4 w-4" />
        {t('Refresh')}
      </button>
    </div>
  )
}
