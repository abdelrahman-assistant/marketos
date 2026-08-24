'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { LanguageToggle } from './LanguageToggle'

const LINKS = [
  { href: '/#features', key: 'nav.features' },
  { href: '/#workflow', key: 'nav.workflow' },
  { href: '/#showcase', key: 'nav.product' },
  { href: '/#pricing', key: 'nav.pricing' },
  { href: '/#faq', key: 'nav.faq' },
] as const

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { t } = useI18n()

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="sticky top-0 z-50 border-b border-white/10 bg-[var(--ph-navy-deep)]"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label={t('nav.home')}>
          <Image
            src="/logo-mark.png"
            alt="PortfolioHub"
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)]"
          />
          <span className="text-lg font-display font-semibold tracking-tight text-white">
            Portfolio<span className="text-[var(--ph-gold)]">Hub</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white"
            >
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LanguageToggle dark />
          <Link
            href="/login"
            className="hidden text-sm font-medium text-white/70 transition-colors hover:text-white sm:block"
          >
            {t('nav.login')}
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center rounded-[var(--radius-full)] bg-[var(--ph-gold)] px-5 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition-all duration-200 hover:bg-[var(--ph-gold-light)] hover:shadow-[var(--shadow-md)] active:translate-y-px"
          >
            {t('nav.startFree')}
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-label={t('nav.toggleMenu')}
            aria-expanded={open}
            className="cursor-pointer rounded-[var(--radius-md)] p-2 text-white/70 transition-colors hover:bg-white/8 hover:text-white lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="overflow-hidden border-t border-white/10 bg-[var(--ph-navy-deep)] lg:hidden"
          >
            <nav className="flex flex-col gap-1 px-4 py-3">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white"
                >
                  {t(link.key)}
                </Link>
              ))}
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/8 hover:text-white"
              >
                {t('nav.login')}
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
