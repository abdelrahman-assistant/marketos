import Link from 'next/link'
import { Check, Zap, ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'

interface PlanCardData {
  name: string
  priceLabel: string
  priceNote: string
  limitRows: { label: string; value: string }[]
  features: string[]
  cta: string
  highlight?: boolean
}

const FREE_PLAN: PlanCardData = {
  name: 'Free',
  priceLabel: 'EGP 0',
  priceNote: 'Free forever · no credit card',
  limitRows: [
    { label: 'Workspaces', value: '1' },
    { label: 'Posts per month', value: '30' },
  ],
  features: [
    'Strategy',
    'Planning',
    'Post Studio',
    'Calendar',
    'Media Library',
    'Share Links',
    'Manual publishing',
  ],
  cta: 'Start Free',
}

const PRO_PLAN: PlanCardData = {
  name: 'Pro',
  priceLabel: '300 EGP',
  priceNote: 'per month · cancel anytime',
  limitRows: [
    { label: 'Workspaces', value: '5' },
    { label: 'Posts per month', value: 'Unlimited' },
  ],
  features: [
    'Strategy',
    'Planning',
    'Post Studio',
    'Calendar',
    'Media Library',
    'Share Links',
    'Scheduled publishing',
    'Priority support',
  ],
  cta: 'Go Pro',
  highlight: true,
}

function PlanCard({ plan }: { plan: PlanCardData }) {
  return (
    <div
      className={`relative flex h-full flex-col rounded-[var(--radius-lg)] p-6 transition-shadow duration-300 sm:p-8 ${
        plan.highlight
          ? 'border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-[0_16px_40px_rgba(0,102,204,0.14)] sm:-translate-y-1'
          : 'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]'
      }`}
    >
      {plan.highlight && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-[var(--color-primary)] to-transparent"
          />
          <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] px-3 py-1 text-xs font-medium text-white shadow-[var(--shadow-md)]">
            <Zap className="h-3 w-3" />
            Most popular
          </span>
        </>
      )}
      <h3 className="text-lg font-bold capitalize text-[var(--color-text-primary)]">{plan.name}</h3>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">{plan.priceLabel}</span>
        {plan.name === 'Pro' && <span className="text-sm font-medium text-[var(--color-text-muted)]">/month</span>}
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{plan.priceNote}</p>

      <ul className="mt-6 flex-1 space-y-2.5">
        {plan.limitRows.map((row) => (
          <li key={row.label} className="flex items-center gap-2.5 text-sm">
            <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
            <span className="text-[var(--color-text-secondary)]">
              {row.label}: <span className="font-medium text-[var(--color-text-primary)]">{row.value}</span>
            </span>
          </li>
        ))}
        <li className="border-t border-[var(--color-border)] pt-2.5" />
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5 text-sm">
            <Check className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
            <span className="text-[var(--color-text-secondary)]">{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        href="/register"
        className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-6 py-3 text-sm font-medium transition-all active:translate-y-px ${
          plan.highlight
            ? 'bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.35)]'
            : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
        }`}
      >
        {plan.cta}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Pricing</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          Start free. Upgrade when you scale.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          The same product on every plan. Pay only for what you outgrow.
        </p>
      </Reveal>

      <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-6 pt-3 sm:grid-cols-2">
        <Reveal delay={100}>
          <PlanCard plan={FREE_PLAN} />
        </Reveal>
        <Reveal delay={200}>
          <PlanCard plan={PRO_PLAN} />
        </Reveal>
      </div>

      <Reveal delay={250}>
        <p className="mt-8 text-center text-xs text-[var(--color-text-muted)]">
          Prices in EGP. Need a custom plan for your agency?{' '}
          <a href="mailto:hello@marktos.online" className="font-medium text-[var(--color-primary)] hover:underline">
            Contact us
          </a>
          .
        </p>
      </Reveal>
    </section>
  )
}