'use client'

import { CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'
import type { ChannelCheck } from '@/lib/publish-check'
import type { Content } from '@/types'

export function PrePublishCheck({ checks, active, onPick }: { checks: ChannelCheck[]; active: string; onPick: (p: string) => void }) {
  const { t } = useI18n()
  if (checks.length === 0) return null
  const bad = checks.filter((c) => !c.ready).length
  return (
    <section data-qa="prepublish-check" className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
      <h2 className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
        <span>{t('Pre-publish check')}</span>
      </h2>
      <p className={`mb-3 text-xs ${bad ? 'text-amber-500' : 'text-emerald-500'}`}>{bad ? t('Fix the channels marked Needs attention, or remove them, before publishing.') : t('All selected channels are ready.')}</p>
      <ul className="space-y-2">
        {checks.map((c) => {
          const brand = PLATFORM_BRANDS[c.platform as Content['platform']]
          return (
            <li key={c.platform}>
              <button type="button" onClick={() => onPick(c.platform)} data-qa={`check-${c.platform}`} className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-start transition-colors ${active === c.platform ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary)]/5' : 'border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)]/50'}`}>
                <PlatformTile platform={c.platform as Content['platform']} className="mt-0.5 h-5 w-5 shrink-0 rounded-[5px]" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">{brand?.label ?? c.platform}</span>
                    <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.ready ? 'bg-emerald-500/12 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                      {c.ready ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                      {c.ready ? t('Ready') : t('Needs attention')}
                    </span>
                  </span>
                  {c.issues.map((x, i) => (
                    <span key={i} className={`mt-1 block text-xs ${x.level === 'error' ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-secondary)]'}`}>{t(x.text)}{x.n ? ` ${x.n.toLocaleString()}` : ''}</span>
                  ))}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
