'use client'

import { Eye } from 'lucide-react'

export function ViewerBadge() {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium">
      <Eye className="h-3.5 w-3.5" />
      Viewing as client
    </div>
  )
}
