'use client'

import { ChevronUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { SectionCard } from '../controls'
import type { Lang } from '../i18n'
import type { ProfileFormState } from '../types'

const SUGGESTED_AR = [
  'تصميم UI',
  'تصميم UX',
  'Figma',
  'React',
  'Next.js',
  'إدارة المحتوى',
  'التسويق الرقمي',
  'تصوير',
  'مونتاج',
  'كتابة',
]

const SUGGESTED_EN = [
  'UI Design',
  'UX Design',
  'Figma',
  'React',
  'Next.js',
  'Content Strategy',
  'Digital Marketing',
  'Photography',
  'Video Editing',
  'Copywriting',
]

export function SkillsStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'
  const skills = state.skills[lang] ?? []

  const setSkills = (next: string[]) =>
    setState((s) => ({ ...s, skills: { ...s.skills, [lang]: next } }))

  const update = (idx: number, value: string) =>
    setSkills(skills.map((sk, i) => (i === idx ? value : sk)))

  const add = (raw: string) => {
    const value = raw.trim()
    if (!value) return
    if (skills.includes(value)) return
    setSkills([...skills, value])
  }

  const addEmpty = () => setSkills([...skills, ''])

  const remove = (idx: number) => setSkills(skills.filter((_, i) => i !== idx))

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= skills.length) return
    const next = [...skills]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setSkills(next)
  }

  const SUGGESTED = lang === 'en' ? SUGGESTED_EN : SUGGESTED_AR

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{isEn ? 'Skills' : 'المهارات (Skills)'}</h4>
        <button
          type="button"
          onClick={addEmpty}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add skill' : 'إضافة مهارة'}
        </button>
      </div>

      {skills.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          {isEn ? 'No skills yet. Add your skills to show them on the profile.' : 'لا توجد مهارات بعد. أضف مهاراتك ليعرضها البروفايل.'}
        </p>
      )}

      <div className="space-y-3">
        {skills.map((skill, idx) => (
          <SectionCard key={idx}>
            <div className="flex items-center gap-2">
              <Input
                value={skill}
                onChange={(e) => update(idx, e.target.value)}
                onBlur={() => {
                  if (!skill.trim()) remove(idx)
                }}
                placeholder={isEn ? 'Skill name' : 'اسم المهارة'}
                className="flex-1"
              />
              <div className="flex shrink-0 flex-col gap-1">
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
                  disabled={idx === skills.length - 1}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأسفل"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  aria-label="حذف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>

      {SUGGESTED.filter((s) => !skills.includes(s)).length > 0 && (
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">{isEn ? 'Suggestions:' : 'اقتراحات:'}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTED.filter((s) => !skills.includes(s)).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="rounded-full border border-dashed border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
