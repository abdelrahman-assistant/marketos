'use client'

import { useState, useCallback, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Sun, Moon, Link2, Check, Sparkles } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMounted } from '@/lib/hooks/useMounted'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'

export interface SharePageLayoutProps {
  badgeText?: string
  title: string
  subtitle?: string
  workspaceName?: string
  workspaceLogoUrl?: string | null
  icon?: ReactNode
  platformName?: string
  registerUrl?: string
  children: ReactNode
}

export function SharePageLayout({
  badgeText,
  title,
  subtitle,
  workspaceName,
  workspaceLogoUrl,
  icon,
  platformName = 'PortfolioHub',
  registerUrl = '/register',
  children,
}: SharePageLayoutProps) {
  const { t, lang, setLang } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  const isDark = mounted && resolvedTheme === 'dark'

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [t, toast])

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] flex flex-col justify-between"
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-md transition-colors">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Right / Start: Logo + Wordmark */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 shrink-0"
            aria-label={platformName}
          >
            <Image
              src="/logo-mark.png"
              alt={platformName}
              width={30}
              height={30}
              priority
              className="h-7 w-7 rounded-[var(--radius-sm)] shadow-xs transition-transform duration-150 group-hover:scale-105"
            />
            <span className="font-display text-base font-bold tracking-tight text-[var(--color-text-primary)]">
              {platformName}
            </span>
          </Link>

          {/* Center: Prominent CTA on desktop */}
          <div className="hidden sm:flex flex-1 items-center justify-center px-2">
            <Link
              href={registerUrl}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2 text-xs md:text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[var(--color-primary-hover)] hover:shadow-md active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {t('Start free with')} {platformName}
              </span>
            </Link>
          </div>

          {/* Left / End: Actions & Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleCopyLink}
              aria-label={t('Copy share link')}
              title={t('Copy link')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] shadow-2xs transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {t('Link copied!')}
                  </span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('Copy link')}</span>
                </>
              )}
            </button>

            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="flex h-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
              aria-label={t('Switch language')}
            >
              {lang === 'ar' ? 'English' : 'عربي'}
            </button>

            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={t('Toggle theme')}
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile-only CTA banner */}
        <div className="border-t border-[var(--color-border)] px-4 py-2 sm:hidden flex justify-center bg-[var(--color-surface-secondary)]/50">
          <Link
            href={registerUrl}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-primary)] px-4 py-1.5 text-xs font-semibold text-white shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {t('Start free with')} {platformName}
            </span>
          </Link>
        </div>
      </header>

      {/* Page Header (Fixed Structure, Dynamic Content) */}
      <section className="mx-auto w-full max-w-5xl px-4 pt-10 pb-8 sm:pt-14 sm:pb-12 text-center flex flex-col items-center">
        {badgeText && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary-light)] px-3.5 py-1 text-xs font-semibold text-[var(--color-primary)] shadow-2xs">
            {icon ? (
              <span className="shrink-0">{icon}</span>
            ) : (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
              </span>
            )}
            <span>{t(badgeText)}</span>
          </div>
        )}

        <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] [text-wrap:balance] sm:text-4xl md:text-5xl leading-[1.15]">
          {t(title)}
        </h1>

        {subtitle && (
          <p className="mt-3 max-w-xl text-xs sm:text-sm leading-relaxed text-[var(--color-text-muted)] [text-wrap:balance]">
            {t(subtitle)}
          </p>
        )}

        {workspaceName && (
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] py-1 ps-1.5 pe-3 text-xs font-semibold text-[var(--color-text-primary)] shadow-2xs">
            {workspaceLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={workspaceLogoUrl}
                alt=""
                className="h-5 w-5 rounded-full object-cover shrink-0"
              />
            ) : (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[10px] font-bold text-white">
                {workspaceName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="max-w-[240px] truncate">{workspaceName}</span>
          </div>
        )}
      </section>

      {/* Content Area Slot (Full width, page controls its own layout) */}
      <main className="w-full flex-1">
        {children}
      </main>

      {/* Footer (Fixed across all share pages) */}
      <footer className="mt-16 sm:mt-24 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo-mark.png"
              alt={platformName}
              width={24}
              height={24}
              className="h-6 w-6 rounded-[var(--radius-sm)] shadow-xs"
            />
            <span className="text-xs font-semibold text-[var(--color-text-primary)]">
              {t('Created with')} {platformName}
            </span>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] shadow-2xs transition-colors hover:bg-[var(--color-surface-hover)]"
          >
            <span>{t('Join free')}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </Link>

          <p className="text-xs text-[var(--color-text-muted)]">
            © {new Date().getFullYear()} {platformName}. {t('All rights reserved.')}
          </p>
        </div>
      </footer>
    </div>
  )
}
