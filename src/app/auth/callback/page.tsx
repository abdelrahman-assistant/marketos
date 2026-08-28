'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { acceptInvite } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'

function AuthCallbackInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [busy, setBusy] = useState(true)
  const { t } = useI18n()

  useEffect(() => {
    let cancelled = false

    async function confirm() {
      try {
        // realtime disabled: no socket server in Prisma migration
        const token = searchParams.get('token')
        if (token) {
          try {
            await acceptInvite(token)
            if (!cancelled) router.replace('/workspace')
            return
          } catch {
            // fall through to default redirect
          }
        }
        if (!cancelled) router.replace('/workspace')
      } catch {
        if (!cancelled) router.replace('/login')
      } finally {
        if (!cancelled) setBusy(false)
      }
    }

    confirm()
    return () => {
      cancelled = true
    }
  }, [router, searchParams])

  if (!busy) return null

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <p className="text-sm text-[var(--color-text-muted)]">{t('Verifying your email…')}</p>
    </div>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <AuthCallbackInner />
    </Suspense>
  )
}
