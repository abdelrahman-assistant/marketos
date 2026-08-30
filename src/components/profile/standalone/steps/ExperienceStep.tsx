'use client'

import { ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard } from '../controls'
import type { ProfileFormState, ProfileExperience } from '../types'

export function ExperienceStep({
  state,
  setState,
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
}) {
  const experience = state.experience

  const setExperience = (next: ProfileExperience[]) => setState((s) => ({ ...s, experience: next }))

  const update = (id: string, patch: Partial<ProfileExperience>) =>
    setExperience(experience.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const add = () =>
    setExperience([
      ...experience,
      { id: crypto.randomUUID(), jobTitle: '', company: '', location: '', startDate: '', endDate: '', current: false, description: '' },
    ])

  const remove = (id: string) => setExperience(experience.filter((e) => e.id !== id))

  const move = (id: string, dir: -1 | 1) => {
    const idx = experience.findIndex((e) => e.id === id)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= experience.length) return
    const next = [...experience]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setExperience(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">الخبرات المهنية</h4>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          إضافة خبرة
        </button>
      </div>

      {experience.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          لا توجد خبرات مضافة بعد. أضف أول خبرة مهنية لك.
        </p>
      )}

      {experience.map((exp) => (
        <SectionCard key={exp.id}>
          <div className="flex items-start justify-between gap-2">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Input label="المسمى الوظيفي" value={exp.jobTitle} onChange={(e) => update(exp.id, { jobTitle: e.target.value })} placeholder="مثال: Content Strategist" />
              <Input label="الشركة" value={exp.company} onChange={(e) => update(exp.id, { company: e.target.value })} placeholder="مثال: ABC Agency" />
              <Input label="الموقع" value={exp.location} onChange={(e) => update(exp.id, { location: e.target.value })} placeholder="مثال: القاهرة، مصر" />
              <Input label="من" value={exp.startDate} onChange={(e) => update(exp.id, { startDate: e.target.value })} placeholder="2024-01" />
              <Input
                label="إلى"
                value={exp.current ? '' : exp.endDate}
                disabled={exp.current}
                onChange={(e) => update(exp.id, { endDate: e.target.value })}
                placeholder="2025-06"
              />
            </div>
            <div className="mt-1 flex shrink-0 flex-col gap-1">
              <button
                type="button"
                onClick={() => move(exp.id, -1)}
                disabled={experience[0]?.id === exp.id}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                aria-label="تحريك لأعلى"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(exp.id, 1)}
                disabled={experience[experience.length - 1]?.id === exp.id}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                aria-label="تحريك لأسفل"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(exp.id)}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                aria-label="حذف الخبرة"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={exp.current}
              onChange={(e) => update(exp.id, { current: e.target.checked })}
              className="h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
            />
            أعمل هنا حالياً
          </label>

          <div className="mt-3">
            <TextArea
              label="الوصف"
              value={exp.description}
              onChange={(e) => update(exp.id, { description: e.target.value })}
              placeholder="نبذة عن إنجازاتك في هذه الوظيفة..."
            />
          </div>
        </SectionCard>
      ))}
    </div>
  )
}