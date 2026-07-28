'use client'

import Link from 'next/link'
import { X, Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface UpgradeOverlayProps {
  title?: string
  description?: string
  onClose?: () => void
}

export function UpgradeOverlay({
  title = 'Upgrade to unlock',
  description = 'This feature requires a paid plan.',
  onClose,
}: UpgradeOverlayProps) {
  return (
    <div className="relative">
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-2 right-2 cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors z-10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      <div className="absolute inset-0 bg-[var(--color-surface)]/80 backdrop-blur-[2px] rounded-[var(--radius-md)] z-10 flex flex-col items-center justify-center p-6">
        <div className="rounded-full bg-[var(--color-primary)]/10 p-3 mb-3">
          <Zap className="h-6 w-6 text-[var(--color-primary)]" />
        </div>
        <p className="text-sm font-semibold text-[var(--color-text-primary)] mb-1">
          {title}
        </p>
        <p className="text-xs text-[var(--color-text-muted)] text-center mb-4 max-w-[200px]">
          {description}
        </p>
        <Link href="/settings">
          <Button variant="primary">
            View plans
          </Button>
        </Link>
      </div>
    </div>
  )
}

export function UpgradeBadge() {
  return (
    <Link
      href="/settings"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline"
    >
      <Zap className="h-3.5 w-3.5" />
      Upgrade
    </Link>
  )
}
