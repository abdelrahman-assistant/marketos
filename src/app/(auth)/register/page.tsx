'use client'

import { useActionState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'

function RegisterForm() {
  const searchParams = useSearchParams()
  const ref = searchParams.get('ref') || ''
  const redirectTarget = searchParams.get('redirect') || ''
  const [state, action, pending] = useActionState(signup, undefined)
  const { t } = useI18n()

  return (
    <div className="w-full bg-[#111F35] border border-[#1E3A5F] rounded-3xl p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
      <div className="mb-8 flex flex-col items-center text-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          {t('auth.createAccount')}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-3">
          أنشئ حسابك الآن وابدأ في تنظيم بورتفوليوك وإدارة عملائك بسهولة.
        </p>
      </div>

      <form action={action} className="space-y-5">
        {ref && <input type="hidden" name="ref" value={ref} />}
        {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
        
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#94A3B8] block">{t('auth.displayName')}</label>
          <input
            name="displayName"
            placeholder="الاسم الكامل"
            autoComplete="name"
            className="w-full h-12 bg-[#0A1628] border border-[#1E3A5F] rounded-xl px-4 text-white placeholder:text-[#1E3A5F] focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8] transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#94A3B8] block">{t('auth.email')}</label>
          <input
            name="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            required
            className="w-full h-12 bg-[#0A1628] border border-[#1E3A5F] rounded-xl px-4 text-white placeholder:text-[#1E3A5F] focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8] transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[#94A3B8] block">{t('auth.password')}</label>
          <input
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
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
            t('auth.createAccountBtn')
          )}
        </button>
      </form>

      <p className="text-center text-sm font-medium text-[#94A3B8] mt-8">
        {t('auth.haveAccount')}{' '}
        <Link
          href="/login"
          className="text-[#38BDF8] hover:text-white transition-colors"
        >
          {t('auth.signIn')}
        </Link>
      </p>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  )
}
