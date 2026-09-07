'use client'

import { useState } from 'react'
import {
  Monitor,
  Tablet,
  Smartphone,
  RotateCw,
  ExternalLink,
  Lock,
} from 'lucide-react'

interface LivePreviewFrameProps {
  username: string
  currentSlug?: string
  accentColor?: string
  className?: string
}

type DeviceMode = 'desktop' | 'tablet' | 'mobile'

export function LivePreviewFrame({
  username,
  currentSlug,
  className = '',
}: LivePreviewFrameProps) {
  const [device, setDevice] = useState<DeviceMode>('desktop')
  const [key, setKey] = useState(0)
  const [loading, setLoading] = useState(true)

  const path = currentSlug && currentSlug !== 'home' ? `/u/${username}/${currentSlug}` : `/u/${username}`
  const iframeSrc = `${path}?preview=1&_t=${key}`

  const handleRefresh = () => {
    setLoading(true)
    setKey((prev) => prev + 1)
  }

  return (
    <div className={`flex h-full flex-col overflow-hidden border-s border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 ${className}`}>
      {/* Frame Header / Controls */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4">
        {/* Device Switcher */}
        <div className="flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-0.5">
          <button
            type="button"
            title="شاشة حاسوب"
            onClick={() => setDevice('desktop')}
            className={`flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
              device === 'desktop'
                ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="جهاز لوحي (تابلت)"
            onClick={() => setDevice('tablet')}
            className={`flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
              device === 'tablet'
                ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="هاتف ذكي"
            onClick={() => setDevice('mobile')}
            className={`flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
              device === 'mobile'
                ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Mock Browser URL Bar */}
        <div className="hidden max-w-xs flex-1 items-center gap-1.5 truncate rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-[11px] text-[var(--color-text-muted)] sm:flex mx-3">
          <Lock className="h-3 w-3 text-[var(--color-success)] shrink-0" />
          <span className="truncate dir-ltr">marketos.app{path}</span>
        </div>

        {/* Refresh & Open in Tab */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="إعادة تحميل المعاينة"
            onClick={handleRefresh}
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <a
            href={path}
            target="_blank"
            rel="noopener noreferrer"
            title="فتح الموقع في تبويب جديد"
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Frame Canvas Area */}
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4">
        <div
          className={`relative h-full transition-all duration-300 ease-out ${
            device === 'desktop'
              ? 'w-full rounded-[var(--radius-lg)] shadow-sm'
              : device === 'tablet'
              ? 'w-[768px] max-w-full rounded-2xl border-4 border-[#1e293b] shadow-xl'
              : 'w-[375px] max-w-full rounded-3xl border-8 border-[#1e293b] shadow-2xl'
          } overflow-hidden bg-white`}
        >
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--color-surface)]/80 backdrop-blur-xs">
              <div className="flex flex-col items-center gap-2">
                <RotateCw className="h-5 w-5 animate-spin text-[var(--color-primary)]" />
                <span className="text-xs text-[var(--color-text-muted)]">جاري تحميل المعاينة...</span>
              </div>
            </div>
          )}
          <iframe
            key={key}
            src={iframeSrc}
            title="Live Portfolio Preview"
            onLoad={() => setLoading(false)}
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  )
}
