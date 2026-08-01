import { getPlatformLabel, getPlatformColor } from './PlatformSelector'

interface PlatformBadgeProps {
  platform: string
  size?: 'sm' | 'md'
}

export function PlatformBadge({ platform, size = 'sm' }: PlatformBadgeProps) {
  const label = getPlatformLabel(platform)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] font-medium text-[var(--color-text-secondary)] ${
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: getPlatformColor(platform) }}
      />
      {label}
    </span>
  )
}
