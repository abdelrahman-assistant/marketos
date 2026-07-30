import Link from 'next/link'
import { PenSquare, Calendar, Globe, Users, ArrowRight, Check, Zap, Layers, BarChart3 } from 'lucide-react'

const features = [
  {
    icon: PenSquare,
    title: 'AI-Powered Writing',
    description: 'Generate captions, hashtags, and hooks with AI trained on your brand voice. Never stare at a blank page again.',
  },
  {
    icon: Calendar,
    title: 'Content Calendar',
    description: 'Plan, schedule, and organize your content across all platforms in one visual calendar. Drag, drop, done.',
  },
  {
    icon: Globe,
    title: 'Auto-Publishing',
    description: 'Publish directly to Facebook and Instagram. No more manual copying, pasting, or switching tabs.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Invite editors and viewers. Control who can create, approve, and publish — all in one workspace.',
  },
  {
    icon: Layers,
    title: 'Campaign Management',
    description: 'Group content into campaigns. Track progress, hit deadlines, and measure what works.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Insights',
    description: 'See what performs. Track published content, engagement metrics, and get AI-driven recommendations.',
  },
]

const steps = [
  { number: '01', title: 'Plan', description: 'Map out your content strategy. Set themes, campaigns, and deadlines — all in one place.' },
  { number: '02', title: 'Create', description: 'Write posts with AI assistance. Generate captions, hashtags, and hooks that match your brand.' },
  { number: '03', title: 'Publish', description: 'Schedule and auto-publish to Facebook and Instagram. No manual work, no missed posts.' },
]

const stats = [
  { value: '50K+', label: 'Content pieces published' },
  { value: '500+', label: 'Active marketing teams' },
  { value: '12+', label: 'Supported platforms' },
  { value: '99.9%', label: 'Uptime' },
]

