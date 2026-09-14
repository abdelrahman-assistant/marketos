'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { resetPassword } from '@/lib/actions/auth'
import { MailCheck } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState(resetPassword, undefined)
  const { t } = useI18n()

  if (state?.success) {
    return (
      <div className="w-full bg-[#111F35] border border-[#1E3A5F] rounded-3xl p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.4)] text-center">
        <div className="flex justify-center mb-6">
          <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-inner">
            <MailCheck className="h-8 w-8 text-emerald-400" />
          </div>
        </div>
        <h1 className="text-2xl font-extrabold text-white mb-3">
          {t('Check your email')}
        </h1>
        <p className="text-sm text-[#94A3B8] mb-8 leading-relaxed">
          {state.success}
        </p>
        <Link
          href="/login"
          className="inline-block w-full py-3.5 bg-[#0A1628] border border-[#1E3A5F] text-white font-bold rounded-xl hover:bg-[#1E3A5F]/50 transition-colors"
        >
          {t('Back to login')}
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full bg-[#111F35] border border-[#1E3A5F] rounded-3xl p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
      <div className="mb-8 flex flex-col items-center text-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          {t('Reset password')}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-3">
          {t('Enter your email and we\'ll send you a reset link')}
        </p>
      </div>

      <form action={action} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#94A3B8] block">{t('Email')}</label>
          <input
            name="email"
            type="email"
            placeholder={t('you@example.com')}
            autoComplete="email"
            required
            className="w-full h-12 bg-[#0A1628] border border-[#1E3A5F] rounded-xl px-4 text-white placeholder:text-[#1E3A5F] focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8] transition-all"
          />
        </div>

        {state?.error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center font-medium">
            {state.error}
          </div>
        )}

        <button 
          type="submit" 
          disabled={pending}
          className="w-full h-12 bg-gradient-to-r from-[#2563EB] to-[#38BDF8] text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all mt-2 flex items-center justify-center gap-2"
        >
          {pending ? (
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            t('Send reset link')
          )}
        </button>
      </form>

      <p className="text-center text-sm font-medium text-[#94A3B8] mt-8">
        {t('Remember your password?')}{' '}
        <Link
          href="/login"
          className="text-[#38BDF8] hover:text-white transition-colors"
        >
          {t('Sign in')}
        </Link>
      </p>
    </div>
  )
}
