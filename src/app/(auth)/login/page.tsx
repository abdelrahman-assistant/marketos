'use client'

import { useActionState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { login } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'
import { ArrowLeft, Loader2 } from 'lucide-react'

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get('redirect') || ''
  const resetSuccess = searchParams.get('reset') === 'success'
  const verified = searchParams.get('verified') === 'true'
  const [state, action, pending] = useActionState(login, undefined)
  const { t } = useI18n()

  return (
    <div className="p-1.5 rounded-[2.5rem] bg-white/[0.02] border border-white/5 shadow-2xl backdrop-blur-xl">
      <div className="rounded-[calc(2.5rem-0.375rem)] bg-[#0A0A0A] border border-white/[0.05] p-8 sm:p-10 relative overflow-hidden">
        
        {/* Subtle Inner Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-white/[0.02] blur-3xl pointer-events-none" />

        <div className="mb-10 flex flex-col items-center text-center relative z-10">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            {t('auth.welcomeBack')}
          </h1>
          <p className="text-sm text-white/50">
            سجل دخولك لمتابعة إدارة بورتفوليوك وعملائك.
          </p>
        </div>

        {resetSuccess && (
          <div className="mb-6 p-4 rounded-2xl bg-white/5 border border-emerald-500/30 text-emerald-400 text-sm text-center font-medium relative z-10">
            {t('Your password has been updated. Sign in with your new password.')}
          </div>
        )}

        {verified && (
          <div className="mb-6 p-4 rounded-2xl bg-white/5 border border-emerald-500/30 text-emerald-400 text-sm text-center font-medium relative z-10">
            {t('Your email has been verified. Sign in to continue.')}
          </div>
        )}

        <form action={action} className="space-y-5 relative z-10">
          {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
          
          <div className="space-y-2">
            <label className="text-xs font-semibold text-white/60 block px-1 uppercase tracking-wider">{t('auth.email')}</label>
            <input
              name="email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              required
              className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-5 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 focus:bg-white/10 transition-all text-left"
              dir="ltr"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <label className="text-xs font-semibold text-white/60 block uppercase tracking-wider">{t('auth.password')}</label>
              <Link
                href="/reset-password"
                className="text-xs font-medium text-white/40 hover:text-white transition-colors"
              >
                {t('auth.forgotPassword')}
              </Link>
            </div>
            <input
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl px-5 text-white placeholder:text-white/20 focus:outline-none focus:border-white/30 focus:bg-white/10 transition-all text-left font-sans tracking-widest"
              dir="ltr"
            />
          </div>

          {state?.error && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center font-medium">
              {state.error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={pending}
            className="w-full h-14 mt-8 group relative inline-flex items-center justify-center gap-3 rounded-full bg-white text-black font-bold hover:scale-[0.98] active:scale-[0.96] disabled:opacity-50 disabled:hover:scale-100 transition-transform"
          >
            {pending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>{t('auth.signIn')}</span>
                <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center group-hover:-translate-x-1 transition-transform">
                  <ArrowLeft className="w-4 h-4" strokeWidth={2} />
                </div>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center relative z-10">
          <p className="text-sm text-white/40">
            {t('auth.noAccount')}{' '}
            <Link
              href="/register"
              className="text-white hover:text-white/80 font-medium transition-colors"
            >
              {t('auth.createOne')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
