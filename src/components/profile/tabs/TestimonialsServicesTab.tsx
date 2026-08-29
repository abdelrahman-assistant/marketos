'use client'

import type { ProfileFormState } from '@/components/profile/ProfileEditor'

const labelClass = 'mb-1 block text-sm font-medium text-[var(--color-text-secondary)]'
const inputClass =
  'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]'
const cardClass = 'rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3'

function LockCard() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center">
      <span className="text-3xl">🔒</span>
      <p className="max-w-sm text-sm text-[var(--color-text-secondary)]">
        التوصيات والخدمات متاحة في Pro — أضف توصيات عملائك وخدماتك
      </p>
      <button className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">
        ترقية للـ Pro
      </button>
    </div>
  )
}

export function TestimonialsServicesTab({
  state,
  update,
  isPro,
}: {
  state: ProfileFormState
  update: (patch: Partial<ProfileFormState>) => void
  isPro: boolean
}) {
  if (!isPro) return <LockCard />

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">التوصيات</h3>
          <button
            onClick={() => update({ testimonials: [...state.testimonials, { author: '', role: '', body: '' }] })}
            className="text-sm font-medium text-[var(--color-primary)]"
          >
            + إضافة توصية
          </button>
        </div>
        <div className="space-y-2">
          {state.testimonials.map((t, i) => (
            <div key={i} className={cardClass}>
              <div className="flex gap-2">
                <input className={inputClass} placeholder="الاسم" value={t.author} onChange={(e) => update({ testimonials: state.testimonials.map((x, idx) => (idx === i ? { ...x, author: e.target.value } : x)) })} />
                <input className={inputClass} placeholder="الدور" value={t.role} onChange={(e) => update({ testimonials: state.testimonials.map((x, idx) => (idx === i ? { ...x, role: e.target.value } : x)) })} />
                <button onClick={() => update({ testimonials: state.testimonials.filter((_, idx) => idx !== i) })} className="px-2 text-[var(--color-danger)]">✕</button>
              </div>
              <textarea className={`${inputClass} mt-2 min-h-[60px] resize-y`} placeholder="نص التوصية" value={t.body} onChange={(e) => update({ testimonials: state.testimonials.map((x, idx) => (idx === i ? { ...x, body: e.target.value } : x)) })} />
            </div>
          ))}
          {state.testimonials.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">لا توجد توصيات بعد.</p>}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">الخدمات</h3>
          <button
            onClick={() => update({ services: [...state.services, { title: '', description: '', price: '' }] })}
            className="text-sm font-medium text-[var(--color-primary)]"
          >
            + إضافة خدمة
          </button>
        </div>
        <div className="space-y-2">
          {state.services.map((s, i) => (
            <div key={i} className={cardClass}>
              <div className="flex gap-2">
                <input className={inputClass} placeholder="العنوان" value={s.title} onChange={(e) => update({ services: state.services.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)) })} />
                <input className={inputClass} placeholder="السعر" value={s.price} onChange={(e) => update({ services: state.services.map((x, idx) => (idx === i ? { ...x, price: e.target.value } : x)) })} />
                <button onClick={() => update({ services: state.services.filter((_, idx) => idx !== i) })} className="px-2 text-[var(--color-danger)]">✕</button>
              </div>
              <textarea className={`${inputClass} mt-2 min-h-[60px] resize-y`} placeholder="الوصف" value={s.description} onChange={(e) => update({ services: state.services.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)) })} />
            </div>
          ))}
          {state.services.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">لا توجد خدمات بعد.</p>}
        </div>
      </section>
    </div>
  )
}
