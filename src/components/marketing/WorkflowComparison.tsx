'use client'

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
import { Stagger, StaggerItem } from './Stagger'
import { Reveal } from './Reveal'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

const OLD_STEPS: { icon: React.ElementType; key: TranslationKey; danger?: boolean }[] = [
  { icon: FileText, key: 'compare.docs' },
  { icon: Table, key: 'compare.sheets' },
  { icon: StickyNote, key: 'compare.notion' },
  { icon: Palette, key: 'compare.canva' },
  { icon: Smartphone, key: 'compare.meta' },
  { icon: MessageCircle, key: 'compare.whatsapp' },
  { icon: FolderX, key: 'compare.lostFiles', danger: true },
  { icon: AlertTriangle, key: 'compare.missedDeadlines', danger: true },
]

const NEW_STEPS: { icon: React.ElementType; key: TranslationKey; done?: boolean }[] = [
  { icon: LayoutDashboardIcon, key: 'compare.oneWorkspace' },
  { icon: Target, key: 'compare.strategy' },
  { icon: ClipboardList, key: 'compare.planning' },
  { icon: PenSquare, key: 'compare.contentStudio' },
  { icon: CalendarDays, key: 'compare.calendar' },
  { icon: Rocket, key: 'compare.publishing' },
  { icon: CheckCircle2, key: 'compare.done', done: true },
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
  steps: { icon: React.ElementType; key: TranslationKey; danger?: boolean; done?: boolean }[]
  tone: 'bad' | 'good'
  title: string
  subtitle: string
}) {
  const isGood = tone === 'good'
  const { t } = useI18n()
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
          <li key={step.key}>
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
                {t(step.key)}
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
  const { t } = useI18n()
  return (
    <section id="workflow" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('compare.title1')} <span className="text-[var(--color-danger)]">{t('compare.title2')}</span>.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {t('compare.subtitle')}
        </p>
      </Reveal>

      <Stagger className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <StaggerItem className="h-full">
          <StepChain
            tone="bad"
            title={t('compare.oldTitle')}
            subtitle={t('compare.oldSubtitle')}
            steps={OLD_STEPS}
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <StepChain
            tone="good"
            title={t('compare.newTitle')}
            subtitle={t('compare.newSubtitle')}
            steps={NEW_STEPS}
          />
        </StaggerItem>
      </Stagger>
    </section>
  )
}
