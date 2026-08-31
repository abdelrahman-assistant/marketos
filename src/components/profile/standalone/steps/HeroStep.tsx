'use client'

import { Input } from '@/components/ui/Input'
import { TextArea, SectionCard } from '../controls'
import { ImageUpload } from '../ImageUpload'
import { SOCIAL_FIELDS, EMAIL_LABEL, getSocialLink, setSocialLink } from '../social'
import type { Lang } from '../i18n'
import type { ProfileFormState } from '../types'

export function HeroStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'

  const setLocal = (key: 'displayName' | 'professionalTitle' | 'location' | 'bio', value: string) =>
    setState((s) => ({ ...s, [key]: { ...s[key], [lang]: value } }))

  const set = (key: 'username' | 'avatarUrl', value: string) => setState((s) => ({ ...s, [key]: value }))

  const setSocial = (label: string, value: string) =>
    setState((s) => ({ ...s, contactLinks: setSocialLink(s.contactLinks, label, value) }))

  const email = getSocialLink(state.contactLinks, EMAIL_LABEL).replace(/^mailto:/i, '')

  const rawUsername = state.username.trim()
  const effectiveSlug = rawUsername
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
  const usernameError = rawUsername && effectiveSlug.length < 3
    ? isEn
      ? 'Username must contain 3-30 Latin characters (letters, numbers and -).'
      : 'اسم المستخدم يجب أن يحتوي 3-30 حرفًا لاتينيًا (أحرف وأرقام و -).'
    : ''

  return (
    <div className="space-y-4">
      <SectionCard title={isEn ? 'Basic Information' : 'المعلومات الأساسية'}>
        <div className="grid gap-4 grid-cols-1">
          <Input
            label={isEn ? 'Full Name' : 'الاسم الكامل'}
            value={state.displayName[lang]}
            onChange={(e) => setLocal('displayName', e.target.value)}
            placeholder={isEn ? 'e.g. Ahmed Mohamed' : 'مثال: محمد عبد الرحمن'}
            dir={isEn ? 'ltr' : 'rtl'}
          />
          <Input
            label={isEn ? 'Professional Title' : 'المسمى الوظيفي'}
            value={state.professionalTitle[lang]}
            onChange={(e) => setLocal('professionalTitle', e.target.value)}
            placeholder={isEn ? 'e.g. Content Writer' : 'مصمم تجربة مستخدم'}
            dir={isEn ? 'ltr' : 'rtl'}
          />
          <Input
            label={isEn ? 'Username (Profile URL)' : 'اسم المستخدم (رابط البروفايل)'}
            value={state.username}
            onChange={(e) => set('username', e.target.value)}
            placeholder="mohamed"
            dir="ltr"
            error={usernameError}
          />
          {rawUsername && !usernameError && (
            <p className="text-xs text-[var(--color-text-muted)]" dir="ltr">
              {isEn ? 'Public URL: ' : 'الرابط العام: '}/u/{effectiveSlug}
            </p>
          )}
          <Input
            label={isEn ? 'Location' : 'الموقع'}
            value={state.location[lang]}
            onChange={(e) => setLocal('location', e.target.value)}
            placeholder={isEn ? 'e.g. Cairo, Egypt' : 'القاهرة، مصر'}
            dir={isEn ? 'ltr' : 'rtl'}
          />
        </div>
      </SectionCard>

      <SectionCard title={isEn ? 'Profile Image' : 'الصورة الشخصية'}>
        <ImageUpload value={state.avatarUrl} onChange={(url) => set('avatarUrl', url)} aspect="square" />
      </SectionCard>

      <SectionCard title={isEn ? 'About' : 'نبذة'}>
        <TextArea
          label={isEn ? 'Short Bio' : 'وصف مختصر'}
          value={state.bio[lang]}
          onChange={(e) => setLocal('bio', e.target.value)}
          placeholder={isEn ? 'Write a short bio shown at the top of your profile...' : 'اكتب وصفًا مختصرًا يظهر في أعلى البروفايل...'}
          dir={isEn ? 'ltr' : 'rtl'}
        />
      </SectionCard>

      <SectionCard title={isEn ? 'Social Links' : 'روابط التواصل الاجتماعي'}>
        <div className="grid gap-4 grid-cols-1">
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
            label={isEn ? 'Email (Contact button)' : 'البريد الإلكتروني (زر التواصل)'}
            value={email}
            onChange={(e) => setSocial(EMAIL_LABEL, e.target.value)}
            placeholder="you@example.com"
            dir="ltr"
          />
        </div>
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          {isEn
            ? 'These links appear as social cards in the hero; the "Contact me" button uses the email.'
            : 'تظهر هذه الروابط كبطاقات اجتماعية في الهيرو، وزر «تواصل معي» يستخدم البريد الإلكتروني.'}
        </p>
      </SectionCard>
    </div>
  )
}