export function MarketingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-[var(--radius-sm)] bg-[var(--color-primary)] flex items-center justify-center text-white text-base font-bold transition-transform group-hover:scale-105">
              M
            </div>
            <span className="text-lg font-bold text-[var(--color-text-primary)]">MarketOS</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors px-3 py-2"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-all hover:scale-105 active:scale-100"
            >
              Start for free
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/3_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/3_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" />
          <div className="mx-auto max-w-5xl px-4 sm:px-6 py-24 sm:py-36 text-center relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-4 py-1.5 text-xs font-medium text-[var(--color-primary)] mb-8">
              <Zap className="h-3.5 w-3.5" />
              AI-powered marketing workspace
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold text-[var(--color-text-primary)] mb-6 leading-[1.1] tracking-tight">
              The operating system for{' '}
              <span className="text-[var(--color-primary)]">marketing teams</span>
            </h1>
            <p className="text-lg sm:text-xl text-[var(--color-text-secondary)] mb-10 max-w-2xl mx-auto leading-relaxed">
              Plan, write, schedule, and publish your social media content — all in one workspace.
              AI-powered, team-ready, and built for creators who mean business.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-8 py-3.5 text-base font-medium text-white hover:opacity-90 transition-all hover:scale-105 active:scale-100 shadow-[var(--shadow-md)]"
              >
                Start for free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-8 py-3.5 text-base font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-text-muted)] transition-all"
              >
                Watch demo
              </Link>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-4">No credit card required · Free plan available</p>
          </div>
        </section>

        {/* Stats */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 sm:gap-12">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-1">{s.value}</div>
                <div className="text-xs text-[var(--color-text-muted)]">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-3">
              How it works
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] max-w-xl mx-auto">
              Three simple steps to go from idea to published post.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-8 sm:gap-12 relative">
            {steps.map((step, i) => (
              <div key={step.title} className="text-center relative">
                {i < steps.length - 1 && (
                  <div className="hidden sm:block absolute top-8 left-[60%] w-[80%] h-px border-t border-dashed border-[var(--color-border)]" />
                )}
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-lg font-bold mb-6">
                  {step.number}
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-primary)] mb-2">{step.title}</h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed max-w-xs mx-auto">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="bg-[var(--color-surface)] border-y border-[var(--color-border)]">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
            <div className="text-center mb-16">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-3">
                Everything you need to ship content
              </h2>
              <p className="text-sm text-[var(--color-text-secondary)] max-w-xl mx-auto">
                From first draft to published post. MarketOS handles the workflow so you can focus on creating.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-page)] p-6 hover:shadow-[var(--shadow-md)] hover:border-[var(--color-primary)]/20 transition-all group"
                >
                  <div className="rounded-full bg-[var(--color-primary)]/10 p-3 w-fit mb-4 group-hover:bg-[var(--color-primary)]/20 transition-colors">
                    <f.icon className="h-5 w-5 text-[var(--color-primary)]" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">{f.title}</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="grid sm:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mb-6">
                Built for the way marketing teams actually work
              </h2>
              <ul className="space-y-4">
                {[
                  'AI that learns your brand voice, not generic suggestions',
                  'Visual calendar with drag-and-drop scheduling',
                  'Direct publishing to Facebook and Instagram',
                  'Team roles — Editor, Viewer, Admin — with granular permissions',
                  'Campaign tracking from concept to publish',
                  'Analytics that show what actually performs',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <span className="text-sm text-[var(--color-text-secondary)]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[var(--radius-lg)] bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/10 p-8 sm:p-10">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)]/20 flex items-center justify-center text-[var(--color-primary)] font-bold">AI</div>
                  <div>
                    <div className="text-sm font-medium text-[var(--color-text-primary)]">AI Caption Generator</div>
                    <div className="text-xs text-[var(--color-text-muted)]">Generate on-brand content in seconds</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)]/20 flex items-center justify-center text-[var(--color-primary)] font-bold">C</div>
                  <div>
                    <div className="text-sm font-medium text-[var(--color-text-primary)]">Content Calendar</div>
                    <div className="text-xs text-[var(--color-text-muted)]">Drag-and-drop scheduling across platforms</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)]/20 flex items-center justify-center text-[var(--color-primary)] font-bold">P</div>
                  <div>
                    <div className="text-sm font-medium text-[var(--color-text-primary)]">Auto-Publishing</div>
                    <div className="text-xs text-[var(--color-text-muted)]">Schedule once, publish everywhere</div>
                  </div>
                </div>
                <Link
                  href="/register"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 py-3 text-sm font-medium text-white hover:opacity-90 transition-all hover:scale-[1.02] active:scale-100"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="rounded-[var(--radius-xl)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-hover)] p-8 sm:p-14 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,white/5_1px,transparent_1px),linear-gradient(to_bottom,white/5_1px,transparent_1px)] bg-[size:3rem_3rem]" />
            <div className="relative">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Ready to streamline your workflow?
              </h2>
              <p className="text-white/80 text-sm mb-8 max-w-lg mx-auto">
                Join thousands of creators who use MarketOS to plan, write, and publish content. Start free, no credit card needed.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-white px-8 py-3.5 text-base font-medium text-[var(--color-primary)] hover:opacity-90 transition-all hover:scale-105 active:scale-100"
                >
                  Start for free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-white/30 px-8 py-3.5 text-base font-medium text-white hover:bg-white/10 transition-all"
                >
                  Log in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="grid sm:grid-cols-4 gap-8">
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="h-8 w-8 rounded-[var(--radius-sm)] bg-[var(--color-primary)] flex items-center justify-center text-white text-sm font-bold">
                  M
                </div>
                <span className="text-base font-bold text-[var(--color-text-primary)]">MarketOS</span>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] max-w-xs leading-relaxed">
                The operating system for marketing teams. Plan, write, schedule, and publish social media content — all in one workspace.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">Product</h4>
              <ul className="space-y-2.5">
                <li><Link href="/register" className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors">Get started</Link></li>
                <li><Link href="/login" className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors">Log in</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-[var(--color-text-primary)] uppercase tracking-wider mb-4">Legal</h4>
              <ul className="space-y-2.5">
                <li><span className="text-xs text-[var(--color-text-muted)]">Privacy Policy</span></li>
                <li><span className="text-xs text-[var(--color-text-muted)]">Terms of Service</span></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-[var(--color-border)] mt-8 pt-8 text-center">
            <p className="text-xs text-[var(--color-text-muted)]">
              &copy; {new Date().getFullYear()} MarketOS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
