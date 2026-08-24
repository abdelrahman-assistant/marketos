import Link from 'next/link'
import { ArrowRight, Play } from 'lucide-react'
import { Reveal } from './Reveal'

const WORKFLOW_WORDS = ['Plan.', 'Create.', 'Collaborate.', 'Publish.']

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[var(--ph-navy-deep)]">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(41,151,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(41,151,255,0.06)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(41,151,255,0.16),transparent_65%)] blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-20%] left-[-10%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(41,151,255,0.08),transparent_65%)] blur-2xl"
      />
      <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pt-24 lg:pb-28">
        <div className="flex flex-col items-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--ph-gold)]/25 bg-[var(--ph-gold)]/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[var(--ph-gold-light)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--ph-gold)] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--ph-gold)]" />
              </span>
              PortfolioHub · The Operating System for Content Teams
            </div>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
              Run Your Entire Content Workflow{' '}
              <span className="text-[var(--ph-gold)]">In One Place</span>
            </h1>
          </Reveal>

          <Reveal delay={120}>
            <div className="mt-4 h-1 w-12 rounded-full bg-[var(--ph-gold)]" />
          </Reveal>

          <Reveal delay={160}>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/65">
              Stop switching between Google Docs, Google Sheets, Notion, Canva and Meta
              Business Suite. Everything inside one workspace.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm font-medium text-white/45">
              {WORKFLOW_WORDS.map((word, i) => (
                <span key={word} className="flex items-center gap-2.5">
                  {word}
                  {i < WORKFLOW_WORDS.length - 1 && (
                    <span className="h-1 w-1 rounded-full bg-white/20" />
                  )}
                </span>
              ))}
            </p>
          </Reveal>

          <Reveal delay={320}>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--ph-gold)] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] transition-all duration-200 hover:bg-[var(--ph-gold-light)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.35)] active:translate-y-px sm:w-auto"
              >
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#showcase"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] border border-white/30 bg-transparent px-8 py-3.5 text-sm font-medium text-white/85 transition-all duration-200 hover:border-white/50 hover:bg-white/8 active:translate-y-px sm:w-auto"
              >
                <Play className="h-4 w-4" />
                Watch Demo
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

const TRUST_ITEMS = ['Freelancers', 'Marketing Teams', 'Agencies', 'Social Media Specialists']

export function TrustBar() {
  return (
    <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-center sm:gap-8 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Built for
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-x-8">
          {TRUST_ITEMS.map((item, i) => (
            <span key={item} className="flex items-center gap-6 sm:gap-8">
              {i > 0 && <span aria-hidden className="hidden h-3.5 w-px bg-[var(--color-border)] sm:block" />}
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">{item}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
