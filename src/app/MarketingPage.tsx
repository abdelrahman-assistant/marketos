import Link from 'next/link'
import { PenSquare, Calendar, Globe, Users } from 'lucide-react'

const features = [
  {
    icon: PenSquare,
    title: 'AI-Powered Writing',
    description: 'Generate captions, hashtags, and hooks with AI trained on your brand voice.',
  },
  {
    icon: Calendar,
    title: 'Content Calendar',
    description: 'Plan, schedule, and organize your content across all platforms in one place.',
  },
  {
    icon: Globe,
    title: 'Auto-Publishing',
    description: 'Publish directly to Facebook and Instagram. No more manual copying and pasting.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Invite editors and viewers. Control who can create, approve, and publish.',
  },
]

export function MarketingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-[var(--color-primary)] flex items-center justify-center text-white text-sm font-bold">
              M
            </div>
            <span className="text-lg font-bold text-[var(--color-text-primary)]">MarketOS</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
            >
              Start for free
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-4xl px-4 sm:px-6 py-20 sm:py-32 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-[var(--color-text-primary)] mb-4 leading-tight">
            The operating system for{' '}
            <span className="text-[var(--color-primary)]">marketing teams</span>
          </h1>
          <p className="text-lg text-[var(--color-text-secondary)] mb-8 max-w-2xl mx-auto">
            Plan, write, schedule, and publish your social media content — all in one workspace.
            AI-powered, team-ready, and built for creators who mean business.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 py-3 text-base font-medium text-white hover:opacity-90 transition-opacity"
          >
            Start for free
            <span className="text-sm opacity-70">No credit card</span>
          </Link>
        </section>

        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-3">
              Everything you need to ship content
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-xl mx-auto">
              From first draft to published post. MarketOS handles the workflow so you can focus on creating.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 hover:shadow-[var(--shadow-md)] transition-shadow"
              >
                <div className="rounded-full bg-[var(--color-primary)]/10 p-3 w-fit mb-4">
                  <f.icon className="h-5 w-5 text-[var(--color-primary)]" />
                </div>
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">{f.title}</h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <div className="rounded-[var(--radius-lg)] bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/10 p-8 sm:p-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-3">
              Ready to streamline your workflow?
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6 max-w-lg mx-auto">
              Join creators who use MarketOS to plan, write, and publish content across platforms.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href="/plans"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-primary)] px-6 py-3 text-base font-medium text-[var(--color-primary)] hover:opacity-80 transition-opacity"
              >
                View pricing
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 py-3 text-base font-medium text-white hover:opacity-90 transition-opacity"
              >
                Start for free
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)] py-8 text-center">
        <p className="text-xs text-[var(--color-text-muted)]">
          &copy; {new Date().getFullYear()} MarketOS. All rights reserved.
        </p>
      </footer>
    </div>
  )
}
