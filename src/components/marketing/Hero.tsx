'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Play } from 'lucide-react'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'

// Floating platform tiles around the central mark. Positions are percentages
// of the orbit box so the arrangement scales with the viewport.
const ORBIT_TILES: { platform: string; style: React.CSSProperties; delay: string; size: string }[] = [
  { platform: 'facebook', style: { left: '4%', top: '38%' }, delay: '0s', size: 'h-11 w-11 sm:h-14 sm:w-14' },
  { platform: 'slack', style: { left: '22%', top: '72%' }, delay: '1.2s', size: 'h-10 w-10 sm:h-12 sm:w-12' },
  { platform: 'instagram', style: { right: '24%', top: '34%' }, delay: '0.6s', size: 'h-11 w-11 sm:h-14 sm:w-14' },
  { platform: 'bluesky', style: { right: '5%', top: '58%' }, delay: '1.8s', size: 'h-10 w-10 sm:h-12 sm:w-12' },
  { platform: 'linkedin', style: { left: '36%', top: '4%' }, delay: '2.4s', size: 'h-9 w-9 sm:h-11 sm:w-11' },
  { platform: 'mastodon', style: { right: '36%', top: '84%' }, delay: '3s', size: 'h-9 w-9 sm:h-11 sm:w-11' },
]

export function Hero() {
  const { t } = useI18n()

  const stats = [
    { title: t('hero.stat1'), sub: t('hero.stat1Sub') },
    { title: t('hero.stat2'), sub: t('hero.stat2Sub') },
    { title: t('hero.stat3'), sub: t('hero.stat3Sub') },
  ]

  return (
    <section className="relative w-full overflow-hidden bg-[var(--color-page)] pt-28 sm:pt-32">
      {/* soft brand glow + faint column lines, like the reference */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[18rem] h-[30rem] w-[60rem] max-w-[140%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_65%)] opacity-[0.16] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[8%] top-[22rem] h-72 w-72 rounded-full bg-[radial-gradient(circle,#a78bfa_0%,transparent_65%)] opacity-[0.14] blur-3xl"
      />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[min(72rem,92%)] -translate-x-1/2 border-x border-[var(--color-border)]/60 lg:block" />

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center sm:px-6">
        <FadeUp y={-10} delay={0}>
          <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/25 bg-[var(--color-primary-light)] px-3.5 py-1.5 text-xs font-medium tracking-wide text-[var(--color-primary)]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
            </span>
            {t('hero.badge')}
          </div>
        </FadeUp>

        <FadeUp y={20} delay={100}>
          <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-6xl">
            {t('hero.title1')}
            <br />
            <span className="bg-gradient-to-r from-[var(--color-primary)] to-[#7c5cff] bg-clip-text text-transparent">
              {t('hero.title2')}
            </span>
          </h1>
        </FadeUp>

        <FadeUp delay={200}>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg">
            {t('hero.subheadline')}
          </p>
        </FadeUp>
      </div>

      {/* Orbit visual */}
      <FadeUp delay={300}>
        <div className="relative z-10 mx-auto mt-10 h-[22rem] w-full max-w-4xl px-4 sm:h-[26rem]">
          <svg
            aria-hidden
            viewBox="0 0 800 420"
            className="absolute inset-0 h-full w-full text-[var(--color-primary)]"
            preserveAspectRatio="xMidYMid meet"
          >
            <path d="M 70 400 A 330 330 0 0 1 730 400" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
            <path d="M 140 400 A 260 260 0 0 1 660 400" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="4 6" />
          </svg>

          {/* central mark */}
          <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-0 -m-6 rounded-[2.5rem] bg-[var(--color-primary)] opacity-25 blur-2xl" aria-hidden />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] sm:h-36 sm:w-36">
              <Image src="/logo-mark.png" alt="" width={96} height={96} priority className="h-20 w-20 rounded-[1.4rem] sm:h-24 sm:w-24" />
            </div>
          </div>

          {ORBIT_TILES.map((tile) => (
            <div
              key={tile.platform}
              className="mos-float absolute"
              style={{ ...tile.style, animationDelay: tile.delay }}
              title={PLATFORM_BRANDS[tile.platform as keyof typeof PLATFORM_BRANDS]?.label}
            >
              <PlatformTile
                platform={tile.platform}
                className={`${tile.size} rounded-2xl shadow-[var(--shadow-lg)] ring-1 ring-black/5`}
              />
            </div>
          ))}

        </div>

        {/* CTAs: in flow on mobile (below the orbit), pulled up over the orbit bottom on sm+ */}
        <div className="relative z-20 mx-auto mt-5 flex w-full max-w-4xl flex-col items-center justify-center gap-3 px-4 sm:-mt-12 sm:flex-row">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-primary)] px-7 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.3)] transition-all duration-200 hover:bg-[var(--color-primary-hover)] active:translate-y-px"
          >
            {t('nav.startFree')}
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
          </Link>
          <a
            href="#product"
            className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface)] px-7 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-all duration-200 hover:border-[var(--color-text-muted)] active:translate-y-px"
          >
            <Play className="h-4 w-4 rtl:-scale-x-100" />
            {t('hero.cta2')}
          </a>
        </div>
      </FadeUp>

      {/* Stat pills */}
      <FadeUp delay={400}>
        <div className="relative z-10 mx-auto mt-10 grid w-full max-w-4xl grid-cols-1 gap-3 px-4 sm:grid-cols-3 sm:px-6">
          {stats.map((s) => (
            <div
              key={s.title}
              className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-5 py-4 text-center shadow-[var(--shadow-sm)] backdrop-blur"
            >
              <p className="font-display text-xl font-semibold text-[var(--color-text-primary)]">{s.title}</p>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{s.sub}</p>
            </div>
          ))}
        </div>
      </FadeUp>

      <div className="h-14" />
    </section>
  )
}

