'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Play } from 'lucide-react'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'

// Platform tiles scattered loosely across the whole hero background. Each one
// drifts on its own slow path (own duration, delay and offsets), so nothing
// sits on a neat line. Every network shown is one Postiz actually supports.
// x/y are percentages of the hero section; "m" marks tiles kept on mobile.
const SCATTER: { p: string; x: number; y: number; s: number; d: number; dl: number; dx: number; dy: number; m?: boolean }[] = [
  { p: 'instagram', x: 6, y: 14, s: 52, d: 19, dl: 0, dx: 14, dy: -18, m: true },
  { p: 'linkedin', x: 17, y: 30, s: 44, d: 23, dl: -6, dx: -12, dy: 16 },
  { p: 'facebook', x: 3, y: 47, s: 48, d: 21, dl: -11, dx: 16, dy: 12, m: true },
  { p: 'tiktok', x: 13, y: 63, s: 54, d: 26, dl: -3, dx: -14, dy: -14, m: true },
  { p: 'youtube', x: 24, y: 80, s: 46, d: 20, dl: -9, dx: 12, dy: -16 },
  { p: 'telegram', x: 5, y: 84, s: 40, d: 24, dl: -14, dx: 18, dy: -10, m: true },
  { p: 'threads', x: 29, y: 9, s: 40, d: 27, dl: -5, dx: -10, dy: 14 },
  { p: 'pinterest', x: 36, y: 90, s: 42, d: 22, dl: -12, dx: 14, dy: -12 },
  { p: 'bluesky', x: 43, y: 4, s: 38, d: 25, dl: -8, dx: -16, dy: 12 },
  { p: 'discord', x: 58, y: 93, s: 44, d: 18, dl: -2, dx: -14, dy: -14 },
  { p: 'slack', x: 66, y: 6, s: 40, d: 24, dl: -16, dx: 12, dy: 16 },
  { p: 'mastodon', x: 74, y: 82, s: 46, d: 21, dl: -7, dx: 16, dy: -12 },
  { p: 'wordpress', x: 94, y: 12, s: 50, d: 22, dl: -4, dx: -16, dy: 14, m: true },
  { p: 'medium', x: 83, y: 27, s: 40, d: 26, dl: -10, dx: 12, dy: -16 },
  { p: 'twitch', x: 95, y: 44, s: 46, d: 20, dl: -13, dx: -18, dy: -10, m: true },
  { p: 'googlebusiness', x: 86, y: 60, s: 52, d: 25, dl: -1, dx: 14, dy: 16, m: true },
  { p: 'devto', x: 77, y: 12, s: 36, d: 28, dl: -18, dx: -12, dy: 12 },
  { p: 'dribbble', x: 94, y: 78, s: 40, d: 23, dl: -9, dx: -14, dy: -16, m: true },
  { p: 'tumblr', x: 20, y: 48, s: 34, d: 29, dl: -15, dx: 10, dy: -14 },
  { p: 'vk', x: 80, y: 44, s: 34, d: 27, dl: -6, dx: -10, dy: 14 },
  { p: 'hashnode', x: 49, y: 96, s: 36, d: 24, dl: -20, dx: 12, dy: -10 },
  { p: 'farcaster', x: 10, y: 3, s: 34, d: 26, dl: -12, dx: -10, dy: 14 },
  { p: 'lemmy', x: 91, y: 95, s: 34, d: 28, dl: -17, dx: -12, dy: -12 },
  { p: 'kick', x: 31, y: 56, s: 34, d: 30, dl: -21, dx: 14, dy: 10 },
]

