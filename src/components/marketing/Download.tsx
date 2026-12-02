'use client'

import { Smartphone, Monitor, Download as DownloadIcon } from 'lucide-react'
import { FadeUp, FadeIn } from './Animate'
import { useI18n } from '@/components/I18nProvider'

const APK_URL = 'https://github.com/abdelrahman-assistant/marketos/releases/download/app-latest/app-release-signed.apk'
const WIN_URL = 'https://github.com/abdelrahman-assistant/marketos/releases/download/app-latest/MarketOS_1.0.0_x64-setup.exe'

export function Download() {
  const { t } = useI18n()
  return (
    <section id="download" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
      <FadeUp>
        <h2 className="mx-auto max-w-2xl text-center text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('download.title')}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-base leading-relaxed text-[var(--color-text-muted)]">
          {t('download.subtitle')}
        </p>
      </FadeUp>
      <FadeIn delay={150}>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <a
            href={APK_URL}
            className="group flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)] transition-all duration-200 hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-md)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Smartphone className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-[var(--color-text-primary)]">{t('download.android')}</span>
              <span className="mt-0.5 block text-sm text-[var(--color-text-muted)]">{t('download.androidHint')}</span>
            </span>
            <DownloadIcon className="h-5 w-5 shrink-0 text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-primary)]" />
          </a>
          <a
            href={WIN_URL}
            className="group flex items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)] transition-all duration-200 hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-md)]"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Monitor className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold text-[var(--color-text-primary)]">{t('download.windows')}</span>
              <span className="mt-0.5 block text-sm text-[var(--color-text-muted)]">{t('download.windowsHint')}</span>
            </span>
            <DownloadIcon className="h-5 w-5 shrink-0 text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-primary)]" />
          </a>
        </div>
      </FadeIn>
    </section>
  )
}
