import type { SwotCategory, SwotPriority } from '@/types'

export const categoryMeta: Record<
  SwotCategory,
  { label: string; hint: string; accent: string; chip: string }
> = {
  strengths: {
    label: 'Strengths',
    hint: 'Internal · Positive',
    accent: 'text-[var(--color-success)]',
    chip: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
  },
  weaknesses: {
    label: 'Weaknesses',
    hint: 'Internal · Negative',
    accent: 'text-[var(--color-danger)]',
    chip: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  },
  opportunities: {
    label: 'Opportunities',
    hint: 'External · Positive',
    accent: 'text-[var(--color-info)]',
    chip: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  },
  threats: {
    label: 'Threats',
    hint: 'External · Negative',
    accent: 'text-[var(--color-warning)]',
    chip: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  },
}

export const priorityColors: Record<SwotPriority, string> = {
  low: 'bg-[var(--color-success)]',
  medium: 'bg-[var(--color-warning)]',
  high: 'bg-[var(--color-danger)]',
}

export const priorityLabels: Record<SwotPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}
