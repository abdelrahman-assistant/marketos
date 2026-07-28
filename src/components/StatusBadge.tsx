const statusColors: Record<string, string> = {
  idea: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  ready: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
  scheduled: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  archived: 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]',
}

interface StatusBadgeProps {
  status: string
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[status] || statusColors.idea}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}
