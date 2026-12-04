'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { resendVerificationEmail } from '@/lib/actions/resend-verification'
import { useI18n } from '@/components/I18nProvider'

const DISMISS_KEY = 'verify_banner_dismissed'

export function VerifyEmailBanner({ emailVerified }: { emailVerified: boolean }) {
  const { t, dir } = useI18n()
  const [dismissed, setDismissed] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const { toast } = useToast()

   
  useEffect(() => {
    try {
      // SSR-safe localStorage read must run in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (window.localStorage.getItem(DISMISS_KEY) === '1') setDismissed(true)
    } catch {
      // storage unavailable — show banner
    }
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  const handleDismiss = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // ignore
    }
    setDismissed(true)
  }, [])

  const handleResend = useCallback(async () => {
    if (sending || cooldown > 0) return
    setSending(true)
    try {
      const res = await resendVerificationEmail()
      if (res?.error) {
        toast('error', res.error)
      } else {
        setSent(true)
        setCooldown(60)
      }
    } catch {
      toast('error', t('حصل خطأ، حاول تاني'))
    } finally {
      setSending(false)
    }
  }, [sending, cooldown, toast])

  if (emailVerified || dismissed) return null

  return (
    <div dir={dir} className="sticky top-0 z-50 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-amber-600 dark:text-amber-400">
          <span aria-hidden="true">⚠️</span>
          {sent ? (
            <span>{t('✅ اتبعت الإيميل! تحقق من بريدك الوارد.')}</span>
          ) : (
            <>
              <span className="min-w-0">{t('بريدك الإلكتروني لسه متأكدش — بعض المميزات مش متاحة.')}</span>
              <button
                onClick={handleResend}
                disabled={sending || cooldown > 0}
                className="shrink-0 whitespace-nowrap font-medium underline hover:no-underline disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? t('جاري الإرسال...') : cooldown > 0 ? `إرسال رابط التأكيد (${cooldown})` : t('إرسال رابط التأكيد')}
              </button>
            </>
          )}
        </div>
        <button
          onClick={handleDismiss}
          aria-label={t('إغلاق')}
          className="shrink-0 text-amber-500 hover:text-amber-700"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

function VerifiedToastInner() {
  const { t, dir } = useI18n()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  useEffect(() => {
    if (searchParams.get('verified') === 'true') {
      toast('success', t('✅ تم تأكيد بريدك الإلكتروني بنجاح!'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}

export function VerifiedToast() {
  return (
    <Suspense>
      <VerifiedToastInner />
    </Suspense>
  )
}
