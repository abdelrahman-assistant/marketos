'use client'

import { useRef, useState } from 'react'
import { useI18n } from '@/components/I18nProvider'
import { fmtDuration } from './useMediaInfo'

/** Pick the frame used as the video cover. The value is milliseconds from the start. */
export function CoverPicker({ url, valueMs, duration, disabled, onChange }: { url: string; valueMs?: number; duration?: number; disabled?: boolean; onChange: (ms: number | null) => void }) {
  const { t } = useI18n()
  const ref = useRef<HTMLVideoElement>(null)
  const [d, setD] = useState(duration ?? 0)
  const sec = (valueMs ?? 0) / 1000
  return (
    <div className="sm:col-span-2" data-qa="cover-picker">
      <span className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Cover frame')}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <video ref={ref} src={url} muted playsInline preload="metadata" onLoadedMetadata={(e) => { setD(e.currentTarget.duration); e.currentTarget.currentTime = sec }} className="h-40 w-28 shrink-0 rounded-xl bg-black object-cover" />
        <div className="min-w-0 flex-1">
          <input type="range" min={0} max={Math.max(0.1, d)} step={0.1} value={Math.min(sec, d || sec)} disabled={disabled || !d} onChange={(e) => { const s = Number(e.target.value); if (ref.current) ref.current.currentTime = s; onChange(Math.round(s * 1000)) }} className="w-full accent-[var(--color-primary)]" dir="ltr" data-qa="cover-range" />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--color-text-muted)]" dir="ltr"><span>{fmtDuration(sec) || '0:00'}</span><span>{fmtDuration(d)}</span></div>
          {valueMs ? <button type="button" onClick={() => { if (ref.current) ref.current.currentTime = 0; onChange(null) }} disabled={disabled} className="mt-1 cursor-pointer text-xs font-medium text-[var(--color-primary)]">{t('Use the default frame')}</button> : <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{t('Drag to choose the cover. If you do not, the platform picks one.')}</p>}
        </div>
      </div>
    </div>
  )
}
