import { Check, Sparkles } from 'lucide-react'
import { Reveal } from './Reveal'

const ROWS = [
  { label: 'Google Docs', note: 'writing & strategy documents' },
  { label: 'Google Sheets', note: 'planning & tracking' },
  { label: 'Notion', note: 'team wiki & status' },
  { label: 'Canva', note: 'visual content' },
  { label: 'Meta Business Suite', note: 'scheduling on Meta' },
  { label: 'Scheduling', note: 'across every platform' },
  { label: 'Publishing', note: 'direct, automatic' },
  { label: 'Planning', note: 'themes, hooks, campaigns' },
  { label: 'Strategy', note: 'brand, audience, pillars' },
  { label: 'Workspace', note: 'clients & team access' },
  { label: 'Analytics', note: 'what actually performs' },
  { label: 'Everything', note: 'connected, in one place' },
]

export function ComparisonTable() {
  return (
    <section id="comparison" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Why PortfolioHub</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          The tools you use today, versus one system
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          PortfolioHub replaces the pile of tabs with a single connected workflow.
        </p>
      </Reveal>

      <Reveal delay={150}>
        <div className="mt-14 overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[1fr_1.1fr_1.1fr] border-b border-[var(--color-border)]">
              <div className="px-6 py-4" />
              <div className="px-6 py-4 text-sm font-semibold text-[var(--color-text-muted)]">
                Traditional workflow
              </div>
              <div className="flex items-center justify-center gap-1.5 bg-[var(--color-primary)]/5 px-6 py-4 text-sm font-semibold text-[var(--color-primary)]">
                <Sparkles className="h-4 w-4" />
                PortfolioHub
              </div>
            </div>

            {ROWS.map((row, i) => (
              <div
                key={row.label}
                className={`grid grid-cols-[1fr_1.1fr_1.1fr] transition-colors ${
                  i % 2 === 1 ? 'bg-[var(--color-surface-secondary)]/30' : ''
                }`}
              >
                <div className="px-6 py-3.5">
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{row.label}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{row.note}</p>
                </div>
                <div className="flex items-center justify-center px-6 py-3.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]">
                    <span className="h-px w-2 bg-[var(--color-text-muted)]" />
                  </span>
                </div>
                <div className="flex items-center justify-center bg-[var(--color-primary)]/5 px-6 py-3.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                    <Check className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}

            <div className="border-t border-[var(--color-border)] bg-[var(--color-primary)] px-6 py-4 text-center">
              <p className="text-sm font-medium text-white">One system. One login. One source of truth.</p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}