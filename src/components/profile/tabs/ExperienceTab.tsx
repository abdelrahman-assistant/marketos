'use client'

import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import type { StatItem, ExperienceItem } from '@/lib/portfolio'

const inputClass =
  'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]'
const labelClass = 'mb-1 block text-sm font-medium text-[var(--color-text-secondary)]'

export function ExperienceTab({
  state,
  update,
}: {
  state: ProfileFormState
  update: (patch: Partial<ProfileFormState>) => void
}) {
  const appearance = state.appearance || {}
  const stats: StatItem[] = appearance.stats && appearance.stats.length > 0
    ? appearance.stats
    : [
        { number: '5+', label: 'Years Experience' },
        { number: '10+', label: 'Clients Managed' },
        { number: '5+', label: 'Markets Covered' },
        { number: '100+', label: 'Campaigns Launched' },
      ]

  const experiences: ExperienceItem[] = appearance.experiences && appearance.experiences.length > 0
    ? appearance.experiences
    : [
        {
          title: 'Content Creator & Media Buyer',
          company: 'Elite Marketing Agency',
          period: 'Mar 2025 – Present | Remote',
          description: 'Creating engaging content and managing media buying campaigns.',
        },
      ]

  const updateStats = (newStats: StatItem[]) => {
    update({
      appearance: {
        ...appearance,
        stats: newStats,
      },
    })
  }

  const updateExperiences = (newExp: ExperienceItem[]) => {
    update({
      appearance: {
        ...appearance,
        experiences: newExp,
      },
    })
  }

  const handleStatChange = (index: number, key: keyof StatItem, value: string) => {
    const next = stats.map((s, i) => (i === index ? { ...s, [key]: value } : s))
    updateStats(next)
  }

  const addStat = () => {
    updateStats([...stats, { number: '1+', label: 'إحصائية جديدة' }])
  }

  const removeStat = (index: number) => {
    updateStats(stats.filter((_, i) => i !== index))
  }

  const handleExpChange = (index: number, key: keyof ExperienceItem, value: string) => {
    const next = experiences.map((exp, i) => (i === index ? { ...exp, [key]: value } : exp))
    updateExperiences(next)
  }

  const addExperience = () => {
    updateExperiences([
      ...experiences,
      { title: 'المسمى الوظيفي', company: 'اسم الشركة', period: '2024 - 2025 | عن بُعد', description: 'تفاصيل وركائز العمل...' },
    ])
  }

  const removeExperience = (index: number) => {
    updateExperiences(experiences.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-6">
      {/* Stat Counter Boxes (About Me section stats) */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">أرقام وإنجازات (Stats Cards)</h3>
            <p className="text-xs text-[var(--color-text-muted)]">تظهر في قسم About Me كبطاقات إحصائية رئيسية</p>
          </div>
          <button
            onClick={addStat}
            className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
          >
            + إضافة رقم
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {stats.map((st, i) => (
            <div key={i} className="relative rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
              <button
                onClick={() => removeStat(i)}
                className="absolute top-2 left-2 text-xs text-[var(--color-danger)] hover:underline"
              >
                حذف
              </button>
              <div className="space-y-2">
                <div>
                  <label className="text-[11px] font-medium text-[var(--color-text-muted)]">الرقم (مثل: +5)</label>
                  <input
                    className={inputClass}
                    value={st.number}
                    onChange={(e) => handleStatChange(i, 'number', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--color-text-muted)]">العنوان (مثل: Years Experience)</label>
                  <input
                    className={inputClass}
                    value={st.label}
                    onChange={(e) => handleStatChange(i, 'label', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Professional Experience Section */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">الخبرات المهنية (Professional Experience)</h3>
            <p className="text-xs text-[var(--color-text-muted)]">بطاقات الوظائف والخبرات السابقة في الشركات والأجنسيات</p>
          </div>
          <button
            onClick={addExperience}
            className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
          >
            + إضافة خبرة
          </button>
        </div>

        <div className="space-y-3">
          {experiences.map((exp, i) => (
            <div key={i} className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--color-primary)]">خبرة #{i + 1}</span>
                <button onClick={() => removeExperience(i)} className="text-xs text-[var(--color-danger)]">
                  حذف
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>المسمى الوظيفي</label>
                  <input
                    className={inputClass}
                    value={exp.title}
                    onChange={(e) => handleExpChange(i, 'title', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>اسم الشركة / الأجنسي</label>
                  <input
                    className={inputClass}
                    value={exp.company}
                    onChange={(e) => handleExpChange(i, 'company', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>الفترة والمكان (مثال: Mar 2025 - Present | Remote)</label>
                <input
                  className={inputClass}
                  value={exp.period}
                  onChange={(e) => handleExpChange(i, 'period', e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>الوصف والمسؤوليات</label>
                <textarea
                  className={`${inputClass} min-h-[70px] resize-y`}
                  value={exp.description}
                  onChange={(e) => handleExpChange(i, 'description', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
