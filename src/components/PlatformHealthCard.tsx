'use client'

import { CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react'

interface PlatformHealthCardProps {
  platform: string
  status: string
  accountName: string | null
  lastSuccess: string | null
  lastError: string | null
}

const platformIcons: Record<string, string> = {
  facebook: '🔵',
  instagram: '🟣',
  twitter: '🐦',
  linkedin: '🔗',
  tiktok: '🎵',
}

export function PlatformHealthCard({
  platform, status, accountName, lastSuccess, lastError,
}: PlatformHealthCardProps) {
  const isConnected = status === 'connected'

  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">{platformIcons[platform] || '📱'}</span>
          <span className="text-sm font-semibold text-[var(--color-text-primary)] capitalize">{platform}</span>
        </div>
        {isConnected ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
            <CheckCircle className="h-3 w-3" /> Connected
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
            <XCircle className="h-3 w-3" /> {status || 'Disconnected'}
          </span>
        )}
      </div>

      {accountName && (
        <p className="text-xs text-[var(--color-text-muted)] mb-3">
          Account: {accountName}
        </p>
      )}

      <div className="space-y-1.5">
        {lastSuccess && (
          <div className="flex items-center gap-1.5">
            <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
            <span className="text-xs text-[var(--color-text-secondary)]">
              Last success: {new Date(lastSuccess).toLocaleDateString()}
            </span>
          </div>
        )}
        {lastError && (
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3 w-3 text-red-500 shrink-0" />
            <span className="text-xs text-[var(--color-text-danger)] truncate" title={lastError}>
              Last error: {lastError.slice(0, 60)}...
            </span>
          </div>
        )}
        {!lastSuccess && !lastError && (
          <p className="text-xs text-[var(--color-text-muted)]">No publishing activity yet</p>
        )}
      </div>
    </div>
  )
}
