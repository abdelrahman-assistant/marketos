'use client'

import Image from 'next/image'
import { Suspense, useState } from 'react'
import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { updatePassword } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'

function UpdatePasswordInner() {
  const [state, action, pending] = useActionState(updatePassword, undefined)
  const [recovering] = useState(false)
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-page)] font-sans selection:bg-[var(--color-primary)] selection:text-white">
      {/* Simple Minimal Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-50">
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <Image
            alt="MarketOS"
            width={40}
            height={40}
            className="h-10 w-10 object-contain rounded-xl shadow-md border border-[var(--color-border)] group-hover:scale-105 transition-transform"
            src="/app-icon.png"
          />
          <span className="text-[var(--color-text-primary)] font-bold text-xl tracking-tight">MarketOS</span>
        </Link>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-20">
        {/* Background glow matching the hero */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[380px] bg-[var(--color-primary)]/15 blur-[140px] rounded-full pointer-events-none"></div>
        
        <div className="relative w-full max-w-md z-10">
          <div className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-xl)] p-8 sm:p-10 shadow-[var(--shadow-lg)]">
            <div className="mb-8 flex flex-col items-center text-center">
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
                {t('updatePassword.title')}
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)] mt-3">
                {t('updatePassword.subtitle')}
              </p>
            </div>

            <form action={action} className="space-y-5">
              <input type="hidden" name="token" value={token} />
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[var(--color-text-secondary)] block">{t('updatePassword.newPassword')}</label>
                <input
                  name="password"
                  type="password"
                  placeholder={t('auth.newPasswordPlaceholder')}
                  autoComplete="new-password"
                  required
                  className="w-full h-12 bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] px-4 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/25 transition-all"
                />
              </div>

              {state?.error && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-[var(--color-danger)] text-sm text-center font-medium">
                  {state.error}
                </div>
              )}

              <button 
                type="submit" 
                disabled={pending || recovering}
                className="w-full h-12 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-primary)] font-bold rounded-[var(--radius-md)] shadow-[0_8px_24px_rgba(0,102,204,0.25)] disabled:opacity-70 disabled:cursor-not-allowed transition-all mt-2 flex items-center justify-center gap-2"
              >
                {pending ? (
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  t('updatePassword.update')
                )}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function UpdatePasswordPage() {
  return (
    <Suspense>
      <UpdatePasswordInner />
    </Suspense>
  )
}
