import Link from 'next/link'
import { ArrowRight, Play } from 'lucide-react'
import { Reveal } from './Reveal'
import { HeroPreview } from './mockups'

const WORKFLOW_WORDS = ['Plan.', 'Create.', 'Collaborate.', 'Publish.']

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/3_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/3_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="min-w-0 text-center lg:text-left">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-3.5 py-1.5 text-xs font-medium text-[var(--color-primary)]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
                </span>
                MarketOS · The Operating System for Content Teams
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.04] tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
                Run Your Entire Content Workflow{' '}
                <span className="text-[var(--color-primary)]">In One Place</span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-text-secondary)] lg:mx-0">
                Stop switching between Google Docs, Google Sheets, Notion, Canva and Meta
                Business Suite. Everything inside one workspace.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm font-medium text-[var(--color-text-muted)] lg:justify-start">
                {WORKFLOW_WORDS.map((word, i) => (
                  <span key={word} className="flex items-center gap-2.5">
                    {word}
                    {i < WORKFLOW_WORDS.length - 1 && (
                      <span className="h-1 w-1 rounded-full bg-[var(--color-border)]" />
                    )}
                  </span>
                ))}
              </p>
            </Reveal>

            <Reveal delay={320}>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center">
                <Link
                  href="/register"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-8 py-3.5 text-base font-medium text-white shadow-[var(--shadow-md)] transition-all duration-200 hover:bg-[var(--color-primary-hover)] hover:shadow-[var(--shadow-lg)] active:translate-y-px sm:w-auto"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#showcase"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-8 py-3.5 text-base font-medium text-[var(--color-text-secondary)] transition-all duration-200 hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] active:translate-y-px sm:w-auto"
                >
                  <Play className="h-4 w-4" />
                  Watch Demo
                </a>
              </div>
            </Reveal>

            <Reveal delay={400}>
              <p className="mt-4 text-xs text-[var(--color-text-muted)]">
                No credit card required · Free plan available · Publish to Facebook, Instagram &amp; more
              </p>
            </Reveal>
          </div>

          <Reveal delay={200} className="relative min-w-0">
            <div className="relative pb-10 lg:pb-0">
              <HeroPreview />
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
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-center sm:gap-10 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Built for
        </span>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {TRUST_ITEMS.map((item) => (
            <span
              key={item}
              className="rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-1.5 text-sm font-medium text-[var(--color-text-secondary)]"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}