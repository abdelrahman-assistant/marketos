'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useI18n } from '@/components/I18nProvider'
import { usePlatformName } from '@/components/PlatformProvider'

const NAV_LINKS = [
  { href: '/#features', key: 'nav.features' },
  { href: '/#workflow', key: 'nav.workflow' },
  { href: '/#showcase', key: 'nav.product' },
  { href: '/#pricing', key: 'nav.pricing' },
  { href: '/#faq', key: 'nav.faq' },
] as const

const LEGAL_LINKS = [
  { href: '/privacy', key: 'footer.privacy' },
  { href: '/terms', key: 'footer.terms' },
  { href: '/contact', key: 'footer.contact' },
  { href: '/data-deletion', key: 'footer.dataDeletion' },
  { href: '/refund', key: 'footer.refund' },
] as const

export function Footer() {
  const { t } = useI18n()
  const platformName = usePlatformName()

  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:items-start">
          <div className="flex flex-col items-center gap-3 text-center md:items-start md:text-start">
            <Link href="/" className="flex items-center gap-2.5">
              <Image src="/logo-mark.png" alt={platformName} width={32} height={32} className="h-8 w-8 rounded-[var(--radius-sm)]" />
              <span className="text-base font-bold tracking-tight text-[var(--color-text-primary)]">{platformName}</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('footer.tagline')}
            </p>
          </div>

          <div className="flex gap-12">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">{t('footer.product')}</h4>
              <ul className="mt-4 space-y-2.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                    >
                      {t(link.key)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">{t('footer.account')}</h4>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <Link href="/register" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                    {t('footer.getStarteda')}
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                    {t('nav.login')}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">{t('footer.legal')}</h4>
              <ul className="mt-4 space-y-2.5">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                      {t(link.key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--color-border)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('footer.rights', { year: new Date().getFullYear() })}
          </p>
          <div className="flex items-center gap-4">
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              X
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              {t('Instagram')}
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              {t('LinkedIn')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
