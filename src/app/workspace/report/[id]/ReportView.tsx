'use client'

import Link from 'next/link'
import { Printer, ArrowLeft } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { getPlatformLabel } from '@/components/PlatformSelector'
import type { MonthlyReport } from '@/lib/actions/reports'

function shift(m: string, d: number) {
  const [y, mo] = m.split('-').map(Number)
  const x = new Date(Date.UTC(y, mo - 1 + d, 1))
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}`
}

export function ReportView({ report }: { report: MonthlyReport }) {
  const { t, lang } = useI18n()
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'
  const monthLabel = new Date(`${report.month}-01T00:00:00Z`).toLocaleDateString(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const day = (iso: string) => new Date(iso).toLocaleDateString(loc, { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const c = report.workspace.color
  const pct = report.quota ? Math.min(100, Math.round((report.totals.planned / report.quota) * 100)) : null
  const kpis: Array<[string, string | number]> = [
    [t('منشورات تم نشرها'), report.totals.published],
    [t('مجدولة'), report.totals.scheduled],
    [t('إجمالي المخطط'), report.quota ? `${report.totals.planned} / ${report.quota}` : report.totals.planned],
    [t('نسبة نجاح النشر'), report.publishing.success_rate === null ? '—' : `${report.publishing.success_rate}%`],
  ]
  return (
    <div className="min-h-screen bg-[var(--color-page)] print:bg-white" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <style>{`@page{size:A4;margin:14mm}@media print{html,body{background:#fff!important;color:#111!important}.no-print{display:none!important}.rep{box-shadow:none!important;border:0!important;padding:0!important;max-width:none!important;color:#111!important}.rep *{-webkit-print-color-adjust:exact;print-color-adjust:exact}.avoid{break-inside:avoid}}`}</style>
      <div className="no-print mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4">
        <Link href="/workspace/planner" className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{t('رجوع')}</Link>
        <div className="flex items-center gap-2">
          <Link href={`?month=${shift(report.month, -1)}`} className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs">{t('الشهر السابق')}</Link>
          <Link href={`?month=${shift(report.month, 1)}`} className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs">{t('الشهر التالي')}</Link>
          <button onClick={() => window.print()} data-testid="report-print" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white" style={{ background: c }}>
            <Printer className="h-3.5 w-3.5" />{t('تحميل PDF')}
          </button>
        </div>
      </div>

      <article className="rep mx-auto max-w-3xl rounded-2xl border border-[var(--color-border)] bg-white p-8 text-[#111] shadow-lg" data-testid="report">
        <header className="flex items-center justify-between gap-4 border-b-4 pb-5" style={{ borderColor: c }}>
          <div className="flex items-center gap-3">
            {report.workspace.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={report.workspace.logo_url} alt="" className="h-12 w-12 rounded-lg object-cover" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-lg text-xl font-bold text-white" style={{ background: c }}>{report.workspace.name.slice(0, 1).toUpperCase()}</span>
            )}
            <div>
              <h1 className="text-2xl font-bold">{report.workspace.name}</h1>
              <p className="text-sm text-[#555]">{t('تقرير شهري')} · {monthLabel}</p>
            </div>
          </div>
        </header>

        <section className="avoid mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpis.map(([l, v]) => (
            <div key={l} className="rounded-xl border border-[#e5e7eb] p-3">
              <p className="text-[11px] text-[#555]">{l}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums" style={{ color: c }}>{v}</p>
            </div>
          ))}
        </section>

        {pct !== null && (
          <section className="avoid mt-5">
            <div className="mb-1 flex justify-between text-xs text-[#555]"><span>{t('الحصة الشهرية')}</span><span>{pct}%</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: c }} /></div>
          </section>
        )}

        <section className="avoid mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#f6f7f9] p-3 text-sm"><p className="text-xs text-[#555]">{t('موافقات العميل')}</p><p className="mt-1 font-semibold">{report.client_approvals.approved} {t('موافقة')} · {report.client_approvals.changes_requested} {t('طلب تعديلات')}</p></div>
          <div className="rounded-xl bg-[#f6f7f9] p-3 text-sm"><p className="text-xs text-[#555]">{t('محاولات نشر')}</p><p className="mt-1 font-semibold">{report.publishing.succeeded} {t('نجحت')} · {report.publishing.failed} {t('فشلت')}</p></div>
        </section>

        {report.results && (
          <section className="avoid mt-6" data-testid="report-results">
            <h2 className="mb-2 text-sm font-semibold">{t('نتائج القنوات')} <span className="text-xs font-normal text-[#777]">({t('أرقام لحظة فتح التقرير')})</span></h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([[t('المتابعون'), report.results.totals.followers], [t('المشاهدات'), report.results.totals.views], [t('الوصول'), report.results.totals.reach], [t('التفاعل'), report.results.totals.likes + report.results.totals.comments + report.results.totals.shares]] as const).map(([l, v]) => (
                <div key={l} className="rounded-xl border border-[#e5e7eb] p-3">
                  <p className="text-[11px] text-[#555]">{l}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums" style={{ color: c }}>{v.toLocaleString('en-US')}</p>
                </div>
              ))}
            </div>
            {report.results.accounts.length > 0 && (
              <ul className="mt-3 divide-y divide-[#eef0f3] rounded-xl border border-[#e5e7eb] text-sm" data-testid="report-accounts">
                {report.results.accounts.map((a) => (
                  <li key={a.platform} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
                    <span className="font-medium">{getPlatformLabel(a.platform)}</span>
                    <span className="text-xs tabular-nums text-[#555]" dir="ltr">
                      {(a.followers ?? 0).toLocaleString('en-US')} {t('متابع')}
                      {a.growth !== null && <span className="ms-2 font-semibold" style={{ color: a.growth >= 0 ? '#047857' : '#b42318' }}>{a.growth >= 0 ? '+' : ''}{a.growth.toLocaleString('en-US')}</span>}
                      {a.bestHours.length > 0 && <span className="ms-2">· {t('أفضل ساعات النشر')}: {a.bestHours.map((h) => `${String(h).padStart(2, '0')}:00`).join(' ')}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {report.results.topPosts.length > 0 && (
              <ul className="mt-3 divide-y divide-[#eef0f3] rounded-xl border border-[#e5e7eb] text-sm">
                {report.results.topPosts.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="min-w-0 truncate">{p.title}</span>
                    <span className="shrink-0 text-xs tabular-nums text-[#555]">{p.views.toLocaleString('en-US')} {t('مشاهدة')} · {p.likes.toLocaleString('en-US')} {t('إعجاب')} · {p.comments.toLocaleString('en-US')} {t('تعليق')}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {report.baseline.months_with_data > 0 && (
          <section className="avoid mt-6 rounded-xl border border-[#e5e7eb] p-3" data-testid="report-baseline">
            <h2 className="mb-2 text-sm font-semibold">{t('مقارنة بالمتوسط')} <span className="text-xs font-normal text-[#777]">({t('آخر')} {report.baseline.months_with_data} {t('شهور')})</span></h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                [t('إجمالي المخطط'), report.totals.planned, report.baseline.avg_planned, report.baseline.planned_delta_pct],
                [t('منشورات تم نشرها'), report.totals.published, report.baseline.avg_published, report.baseline.published_delta_pct],
              ].map(([l, cur, avg, d]) => (
                <div key={String(l)}>
                  <p className="text-xs text-[#555]">{String(l)}</p>
                  <p className="mt-0.5 font-semibold tabular-nums" dir="ltr">{String(cur)} <span className="text-xs font-normal text-[#777]">{t("مقابل")} {String(avg)}</span>{d !== null && <span className="ms-2 text-xs font-semibold" style={{ color: Number(d) >= 0 ? '#047857' : '#b42318' }}>{Number(d) >= 0 ? '+' : ''}{String(d)}%</span>}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {report.platforms.length > 0 && (
          <section className="avoid mt-6">
            <h2 className="mb-2 text-sm font-semibold">{t('حسب المنصة')}</h2>
            <div className="space-y-1.5">
              {report.platforms.map((p) => (
                <div key={p.platform} className="flex items-center gap-2 text-xs">
                  <span className="w-24 shrink-0">{getPlatformLabel(p.platform)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef0f3]"><div className="h-full rounded-full" style={{ width: `${Math.round((p.count / report.platforms[0].count) * 100)}%`, background: c }} /></div>
                  <span className="w-6 text-end tabular-nums">{p.count}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {[
          [t('المنشورات اللي اتنشرت'), report.published],
          [t('المنشورات الجاية'), report.upcoming],
        ].map(([title, rows]) => {
          const list = rows as MonthlyReport['published']
          return (
            <section key={String(title)} className="mt-6">
              <h2 className="mb-2 text-sm font-semibold">{String(title)}</h2>
              {list.length === 0 ? (
                <p className="text-xs text-[#777]">{t('مفيش منشورات')}</p>
              ) : (
                <ul className="divide-y divide-[#eceef1] rounded-xl border border-[#e5e7eb]">
                  {list.map((r, i) => (
                    <li key={i} className="avoid flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span className="min-w-0 flex-1 truncate">{r.title || t('منشور بدون عنوان')}</span>
                      <span className="shrink-0 text-[#555]">{getPlatformLabel(r.platform)}</span>
                      <span className="w-14 shrink-0 text-end tabular-nums text-[#555]">{day(r.at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}

        <footer className="mt-8 border-t border-[#e5e7eb] pt-3 text-[11px] text-[#777]">
          {t('تم إنشاء التقرير')} {new Date(report.generated_at).toLocaleDateString(loc, { dateStyle: 'medium' })}
        </footer>
      </article>
    </div>
  )
}
