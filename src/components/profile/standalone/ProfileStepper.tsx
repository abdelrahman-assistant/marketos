import { Check } from 'lucide-react'

export interface StepDef {
  key: string
  label: string
  icon: React.ReactNode
}

export function ProfileStepper({
  steps,
  current,
  completed,
  onStepClick,
}: {
  steps: StepDef[]
  current: number
  completed: boolean[]
  onStepClick: (index: number) => void
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {steps.map((step, i) => {
        const isActive = i === current
        const isDone = completed[i] && !isActive
        return (
          <div key={step.key} className="flex min-w-fit items-center">
            <button
              type="button"
              onClick={() => onStepClick(i)}
              className={`group flex items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                  : isDone
                    ? 'text-[var(--color-success)] hover:bg-[var(--color-surface-secondary)]'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-white'
                    : isDone
                      ? 'bg-[var(--color-success)]/15 text-[var(--color-success)]'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="whitespace-nowrap">{step.label}</span>
            </button>
            {i < steps.length - 1 && (
              <span
                className={`mx-1 h-px w-5 shrink-0 sm:w-8 ${
                  completed[i] ? 'bg-[var(--color-success)]/40' : 'bg-[var(--color-border)]'
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
