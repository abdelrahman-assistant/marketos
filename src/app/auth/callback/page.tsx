'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useI18n } from '@/components/I18nProvider'

function AuthCallbackInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [busy, setBusy] = useState(true)
  const { t } = useI18n()

  useEffect(() => {
    let cancelled = false
    const supabase = createClient()

    async function confirm() {
      try {
        let hasSession = false
        const code = searchParams.get('code')

        if (code) {
          const { data } = await supabase.auth.exchangeCodeForSession(code)
          hasSession = data.session != null
        } else {
          const { data } = await supabase.auth.getSession()
          hasSession = data.session != null
        }

        if (!cancelled) {
          router.replace(hasSession ? '/login?verified=true' : '/login')
        }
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