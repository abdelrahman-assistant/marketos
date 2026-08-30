'use client'

import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard } from '../controls'
import { SOCIAL_FIELDS, EMAIL_LABEL, getSocialLink, setSocialLink } from '../social'
import type { ProfileFormState } from '../types'

export function HeroStep({
  state,
  setState,
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
}) {
  const set = (key: keyof ProfileFormState, value: string) => setState((s) => ({ ...s, [key]: value }))

  const setSocial = (label: string, value: string) =>
    setState((s) => ({ ...s, contactLinks: setSocialLink(s.contactLinks, label, value) }))

  const email = getSocialLink(state.contactLinks, EMAIL_LABEL).replace(/^mailto:/i, '')

  const rawUsername = state.username.trim()
  const effectiveSlug = rawUsername
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
  const usernameError =
    rawUsername && effectiveSlug.length < 3
      ? 'اسم المستخدم يجب أن يحتوي 3-30 حرفًا لاتينيًا (أحرف وأرقام و -).'
      : ''

  return (
    <div className="space-y-4">
      <SectionCard title="الهيرو (الصفحة الرئيسية)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="الاسم الكامل"
            value={state.displayName}
            onChange={(e) => set('displayName', e.target.value)}
            placeholder="مثال: محمد عبد الرحمن"
          />
          <Input
            label="المسمى الوظيفي"
            value={state.professionalTitle}
            onChange={(e) => set('professionalTitle', e.target.value)}
            placeholder="مصمم تجربة مستخدم"
          />
          <Input
            label="اسم المستخدم (رابط البروفايل)"
            value={state.username}
            onChange={(e) => set('username', e.target.value)}
            placeholder="mohamed"
            dir="ltr"
            error={usernameError}
          />
          {rawUsername && !usernameError && (
            <p className="text-xs text-[var(--color-text-muted)] sm:col-span-2" dir="ltr">
              الرابط العام: /u/{effectiveSlug}
            </p>
          )}
          <Input
            label="الموقع"
            value={state.location}
            onChange={(e) => set('location', e.target.value)}
            placeholder="القاهرة، مصر"
          />
          <Input
            label="رابط الصورة الرمزية"
            value={state.avatarUrl}
            onChange={(e) => set('avatarUrl', e.target.value)}
            placeholder="https://..."
            dir="ltr"
            className="sm:col-span-2"
          />
        </div>
        <div className="mt-4">
          <TextArea
            label="وصف مختصر"
            value={state.bio}
            onChange={(e) => set('bio', e.target.value)}
            placeholder="اكتب وصفًا مختصرًا يظهر في أعلى البروفايل..."
          />
        </div>
      </SectionCard>

      <SectionCard title="روابط التواصل الاجتماعي">
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              value={getSocialLink(state.contactLinks, field.label)}
              onChange={(e) => setSocial(field.label, e.target.value)}
              placeholder={field.placeholder}
              dir="ltr"
            />
          ))}
          <Input
            label="البريد الإلكتروني (زر التواصل)"
            value={email}
            onChange={(e) => setSocial(EMAIL_LABEL, e.target.value)}
            placeholder="you@example.com"
            dir="ltr"
            className="sm:col-span-2"
          />
        </div>
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          تظهر هذه الروابط كبطاقات اجتماعية في الهيرو، وزر «تواصل معي» يستخدم البريد الإلكتروني.
        </p>
      </SectionCard>
    </div>
  )
}
