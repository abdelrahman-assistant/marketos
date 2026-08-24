import {
  FileText,
  Table,
  StickyNote,
  Palette,
  Smartphone,
  MessageCircle,
  FolderX,
  AlertTriangle,
  Target,
  ClipboardList,
  PenSquare,
  CalendarDays,
  Rocket,
  CheckCircle2,
  ArrowDown,
} from 'lucide-react'
import { Reveal } from './Reveal'

const OLD_STEPS = [
  { icon: FileText, label: 'Google Docs' },
  { icon: Table, label: 'Google Sheets' },
  { icon: StickyNote, label: 'Notion' },
  { icon: Palette, label: 'Canva' },
  { icon: Smartphone, label: 'Meta Business Suite' },
  { icon: MessageCircle, label: 'WhatsApp' },
  { icon: FolderX, label: 'Lost files', danger: true },
  { icon: AlertTriangle, label: 'Missed deadlines', danger: true },
]

const NEW_STEPS = [
  { icon: LayoutDashboardIcon, label: 'One Workspace' },
  { icon: Target, label: 'Strategy' },
  { icon: ClipboardList, label: 'Planning' },
  { icon: PenSquare, label: 'Content Studio' },
  { icon: CalendarDays, label: 'Calendar' },
  { icon: Rocket, label: 'Publishing' },
  { icon: CheckCircle2, label: 'Done', done: true },
]

function LayoutDashboardIcon() {
  return (
    <span className="flex h-3.5 w-3.5 items-center justify-center">
      <span className="grid grid-cols-2 gap-0.5">
        <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />
        <span className="h-1.5 w-1.5 rounded-[2px] bg-current opacity-60" />
        <span className="h-1.5 w-1.5 rounded-[2px] bg-current opacity-60" />
        <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />
      </span>
    </span>
  )
}

function StepChain({
  steps,
  tone,
  title,
  subtitle,
}: {
  steps: { icon: React.ElementType; label: string; danger?: boolean; done?: boolean }[]
  tone: 'bad' | 'good'
  title: string
  subtitle: string
}) {
  const isGood = tone === 'good'
  return (
    <div
      className={`relative h-full overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--color-surface)] p-5 sm:p-7 ${
        isGood ? 'border-[var(--color-primary)]/30 shadow-[var(--shadow-md)]' : 'border-[var(--color-border)]'
      }`}
    >
      <span
        aria-hidden
        className={`absolute inset-x-0 top-0 h-1 ${isGood ? 'bg-[var(--color-primary)]' : 'bg-gradient-to-r from-transparent via-[var(--color-danger)]/40 to-transparent'}`}
      />
      <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{title}</h3>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">{subtitle}</p>
      <ol className="mt-6">
        {steps.map((step, i) => (
          <li key={step.label}>
            <div
              className={`flex items-center gap-3 rounded-[var(--radius-sm)] border px-3 py-2 transition-colors ${
                step.danger
                  ? 'border-[var(--color-danger)]/20 bg-[var(--color-danger)]/5'
                  : step.done
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
                    : isGood
                      ? 'border-[var(--color-primary)]/20 bg-[var(--color-surface-secondary)]/60'
                      : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] ${
                  step.danger
                    ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                    : step.done
                      ? 'bg-white/20 text-white'
                      : isGood
                        ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                        : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                }`}
              >
                <step.icon className="h-3.5 w-3.5" />
              </span>
              <span
                className={`text-sm font-medium ${
                  step.danger
                    ? 'text-[var(--color-danger)]'
                    : step.done
                      ? 'text-white'
                      : 'text-[var(--color-text-secondary)]'
                }`}
              >
                {step.label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className="flex justify-center py-0.5 text-[var(--color-border)]">
                <ArrowDown className="h-3.5 w-3.5" />
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function WorkflowComparison() {
  return (
    <section id="workflow" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          Your workflow is <span className="text-[var(--color-danger)]">broken</span>.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Every context switch costs time, files get lost in threads, and deadlines slip
          through the cracks. There is a better way.
        </p>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Reveal delay={100}>
          <StepChain
            tone="bad"
            title="The old way"
            subtitle="Six tools. Zero connection."
            steps={OLD_STEPS}
          />
        </Reveal>
        <Reveal delay={220}>
          <StepChain
            tone="good"
            title="One workspace"
            subtitle="Everything connected, end to end."
            steps={NEW_STEPS}
          />
        </Reveal>
      </div>
    </section>
  )
}