/** "Publish everywhere" strip, replaces the old audience bar. */
export function TrustBar() {
  const { t } = useI18n()
  const platforms = ['instagram', 'facebook', 'linkedin', 'x', 'tiktok', 'threads', 'bluesky', 'mastodon', 'slack']

  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-6 sm:flex-row sm:justify-between sm:px-6">
        <span className="max-w-[12rem] text-center text-sm font-semibold leading-snug text-[var(--color-text-primary)] sm:text-start">
          {t('hero.publishTo')}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {platforms.map((p) => (
            <span key={p} className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)]">
              <PlatformTile platform={p} className="h-6 w-6 rounded-md" />
              {PLATFORM_BRANDS[p as keyof typeof PLATFORM_BRANDS].label}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Real product screens in a browser frame. */
export function ProductPreview() {
  const { t } = useI18n()
  return (
    <section id="product" className="relative overflow-hidden bg-[var(--color-page)] py-20 sm:py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-24 h-[28rem] w-[52rem] max-w-full -translate-x-1/2 rounded-full bg-[var(--color-primary)] opacity-[0.10] blur-3xl"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            {t('hero.previewTitle1')}{' '}
            <span className="text-[var(--color-primary)]">{t('hero.previewTitle2')}</span>
          </h2>
          <p className="mt-4 text-base text-[var(--color-text-secondary)]">{t('hero.previewSub')}</p>
        </div>

        <div className="relative mx-auto mt-12 max-w-5xl">
          <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
            <div className="flex items-center gap-1.5 border-b border-[var(--color-border)] px-4 py-3" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="mx-auto rounded-full bg-[var(--color-surface-secondary)] px-4 py-0.5 text-[11px] text-[var(--color-text-muted)]">
                marktos.online
              </span>
            </div>
            <Image
              src="/marketing/product-dashboard.webp"
              alt={t('hero.previewTag1')}
              width={1280}
              height={720}
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="h-auto w-full"
            />
          </div>

          <div className="mos-float absolute -bottom-8 -start-2 hidden w-[44%] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] sm:block lg:-start-10">
            <Image src="/marketing/product-calendar.webp" alt={t('hero.previewTag2')} width={1280} height={720} sizes="460px" className="h-auto w-full" />
          </div>
          <div
            className="mos-float absolute -bottom-12 -end-2 hidden w-[36%] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] md:block lg:-end-10"
            style={{ animationDelay: '1.5s' }}
          >
            <Image src="/marketing/product-content.webp" alt={t('hero.previewTag3')} width={1280} height={720} sizes="380px" className="h-auto w-full" />
          </div>
        </div>
      </div>
    </section>
  )
}
