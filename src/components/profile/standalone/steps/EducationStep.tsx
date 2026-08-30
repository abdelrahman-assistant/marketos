'use client'

import { ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard } from '../controls'
import type { ProfileFormState, ProfileEducation } from '../types'

export function EducationStep({
  state,
  setState,
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
}) {
  const education = state.education

  const setEducation = (next: ProfileEducation[]) => setState((s) => ({ ...s, education: next }))

  const update = (id: string, patch: Partial<ProfileEducation>) =>
    setEducation(education.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const add = () =>
    setEducation([
      ...education,
      { id: crypto.randomUUID(), degree: '', institution: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', current: false, description: '' },
    ])

  const remove = (id: string) => setEducation(education.filter((e) => e.id !== id))

  const move = (id: string, dir: -1 | 1) => {
    const idx = education.findIndex((e) => e.id === id)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= education.length) return
    const next = [...education]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setEducation(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">التعليم</h4>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          إضافة مؤهل
        </button>
      </div>

      {education.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          لا توجد مؤهلات تعليمية مضافة بعد. أضف أول مؤهل لك.
        </p>
      )}

      {education.map((edu) => (
        <SectionCard key={edu.id}>
          <div className="flex items-start justify-between gap-2">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Input label="الدرجة العلمية" value={edu.degree} onChange={(e) => update(edu.id, { degree: e.target.value })} placeholder="بكالوريوس" />
              <Input label="المؤسسة" value={edu.institution} onChange={(e) => update(edu.id, { institution: e.target.value })} placeholder="جامعة القاهرة" />
              <Input label="التخصص" value={edu.fieldOfStudy} onChange={(e) => update(edu.id, { fieldOfStudy: e.target.value })} placeholder="إدارة الأعمال" />
              <Input label="الموقع" value={edu.location} onChange={(e) => update(edu.id, { location: e.target.value })} placeholder="مثال: القاهرة، مصر" />
              <Input label="من" value={edu.startDate} onChange={(e) => update(edu.id, { startDate: e.target.value })} placeholder="2020-09" />
              <Input
                label="إلى"
                value={edu.current ? '' : edu.endDate}
                disabled={edu.current}
                onChange={(e) => update(edu.id, { endDate: e.target.value })}
                placeholder="2024-06"
              />
            </div>
            <div className="mt-1 flex shrink-0 flex-col gap-1">
              <button
                type="button"
                onClick={() => move(edu.id, -1)}
                disabled={education[0]?.id === edu.id}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                aria-label="تحريك لأعلى"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(edu.id, 1)}
                disabled={education[education.length - 1]?.id === edu.id}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                aria-label="تحريك لأسفل"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(edu.id)}
                className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                aria-label="حذف المؤهل"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-sm text-[var(--color-text-secondary)]">
            <input
              type="checkbox"
              checked={edu.current}
              onChange={(e) => update(edu.id, { current: e.target.checked })}
              className="h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
            />
            أدرس حالياً
          </label>

          <div className="mt-3">
            <TextArea
              label="الوصف"
              value={edu.description}
              onChange={(e) => update(edu.id, { description: e.target.value })}
              placeholder="تخصص، إنجازات، أو ملاحظات..."
            />
          </div>
        </SectionCard>
      ))}
    </div>
  )
}