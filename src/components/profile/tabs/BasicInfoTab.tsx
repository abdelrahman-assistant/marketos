'use client'

import { useRef, useState } from 'react'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { useToast } from '@/components/ui/Toast'
import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import { FREE_CONTACT_LINK_LIMIT } from '@/lib/portfolio'

const inputClass =
  'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]'
const labelClass = 'mb-1 block text-sm font-medium text-[var(--color-text-secondary)]'

export function BasicInfoTab({
  state,
  update,
  isPro,
}: {
  state: ProfileFormState
  update: (patch: Partial<ProfileFormState>) => void
  isPro: boolean
}) {
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const addSkill = (raw: string) => {
    const value = raw.trim()
    if (!value || state.skills.includes(value)) return
    update({ skills: [...state.skills, value] })
  }
  const removeSkill = (s: string) => update({ skills: state.skills.filter((x) => x !== s) })

  const addContact = () => {
    if (!isPro && state.contactLinks.length >= FREE_CONTACT_LINK_LIMIT) return
    update({ contactLinks: [...state.contactLinks, { label: '', url: '' }] })
  }
  const updateContact = (i: number, patch: Partial<{ label: string; url: string }>) => {
    update({ contactLinks: state.contactLinks.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) })
  }
  const removeContact = (i: number) => update({ contactLinks: state.contactLinks.filter((_, idx) => idx !== i) })

  const handleAvatar = async (file: File) => {
    setUploading(true)
    try {
      const res = await uploadToCloudinary(file)
      update({ avatarUrl: res.url })
    } catch {
      toast('error', '❌ تعذّر رفع الصورة')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <label className={labelClass}>الاسم المعروض</label>
        <input className={inputClass} value={state.displayName} onChange={(e) => update({ displayName: e.target.value })} />
      </div>

      <div>
        <label className={labelClass}>اسم المستخدم</label>
        <input className={inputClass} value={state.username} onChange={(e) => update({ username: e.target.value })} />
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">portfoliohub.com/u/{state.username}</p>
      </div>

      <div>
        <label className={labelClass}>نبذة تعريفية</label>
        <textarea
          className={`${inputClass} min-h-[100px] resize-y`}
          maxLength={500}
          value={state.bio}
          onChange={(e) => update({ bio: e.target.value })}
        />
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">{state.bio.length}/500</p>
      </div>

      <div>
        <label className={labelClass}>الصورة الرمزية</label>
        <div className="flex items-center gap-3">
          {state.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.avatarUrl} alt="avatar" className="h-14 w-14 rounded-full object-cover" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
              لا
            </div>
          )}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]"
          >
            {uploading ? 'جارٍ الرفع…' : 'رفع صورة'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleAvatar(e.target.files[0])} />
        </div>
      </div>

      <div>
        <label className={labelClass}>المهارات</label>
        <input
          className={inputClass}
          placeholder="اكتب مهارة واضغط Enter"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addSkill((e.target as HTMLInputElement).value)
              ;(e.target as HTMLInputElement).value = ''
            }
          }}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {state.skills.map((s) => (
            <button
              key={s}
              onClick={() => removeSkill(s)}
              className="rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-xs text-[var(--color-text-primary)] hover:bg-[var(--color-danger)]/20"
            >
              {s} ✕
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className={labelClass}>روابط التواصل</label>
          <span className="text-xs text-[var(--color-text-muted)]">
            {isPro ? 'غير محدود' : `${state.contactLinks.length}/${FREE_CONTACT_LINK_LIMIT}`}
          </span>
        </div>
        <div className="space-y-2">
          {state.contactLinks.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input className={inputClass} placeholder="الاسم" value={c.label} onChange={(e) => updateContact(i, { label: e.target.value })} />
              <input className={inputClass} placeholder="https://" value={c.url} onChange={(e) => updateContact(i, { url: e.target.value })} />
              <button onClick={() => removeContact(i)} className="px-2 text-[var(--color-danger)]">
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addContact}
          disabled={!isPro && state.contactLinks.length >= FREE_CONTACT_LINK_LIMIT}
          className="mt-2 text-sm font-medium text-[var(--color-primary)] disabled:opacity-50"
        >
          + إضافة رابط
        </button>
        {!isPro && state.contactLinks.length >= FREE_CONTACT_LINK_LIMIT && (
          <p className="mt-1 text-xs text-[var(--color-warning)]">وصلت للحد المجاني — ترقية للـ Pro لإضافة أكثر</p>
        )}
      </div>
    </div>
  )
}
