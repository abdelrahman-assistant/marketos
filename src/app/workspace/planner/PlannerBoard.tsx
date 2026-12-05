'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, CalendarX2, FileText, Target } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { useToast } from '@/components/ui/Toast'
import { setMonthlyQuota, type PlannerOverview, type PlannerClient } from '@/lib/actions/planner'

function shiftMonth(m: string, delta: number) {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function QuotaEditor({ client }: { client: PlannerClient }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const router = useRouter()
  const [val, setVal] = useState(client.quota ? String(client.quota) : '')
  const [busy, setBusy] = useState(false)
  if (!client.can_edit) return null
  const save = async () => {
    const n = val.trim() === '' ? null : Number(val)
    if (n !== null && (!Number.isInteger(n) || n < 1)) { toast('error', t('اكتب رقم صحيح أكبر من صفر')); return }
    setBusy(true)
    const r = await setMonthlyQuota(client.id, n)
    setBusy(false)
    if (r.ok) { toast('success', t('تم حفظ الحصة الشهرية')); router.refresh() } else toast('error', r.error)
  }
  return (
    <div className="flex items-center gap-2">
      <input
        inputMode="numeric"
        value={val}
        onChange={(e) => setVal(e.target.value.replace(/\D/g, ''))}
        placeholder={t('الحصة')}
        aria-label={t('الحصة الشهرية')}
        data-testid="quota-input"
        className="h-8 w-20 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 text-sm tabular-nums text-[var(--color-text-primary)] focus:outline-none"
      />
      <button onClick={save} disabled={busy} data-testid="quota-save" className="h-8 cursor-pointer rounded-lg bg-[var(--color-primary)] px-3 text-xs font-medium text-white disabled:opacity-50">
        {t('حفظ')}
      </button>
    </div>
  )
}

export function PlannerBoard({ data }: { data: PlannerOverview }) {
  const { t, lang } = useI18n()
  const monthLabel = new Date(`${data.month}-01T00:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const sorted = [...data.clients].sort((a, b) => Number(b.alerts.some((x) => ['behind', 'empty_week', 'gap'].includes(x))) - Number(a.alerts.some((x) => ['behind', 'empty_week', 'gap'].includes(x))))

  return (
    <div className="space-y-6" data-testid="planner-board">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('مخطط العملاء')}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('الحصة الشهرية لكل عميل وتنبيهات الفجوات')}</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          <Link href={`/workspace/planner?month=${shiftMonth(data.month, -1)}`} aria-label={t('الشهر السابق')} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--color-surface-secondary)]"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Link>
          <span className="min-w-32 text-center text-sm font-semibold text-[var(--color-text-primary)]">{monthLabel}</span>
          <Link href={`/workspace/planner?month=${shiftMonth(data.month, 1)}`} aria-label={t('الشهر التالي')} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--color-surface-secondary)]"><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [t('العملاء'), data.totals.clients],
          [t('إجمالي الحصص'), data.totals.quota],
          [t('منشورات مخططة'), data.totals.planned],
          [t('عملاء محتاجين انتباه'), data.totals.with_alerts],
        ].map(([l, v]) => (
          <div key={String(l)} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">{l}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--color-text-primary)]">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sorted.map((c) => {
          const pct = c.quota ? Math.min(100, Math.round((c.planned / c.quota) * 100)) : 0
          const expectedPct = c.quota && c.expected_by_today !== null ? Math.min(100, Math.round((c.expected_by_today / c.quota) * 100)) : null
          const behind = c.alerts.includes('behind')
          return (
            <div key={c.id} data-testid="planner-client" className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/workspace/${c.id}/calendar`} className="min-w-0 truncate text-base font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]">{c.name}</Link>
                <span className="shrink-0 text-sm tabular-nums text-[var(--color-text-secondary)]">
                  {c.planned}{c.quota ? ` / ${c.quota}` : ''}
                </span>
              </div>
              {c.quota ? (
                <div className="mt-3">
                  <div className="relative h-2 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
                    <div className={`h-full rounded-full ${behind ? 'bg-amber-500' : 'bg-[var(--color-primary)]'}`} style={{ width: `${pct}%` }} />
                    {expectedPct !== null && <div className="absolute inset-y-0 w-0.5 bg-[var(--color-text-muted)]" style={{ insetInlineStart: `${expectedPct}%` }} title={t('المفروض لحد النهارده')} />}
                  </div>
                </div>
              ) : (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]"><Target className="h-3.5 w-3.5" />{t('لسه مفيش حصة شهرية لعميل ده')}</p>
              )}
              <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                {`${t('مجدول')} ${c.scheduled} · ${t('تم النشر')} ${c.published} · ${t('مسودات')} ${c.drafts}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.alerts.includes('met') && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" />{t('الحصة اكتملت')}</span>}
                {behind && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400"><AlertTriangle className="h-3.5 w-3.5" />{t('متأخر عن الخطة')} ({c.expected_by_today})</span>}
                {c.alerts.includes('empty_week') && <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-medium text-red-700 dark:text-red-400"><CalendarX2 className="h-3.5 w-3.5" />{t('مفيش منشورات في الأسبوع الجاي')}</span>}
              </div>
              {c.gaps.length > 0 && data.is_current_month && (
                <ul className="mt-2 space-y-0.5 text-xs text-[var(--color-text-secondary)]">
                  {c.gaps.map((g) => <li key={g.from}>{`${t('فجوة')} ${g.days} ${t('أيام')}: ${dayLabel(g.from)} – ${dayLabel(g.to)}`}</li>)}
                </ul>
              )}
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3">
                <QuotaEditor client={c} />
                <span className="flex items-center gap-2">
                  <Link
                    href={`/workspace/report/${c.id}?month=${data.month}`}
                    data-testid="report-link"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <FileText className="h-3.5 w-3.5" />{t('تقرير PDF')}
                  </Link>
                  <Link href={`/workspace/${c.id}/calendar`} className="text-xs font-medium text-[var(--color-primary)] hover:underline">{t('افتح التقويم')}</Link>
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
