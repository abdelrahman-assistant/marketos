'use client'

import { ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard } from '../controls'
import type { Lang } from '../i18n'
import type { ProfileFormState, ProfileEducation } from '../types'

export function EducationStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'
  const education = state.education

  const setEducation = (next: ProfileEducation[]) => setState((s) => ({ ...s, education: next }))

  const update = (id: string, patch: Partial<ProfileEducation>) =>
    setEducation(education.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const updateLocal = (
    id: string,
    field: 'degree' | 'institution' | 'fieldOfStudy' | 'location' | 'description',
    value: string,
  ) =>
    setEducation(education.map((e) => (e.id === id ? { ...e, [field]: { ...e[field], [lang]: value } } : e)))

  const add = () =>
    setEducation([
      ...education,
      { id: crypto.randomUUID(), degree: { ar: '', en: '' }, institution: { ar: '', en: '' }, fieldOfStudy: { ar: '', en: '' }, location: { ar: '', en: '' }, startDate: '', endDate: '', current: false, description: { ar: '', en: '' } },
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
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{isEn ? 'Education' : 'التعليم'}</h4>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add qualification' : 'إضافة مؤهل'}
        </button>
      </div>

      {education.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          {isEn ? 'No qualifications added yet. Add your first qualification.' : 'لا توجد مؤهلات تعليمية مضافة بعد. أضف أول مؤهل لك.'}
        </p>
      )}

      {education.map((edu) => (
        <SectionCard key={edu.id}>
          <div className="flex items-start justify-between gap-2">
            <div className="grid flex-1 gap-3 grid-cols-1">
              <Input label={isEn ? 'Degree' : 'الدرجة العلمية'} value={edu.degree?.[lang] ?? ''} onChange={(e) => updateLocal(edu.id, 'degree', e.target.value)} placeholder={isEn ? 'e.g. Bachelor' : 'بكالوريوس'} />
              <Input label={isEn ? 'Institution' : 'المؤسسة'} value={edu.institution?.[lang] ?? ''} onChange={(e) => updateLocal(edu.id, 'institution', e.target.value)} placeholder={isEn ? 'e.g. Cairo University' : 'جامعة القاهرة'} />
              <Input label={isEn ? 'Field of study' : 'التخصص'} value={edu.fieldOfStudy?.[lang] ?? ''} onChange={(e) => updateLocal(edu.id, 'fieldOfStudy', e.target.value)} placeholder={isEn ? 'e.g. Business Administration' : 'إدارة الأعمال'} />
              <Input label={isEn ? 'Location' : 'الموقع'} value={edu.location?.[lang] ?? ''} onChange={(e) => updateLocal(edu.id, 'location', e.target.value)} placeholder={isEn ? 'e.g. Cairo, Egypt' : 'مثال: القاهرة، مصر'} />
              <Input label={isEn ? 'From' : 'من'} value={edu.startDate} onChange={(e) => update(edu.id, { startDate: e.target.value })} placeholder="2020-09" />
              <Input
                label={isEn ? 'To' : 'إلى'}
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
            {isEn ? 'I currently study here' : 'أدرس حالياً'}
          </label>

          <div className="mt-3">
            <TextArea
              label={isEn ? 'Description' : 'الوصف'}
              value={edu.description?.[lang] ?? ''}
              onChange={(e) => updateLocal(edu.id, 'description', e.target.value)}
              placeholder={isEn ? 'Major, achievements, or notes...' : 'تخصص، إنجازات، أو ملاحظات...'}
            />
          </div>
        </SectionCard>
      ))}
    </div>
  )
}