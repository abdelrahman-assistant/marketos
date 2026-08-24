import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--ph-navy-deep)] p-10 text-center shadow-[var(--shadow-lg)] sm:p-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 h-[22rem] w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(41,151,255,0.18),transparent_65%)] blur-xl"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(41,151,255,0.5)] to-transparent"
          />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to organize your entire content workflow?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/65">
              Replace your pile of tools with one workspace. Set up your strategy, plan the month and publish — all in minutes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--ph-gold)] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.35)] transition-all duration-200 hover:bg-[var(--ph-gold-light)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.45)] active:translate-y-px sm:w-auto"
              >
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-[var(--radius-full)] border border-white/25 px-8 py-3.5 text-sm font-medium text-white/85 transition-all duration-200 hover:border-white/50 hover:bg-white/8 hover:text-white active:translate-y-px sm:w-auto"
              >
                Log in
              </Link>
            </div>
            <p className="mt-4 text-xs text-white/45">No credit card required · Cancel anytime</p>
          </div>
        </div>
      </Reveal>
    </section>
  )
}