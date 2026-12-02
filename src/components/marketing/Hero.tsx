'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Play } from 'lucide-react'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'

// Floating platform tiles around the central mark. Positions are percentages
// of the full-bleed orbit box so tiles spread edge to edge on wide screens.
// Platform tiles distributed along the three orbit arcs (SVG viewBox 800x420,
// arcs centered at 400,400). Every network shown is one Postiz actually
// supports, so the abundance on screen is honest. The outer ring is
// desktop-only so mobile stays uncluttered.
const ORBIT_RINGS: {
  r: number
  desktopOnly?: boolean
  size: string
  tiles: { platform: string; deg: number }[]
}[] = [
  {
    r: 330,
    desktopOnly: true,
    size: 'h-8 w-8 sm:h-10 sm:w-10',
    tiles: [
      { platform: 'dribbble', deg: 185 },
      { platform: 'wordpress', deg: 197 },
      { platform: 'medium', deg: 209 },
      { platform: 'hashnode', deg: 221 },
      { platform: 'devto', deg: 233 },
      { platform: 'googlebusiness', deg: 246 },
      { platform: 'twitch', deg: 294 },
      { platform: 'tumblr', deg: 307 },
      { platform: 'vk', deg: 319 },
      { platform: 'lemmy', deg: 331 },
      { platform: 'farcaster', deg: 343 },
      { platform: 'kick', deg: 355 },
    ],
  },
  {
    r: 260,
    size: 'h-10 w-10 sm:h-12 sm:w-12',
    tiles: [
      { platform: 'instagram', deg: 190 },
      { platform: 'facebook', deg: 210 },
      { platform: 'linkedin', deg: 230 },
      { platform: 'x', deg: 246 },
      { platform: 'tiktok', deg: 294 },
      { platform: 'threads', deg: 310 },
      { platform: 'youtube', deg: 330 },
      { platform: 'telegram', deg: 350 },
    ],
  },
  {
    r: 170,
    size: 'h-9 w-9 sm:h-11 sm:w-11',
    tiles: [
      { platform: 'bluesky', deg: 198 },
      { platform: 'mastodon', deg: 218 },
      { platform: 'slack', deg: 236 },
      { platform: 'discord', deg: 304 },
      { platform: 'reddit', deg: 322 },
      { platform: 'pinterest', deg: 340 },
    ],
  },
]

const ORBIT_TILES: {
  platform: string
  style: React.CSSProperties
  delay: string
  size: string
  desktopOnly?: boolean
}[] = ORBIT_RINGS.flatMap((ring, ri) =>
  ring.tiles.map((tile, ti) => {
    const rad = (tile.deg * Math.PI) / 180
    return {
      platform: tile.platform,
      desktopOnly: ring.desktopOnly,
      size: ring.size,
      delay: `${(((ri * 7 + ti * 5) % 13) * 0.35).toFixed(2)}s`,
      style: {
        left: `${(((400 + ring.r * Math.cos(rad)) / 800) * 100).toFixed(2)}%`,
        top: `${(((400 + ring.r * Math.sin(rad)) / 420) * 100).toFixed(2)}%`,
      },
    }
  }),
)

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
          <svg
            aria-hidden
            viewBox="0 0 800 420"
            className="absolute inset-0 m-auto h-full w-full max-w-5xl text-[var(--color-primary)]"
            preserveAspectRatio="xMidYMid meet"
          >
            <path d="M 70 400 A 330 330 0 0 1 730 400" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
            <path d="M 140 400 A 260 260 0 0 1 660 400" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="4 6" />
            <path d="M 230 400 A 170 170 0 0 1 570 400" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="1.5" strokeDasharray="2 6" />
          </svg>

          {/* central mark */}
          <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-0 -m-8 rounded-[3rem] bg-[var(--color-primary)] opacity-25 blur-3xl" aria-hidden />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] sm:h-40 sm:w-40">
              <Image src="/logo-mark.png" alt="" width={112} height={112} priority className="h-20 w-20 rounded-[1.4rem] sm:h-28 sm:w-28" />
            </div>
          </div>

          {ORBIT_TILES.map((tile) => (
            <div
              key={tile.platform}
              className={`mos-float absolute${tile.desktopOnly ? ' hidden sm:block' : ''}`}
              style={{ ...tile.style, animationDelay: tile.delay }}
              title={PLATFORM_BRANDS[tile.platform as keyof typeof PLATFORM_BRANDS]?.label}
            >
              <PlatformTile
                platform={tile.platform}
                className={`${tile.size} rounded-2xl shadow-[var(--shadow-lg)] ring-1 ring-black/5`}
              />
            </div>
          ))}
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
