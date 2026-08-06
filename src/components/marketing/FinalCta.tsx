import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center shadow-[var(--shadow-sm)] sm:p-16">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/5_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/5_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
              Ready to organize your entire content workflow?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[var(--color-text-secondary)]">
              Replace your pile of tools with one workspace. Set up your strategy, plan the month and publish — all in minutes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-8 py-3.5 text-base font-medium text-white shadow-[var(--shadow-md)] transition-all hover:bg-[var(--color-primary-hover)] hover:scale-[1.02] sm:w-auto"
              >
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-8 py-3.5 text-base font-medium text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] sm:w-auto"
              >
                Log in
              </Link>
            </div>
            <p className="mt-4 text-xs text-[var(--color-text-muted)]">No credit card required · Cancel anytime</p>
          </div>
        </div>
      </Reveal>
    </section>
  )
}