export function Hero() {
  const { t } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] })
  const headY = useTransform(scrollYProgress, [0, 1], [0, -36])
  const orbitY = useTransform(scrollYProgress, [0, 1], [0, -70])
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.3])

  return (
    <section ref={sectionRef} className="relative w-full overflow-hidden bg-[var(--color-page)] pt-28 sm:pt-32">
      {/* loose floating platform tiles across the whole hero */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        {SCATTER.map((t) => (
          <div
            key={t.p}
            className={`mos-drift absolute${t.m ? '' : ' hidden sm:block'}`}
            style={{
              left: `${t.x}%`,
              top: `${t.y}%`,
              width: t.s,
              height: t.s,
              animationDuration: `${t.d}s`,
              animationDelay: `${t.dl}s`,
              ['--dx' as string]: `${t.dx}px`,
              ['--dy' as string]: `${t.dy}px`,
            }}
          >
            <PlatformTile platform={t.p} className="h-full w-full rounded-2xl opacity-70 shadow-[var(--shadow-lg)] ring-1 ring-black/5 sm:opacity-90" />
          </div>
        ))}
      </div>
      {/* full-bleed app-like grid texture, fading out toward the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to left, var(--color-border) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 38%, black 25%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 38%, black 25%, transparent 78%)',
        }}
      />
      {/* soft brand glow spanning the full width */}
      <motion.div
        aria-hidden
        style={reduce ? undefined : { scale: glowScale }}
        className="pointer-events-none absolute left-1/2 top-[16rem] h-[32rem] w-[110rem] max-w-none -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_65%)] opacity-[0.16] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-[4%] top-[24rem] h-80 w-80 rounded-full bg-[radial-gradient(circle,#a78bfa_0%,transparent_65%)] opacity-[0.14] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-[6%] top-[30rem] h-64 w-64 rounded-full bg-[radial-gradient(circle,#2997ff_0%,transparent_65%)] opacity-[0.12] blur-3xl"
      />

      <motion.div style={reduce ? undefined : { y: headY }} className="relative z-10 mx-auto w-full max-w-6xl px-4 text-center sm:px-6">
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
          <h1 className="mx-auto mt-6 max-w-5xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-6xl lg:text-7xl">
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
      </motion.div>

      {/* Full-bleed orbit visual: tiles drift up slightly as you scroll away */}
      <FadeUp delay={300} className="relative z-10">
        <motion.div style={reduce ? undefined : { y: orbitY }} className="relative mx-auto mt-10 h-[24rem] w-full sm:h-[30rem]">
          {/* central mark */}
          <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-0 -m-8 rounded-[3rem] bg-[var(--color-primary)] opacity-25 blur-3xl" aria-hidden />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] sm:h-40 sm:w-40">
              <Image src="/logo-mark.png" alt="" width={112} height={112} priority className="h-20 w-20 rounded-[1.4rem] sm:h-28 sm:w-28" />
            </div>
          </div>
        </motion.div>

        {/* CTAs: in flow on mobile (below the orbit), pulled up over the orbit bottom on sm+ */}
        <div className="relative z-20 mx-auto mt-5 flex w-full max-w-4xl flex-col items-center justify-center gap-3 px-4 sm:-mt-14 sm:flex-row">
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

      <div className="h-14" />
    </section>
  )
}

/** "Publish everywhere" strip, replaces the old audience bar. */
export function TrustBar() {
  const { t } = useI18n()
  const platforms = [
    'instagram', 'facebook', 'linkedin', 'x', 'tiktok', 'threads', 'youtube', 'telegram',
    'bluesky', 'mastodon', 'slack', 'discord', 'reddit', 'pinterest', 'twitch', 'tumblr',
    'wordpress', 'medium', 'hashnode', 'devto', 'dribbble', 'vk', 'lemmy', 'farcaster',
    'kick', 'googlebusiness',
  ]

  const row = (hidden = false) => (
    <div aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-x-10 pe-10">
      {platforms.map((p) => (
        <span
          key={p}
          className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
        >
          <PlatformTile platform={p} className="h-7 w-7 rounded-lg shadow-[var(--shadow-sm)]" />
          {PLATFORM_BRANDS[p as keyof typeof PLATFORM_BRANDS].label}
        </span>
      ))}
    </div>
  )

  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-5">
      <p className="mb-4 text-center text-sm font-semibold text-[var(--color-text-primary)]">{t('hero.publishTo')}</p>
      <div
        className="relative overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
        }}
      >
        <div className="mos-marquee flex w-max">
          {row()}
          {row(true)}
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
