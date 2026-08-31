'use client'

import { ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard, inputClass } from '../controls'
import { STAT_ICONS } from '../stats'
import type { Lang } from '../i18n'
import type { ProfileFormState } from '../types'
import type { StatItem } from '@/lib/portfolio'

export function AboutStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'

  const setBio = (value: string) => setState((s) => ({ ...s, bio: { ...s.bio, [lang]: value } }))

  const stats = state.appearance?.stats ?? []

  const setStats = (next: StatItem[]) =>
    setState((s) => ({ ...s, appearance: { ...(s.appearance ?? {}), stats: next } }))

  const update = (idx: number, patch: Partial<StatItem>) =>
    setStats(stats.map((st, i) => (i === idx ? { ...st, ...patch } : st)))

  const add = () => setStats([...stats, { number: '', label: '', icon: 'users' }])

  const remove = (idx: number) => setStats(stats.filter((_, i) => i !== idx))

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= stats.length) return
    const next = [...stats]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setStats(next)
  }

  return (
    <div className="space-y-4">
      <SectionCard title={isEn ? 'About Me' : 'نبذة عني'}>
        <TextArea
          label={isEn ? 'About you' : 'وصف عنك'}
          value={state.bio[lang]}
          onChange={(e) => setBio(e.target.value)}
          placeholder={isEn ? 'Write a detailed bio shown next to the stats...' : 'اكتب نبذة تعريفية مفصّلة تظهر بجانب الإحصائيات...'}
          dir={isEn ? 'ltr' : 'rtl'}
        />
      </SectionCard>

      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{isEn ? 'Stats' : 'الإحصائيات (Stats)'}</h4>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add stat' : 'إضافة إحصائية'}
        </button>
      </div>

      {stats.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          {isEn ? 'No stats yet. Add your numbers and achievements (e.g. 5+ years of experience).' : 'لا توجد إحصائيات بعد. أضف أرقامك وإنجازاتك (مثل 5+ سنوات خبرة).'}
        </p>
      )}

      <div className="space-y-3">
        {stats.map((st, idx) => (
          <SectionCard key={idx}>
            <div className="flex items-start gap-2">
              <div className="grid flex-1 gap-3 sm:grid-cols-[120px_1fr_160px]">
                <Input
                  label="الرقم"
                  value={st.number}
                  onChange={(e) => update(idx, { number: e.target.value })}
                  placeholder="5+"
                />
                <Input
                  label="الوصف"
                  value={st.label}
                  onChange={(e) => update(idx, { label: e.target.value })}
                  placeholder="سنوات خبرة"
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[var(--color-text-secondary)]">الأيقونة</label>
                  <select
                    value={st.icon ?? 'users'}
                    onChange={(e) => update(idx, { icon: e.target.value })}
                    className={inputClass}
                  >
                    {STAT_ICONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-7 flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأعلى"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === stats.length - 1}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأسفل"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  aria-label="حذف الإحصائية"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  )
}
