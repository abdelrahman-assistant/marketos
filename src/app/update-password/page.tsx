'use client'

import { Suspense, useState } from 'react'
import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { updatePassword } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'

function UpdatePasswordInner() {
  const [state, action, pending] = useActionState(updatePassword, undefined)
  const [recovering, setRecovering] = useState(false)
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''

  return (
    <div className="flex min-h-screen flex-col bg-[#0A1628] font-sans selection:bg-[#2563EB] selection:text-white">
      {/* Simple Minimal Header */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-50">
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <img 
            alt="PortfolioHub" 
            className="h-10 w-10 object-contain rounded-xl shadow-md border border-[#1E3A5F] group-hover:scale-105 transition-transform" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCewzyrWIZV7eXyrdPBWSz0sqVLaa-BV_0Pgzs9IiBUC8HVZ005ZmR7Xr6VJv5ymYERSjE060vKyCduYjxr9PAiCbusfo59e6ta8Ade_BS9aMvYXHPinF3F58azPD3kV1FTkqZT8-dpoDFB1UxyyCyR0CA4oTKUZO0vF5XwSg_mtB589zIRPGqaLU7D15TJvUf3f7SLthsGh49qG0YkHaq_DAq6mpu-mj4mw-uOtYz7IeH3-ij0_UBmUOitF5M4LxTYX6Y"
          />
          <span className="text-white font-extrabold text-xl tracking-tight">PortfolioHub</span>
        </Link>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-20">
        {/* Background glow matching the hero */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[380px] bg-[#2563EB]/20 blur-[140px] rounded-full pointer-events-none"></div>
        
        <div className="relative w-full max-w-md z-10">
          <div className="w-full bg-[#111F35] border border-[#1E3A5F] rounded-3xl p-8 sm:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
            <div className="mb-8 flex flex-col items-center text-center">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {t('updatePassword.title')}
              </h1>
              <p className="text-sm text-[#94A3B8] mt-3">
                {t('updatePassword.subtitle')}
              </p>
            </div>

            <form action={action} className="space-y-5">
              <input type="hidden" name="token" value={token} />
              
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-[#94A3B8] block">{t('updatePassword.newPassword')}</label>
                <input
                  name="password"
                  type="password"
                  placeholder={t('auth.newPasswordPlaceholder')}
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
                disabled={pending || recovering}
                className="w-full h-12 bg-gradient-to-r from-[#2563EB] to-[#38BDF8] text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:cursor-not-allowed transition-all mt-2 flex items-center justify-center gap-2"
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
