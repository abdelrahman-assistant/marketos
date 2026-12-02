'use client'

import { useEffect, useState } from 'react'
import { useI18n } from '@/components/I18nProvider'

/** Shown only when the platform owner has set up Google sign-in. Basic profile and email only. */
export function GoogleButton({ label, disabled = false }: { label?: string; disabled?: boolean }) {
  const { t } = useI18n()
  const [on, setOn] = useState(false)
  useEffect(() => {
    fetch('/api/auth/google/enabled', { cache: 'no-store' }).then((r) => r.json()).then((j) => setOn(!!j?.enabled)).catch(() => {})
  }, [])
  if (!on) return null
  return (
    <>
      <a
        href="/api/auth/google/start"
        aria-disabled={disabled}
        onClick={(e) => { if (disabled) e.preventDefault() }}
        className={`${disabled ? 'pointer-events-none opacity-50 ' : ''}mb-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-6 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]`}
      >
        <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
          <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {label || t('Continue with Google')}
      </a>
      <div className="mb-5 flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
        <span className="h-px flex-1 bg-[var(--color-border)]" />
        {t('or')}
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
    </>
  )
}
