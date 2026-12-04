'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, Loader2, Plus, X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { getBestTimes, getPublishSlots, setPublishSlots, type PublishSlot } from '@/lib/actions/slots'

const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

export function PublishSlotsCard({ workspaceId, canEdit }: { workspaceId: string; canEdit: boolean }) {
  const { t, lang } = useI18n()
  const days = lang === 'ar' ? DAYS_AR : DAYS_EN
  const [slots, setSlots] = useState<PublishSlot[] | null>(null)
  const [day, setDay] = useState(1)
  const [time, setTime] = useState('10:00')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [best, setBest] = useState<Awaited<ReturnType<typeof getBestTimes>> | null>(null)
  const [bestBusy, setBestBusy] = useState(false)

  useEffect(() => {
    let live = true
    getPublishSlots(workspaceId).then((r) => { if (live) setSlots(r.slots) }).catch(() => { if (live) setSlots([]) })
    return () => { live = false }
  }, [workspaceId])

  const save = async (next: PublishSlot[]) => {
    setBusy(true)
    setErr('')
    try {
      const r = await setPublishSlots(workspaceId, next)
      setSlots(r.slots)
    } catch (e) {
      setErr(e instanceof Error && e.message && !/^An error occurred/i.test(e.message) ? e.message : t('That did not work. Try again.'))
    }
    setBusy(false)
  }

  const loadBest = async () => {
    setBestBusy(true)
    setErr('')
    try {
      setBest(await getBestTimes(workspaceId, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'))
    } catch {
      setErr(t('That did not work. Try again.'))
    }
    setBestBusy(false)
  }
  const addHour = (hour: number) => {
    if (!slots) return
    const tm = `${String(hour).padStart(2, '0')}:00`
    if (slots.some((s) => s.day === day && s.time === tm)) return
    void save([...slots, { day, time: tm }])
  }

  const add = () => {
    if (!slots || !/^\d\d:\d\d$/.test(time)) return
    if (slots.some((s) => s.day === day && s.time === time)) return
    void save([...slots, { day, time }])
  }

  return (
    <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5" data-qa="publish-slots">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"><CalendarClock className="h-5 w-5" /></span>
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Publishing slots')}</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('Set the days and times you usually post. When you schedule a post, pick the next free slot in one tap.')}</p>
        </div>
      </div>

      {slots === null ? (
        <Loader2 className="mt-4 h-5 w-5 animate-spin text-[var(--color-text-muted)]" />
      ) : (
        <>
          <ul className="mt-4 flex flex-wrap gap-2" data-qa="slot-list">
            {slots.length === 0 && <li className="text-sm text-[var(--color-text-muted)]">{t('No slots yet.')}</li>}
            {slots.map((s) => (
              <li key={`${s.day}-${s.time}`} className="flex h-8 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] ps-3 pe-1.5 text-xs font-medium text-[var(--color-text-primary)]">
                <span dir="ltr">{days[s.day]} {s.time}</span>
                {canEdit && (
                  <button type="button" disabled={busy} aria-label={t('Remove slot')} onClick={() => void save(slots.filter((x) => !(x.day === s.day && x.time === s.time)))} className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-border)] disabled:opacity-50">
                    <X className="h-3 w-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canEdit && (
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <label className="text-xs text-[var(--color-text-secondary)]">
                {t('Day')}
                <select value={day} onChange={(e) => setDay(Number(e.target.value))} className="mt-1 block h-10 cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-sm text-[var(--color-text-primary)]">
                  {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
              </label>
              <label className="text-xs text-[var(--color-text-secondary)]">
                {t('Time')}
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1 block h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-sm text-[var(--color-text-primary)]" />
              </label>
              <button type="button" onClick={add} disabled={busy || !time || slots.length >= 21} className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" data-qa="slot-add">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{t('Add slot')}
              </button>
            </div>
          )}
        </>
      )}
      {canEdit && slots !== null && (
        <div className="mt-5 border-t border-[var(--color-border)] pt-4" data-qa="best-times">
          <button type="button" onClick={() => void loadBest()} disabled={bestBusy} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="best-times-load">
            {bestBusy && <Loader2 className="h-4 w-4 animate-spin" />}{t('Suggest the best times')}
          </button>
          {best && best.channels.length === 0 && <p className="mt-3 text-xs text-[var(--color-text-secondary)]">{t('No suggestions yet. Connect a channel and post a few times, then try again.')}</p>}
          {best && best.channels.map((c) => (
            <div key={c.platform} className="mt-3">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">{c.platform.charAt(0).toUpperCase() + c.platform.slice(1)}{c.source === 'none' ? '' : c.source === 'audience_activity' ? ` · ${t('based on when your followers are online')}` : ` · ${t('based on how your past posts did')}`}</p>
              {c.hours.length === 0 ? <p className="text-xs text-[var(--color-text-muted)]">{t('Not enough data for this channel yet.')}</p> : (
                <div className="mt-1 flex flex-wrap gap-2">
                  {c.hours.map((h) => (
                    <button key={h} type="button" disabled={busy} onClick={() => addHour(h)} className="h-8 cursor-pointer rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 text-xs font-semibold text-[var(--color-primary)] disabled:opacity-50" dir="ltr" data-qa="best-time-chip">+ {days[day]} {String(h).padStart(2, '0')}:00</button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {best && best.channels.length > 0 && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Tap an hour to add it as a slot on the day chosen above.')}</p>}
        </div>
      )}
      {err && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{err}</p>}
    </section>
  )
}
