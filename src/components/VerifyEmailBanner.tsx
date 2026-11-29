'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { resendVerificationEmail } from '@/lib/actions/resend-verification'

const DISMISS_KEY = 'verify_banner_dismissed'

export function VerifyEmailBanner({ emailVerified }: { emailVerified: boolean }) {
  const [dismissed, setDismissed] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const { toast } = useToast()

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Dismissal flag lives in localStorage, unreadable during SSR; check after mount.
  useEffect(() => {
    try {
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
      toast('error', 'حصل خطأ، حاول تاني')
    } finally {
      setSending(false)
    }
  }, [sending, cooldown, toast])

  if (emailVerified || dismissed) return null

  return (
    <div dir="rtl" className="sticky top-0 z-50 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
          <span aria-hidden="true">⚠️</span>
          {sent ? (
            <span>✅ اتبعت الإيميل! تحقق من بريدك الوارد.</span>
          ) : (
            <>
              <span>بريدك الإلكتروني لسه متأكدش — بعض المميزات مش متاحة.</span>
              <button
                onClick={handleResend}
                disabled={sending || cooldown > 0}
                className="font-medium underline hover:no-underline disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? 'جاري الإرسال...' : cooldown > 0 ? `إرسال رابط التأكيد (${cooldown})` : 'إرسال رابط التأكيد'}
              </button>
            </>
          )}
        </div>
        <button
          onClick={handleDismiss}
          aria-label="إغلاق"
          className="shrink-0 text-amber-500 hover:text-amber-700"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

function VerifiedToastInner() {
  const searchParams = useSearchParams()
  const { toast } = useToast()

  useEffect(() => {
    if (searchParams.get('verified') === 'true') {
      toast('success', '✅ تم تأكيد بريدك الإلكتروني بنجاح!')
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
