'use client'

import { SectionCard } from '../standalone/controls'
import type { ProfileFormState } from '../standalone/types'

type TemplateId = 'classic-dark' | 'minimal-light' | 'arabic-pro'

const TEMPLATES: Array<{ id: TemplateId; label: string; desc: string; preview: string }> = [
  { id: 'classic-dark', label: 'Classic Dark', desc: 'داكن وعصري', preview: '/u/preview/classic-dark' },
  { id: 'minimal-light', label: 'Minimal Light', desc: 'نظيف وبسيط', preview: '/u/preview/minimal-light' },
  { id: 'arabic-pro', label: 'Arabic Pro', desc: 'عربي احترافي', preview: '/u/preview/arabic-pro' },
]

function Thumbnail({ id, accent }: { id: TemplateId; accent: string }) {
  if (id === 'minimal-light') {
    return (
      <div
        style={{
          width: '100%',
          height: '100px',
          borderRadius: '8px',
          overflow: 'hidden',
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          paddingTop: '14px',
        }}
      >
        <div style={{ padding: '0 16px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: accent,
              margin: '0 auto 8px',
            }}
          />
          <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '4px', width: '70%', margin: '0 auto 6px' }} />
          <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '4px', width: '50%', margin: '0 auto 12px' }} />
        </div>
        <div style={{ display: 'flex', gap: '6px', padding: '0 12px' }}>
          <div style={{ flex: 1, height: '20px', background: '#f8fafc', borderRadius: '4px' }} />
          <div style={{ flex: 1, height: '20px', background: '#f8fafc', borderRadius: '4px' }} />
          <div style={{ flex: 1, height: '20px', background: '#f8fafc', borderRadius: '4px' }} />
        </div>
      </div>
    )
  }

  if (id === 'arabic-pro') {
    return (
      <div
        style={{
          width: '100%',
          height: '100px',
          borderRadius: '8px',
          overflow: 'hidden',
          background: '#ffffff',
          border: '1px solid #e5e7eb',
        }}
      >
        <div style={{ height: '18px', background: accent }} />
        <div style={{ display: 'flex', padding: '12px', gap: '10px' }}>
          <div style={{ flex: 1, paddingRight: '8px', borderRight: `3px solid ${accent}` }}>
            <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '4px', width: '80%', marginBottom: '6px' }} />
            <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '4px', width: '60%' }} />
          </div>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              background: accent,
              flexShrink: 0,
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100px',
        borderRadius: '8px',
        overflow: 'hidden',
        background: '#111827',
        padding: '14px 16px',
      }}
    >
      <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#6366f1', margin: '0 auto 8px' }} />
      <div style={{ height: '8px', background: '#374151', borderRadius: '4px', width: '70%', margin: '0 auto 6px' }} />
      <div style={{ height: '6px', background: '#1f2937', borderRadius: '4px', width: '50%', margin: '0 auto 12px' }} />
      <div style={{ display: 'flex', gap: '6px' }}>
        <div style={{ flex: 1, height: '20px', background: '#1f2937', borderRadius: '4px' }} />
        <div style={{ flex: 1, height: '20px', background: '#1f2937', borderRadius: '4px' }} />
      </div>
    </div>
  )
}

export function AppearanceStep({
  state,
  setState,
  isPro,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  isPro: boolean
  lang?: 'ar' | 'en'
}) {
  const isEn = lang === 'en'
  const appearance = state.appearance as
    | {
        template?: string
        accent?: string
        accentColor?: string
        colorMode?: 'light' | 'dark'
        bgColor?: string
        textColor?: string
        cardColor?: string
        defaultLanguage?: 'ar' | 'en'
        publicTheme?: 'light' | 'dark'
      }
    | null
  const currentTemplate = appearance?.template ?? 'classic-dark'
  const accentColor = appearance?.accentColor ?? appearance?.accent ?? '#6366f1'
  const colorMode = appearance?.colorMode ?? 'dark'
  const defaultLanguage = appearance?.defaultLanguage ?? 'ar'
  const publicTheme = appearance?.publicTheme ?? 'dark'

  const select = (id: TemplateId) => {
    setState((prev) => ({
      ...prev,
      appearance: { ...(prev.appearance ?? {}), template: id },
    }))
  }

  return (
    <div className="space-y-4">
      <SectionCard title={isEn ? 'Template' : 'القالب'}>
        <p className="mb-4 text-sm text-[var(--color-text-secondary)]">
          {isEn
            ? 'Choose the profile template that presents your data differently from others.'
            : 'اختر قالب البروفايل الذي يعرض بياناتك بشكل مختلف عن الآخرين.'}
        </p>
        <div>
          {TEMPLATES.map((t) => {
            const selected = currentTemplate === t.id
            return (
              <div
                key={t.id}
                onClick={() => select(t.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  border: `2px solid ${selected ? accentColor : '#374151'}`,
                  borderLeft: selected ? `4px solid ${accentColor}` : '2px solid #374151',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  background: selected ? 'rgba(99,102,241,0.1)' : 'transparent',
                  marginBottom: '10px',
                }}
              >
                <div
                  style={{
                    width: '120px',
                    height: '80px',
                    flexShrink: 0,
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <Thumbnail id={t.id} accent={accentColor} />
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 'bold', color: '#f9fafb', marginBottom: '4px' }}>{t.label}</p>
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '6px' }}>{t.desc}</p>
                  <a
                    href={`/u/preview/${t.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    style={{ fontSize: '0.75rem', color: accentColor, textDecoration: 'underline' }}
                  >
                    معاينة ↗
                  </a>
                </div>
              </div>
            )
          })}
        </div>

        {/* Color Controls */}
        <div style={{ marginTop: '24px', borderTop: '1px solid #374151', paddingTop: '20px' }}>
          <p style={{ fontWeight: 'bold', color: '#f9fafb', marginBottom: '16px' }}>🎨 تخصيص الألوان</p>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
              وضع العرض
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      appearance: { ...(prev.appearance ?? {}), colorMode: mode },
                    }))
                  }
                  style={{
                    padding: '6px 20px',
                    borderRadius: '8px',
                    border: `2px solid ${colorMode === mode ? accentColor : '#374151'}`,
                    background: colorMode === mode ? 'rgba(99,102,241,0.15)' : 'transparent',
                    color: '#f9fafb',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  {mode === 'light' ? '☀️ فاتح' : '🌙 داكن'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
              اللون الرئيسي (Accent)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="color"
                value={appearance?.accentColor ?? appearance?.accent ?? '#6366f1'}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    appearance: {
                      ...(prev.appearance ?? {}),
                      accentColor: e.target.value,
                      accent: e.target.value,
                    },
                  }))
                }
                style={{ width: '48px', height: '36px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
              />
              <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                {appearance?.accentColor ?? appearance?.accent ?? '#6366f1'}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
              لون الخلفية
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="color"
                value={appearance?.bgColor ?? (colorMode === 'light' ? '#ffffff' : '#111827')}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    appearance: { ...(prev.appearance ?? {}), bgColor: e.target.value },
                  }))
                }
                style={{ width: '48px', height: '36px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
              />
              <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                {appearance?.bgColor ?? (colorMode === 'light' ? '#ffffff' : '#111827')}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
              لون النص
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="color"
                value={appearance?.textColor ?? (colorMode === 'light' ? '#1f2937' : '#e5e7eb')}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    appearance: { ...(prev.appearance ?? {}), textColor: e.target.value },
                  }))
                }
                style={{ width: '48px', height: '36px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
              />
              <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                {appearance?.textColor ?? (colorMode === 'light' ? '#1f2937' : '#e5e7eb')}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
              لون الكروت
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="color"
                value={appearance?.cardColor ?? (colorMode === 'light' ? '#f8fafc' : '#1f2937')}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    appearance: { ...(prev.appearance ?? {}), cardColor: e.target.value },
                  }))
                }
                style={{ width: '48px', height: '36px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
              />
              <span style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
                {appearance?.cardColor ?? (colorMode === 'light' ? '#f8fafc' : '#1f2937')}
              </span>
            </div>
          </div>

          <button
            onClick={() =>
              setState((prev) => ({
                ...prev,
                appearance: {
                  ...(prev.appearance ?? {}),
                  accentColor: '#6366f1',
                  accent: '#6366f1',
                  bgColor: undefined,
                  textColor: undefined,
                  cardColor: undefined,
                  colorMode: 'dark',
                },
              }))
            }
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #374151',
              background: 'transparent',
              color: '#9ca3af',
              cursor: 'pointer',
              fontSize: '0.85rem',
              marginTop: '8px',
            }}
          >
            {isEn ? '↺ Reset colors' : '↺ إعادة تعيين الألوان'}
          </button>
        </div>
      </SectionCard>

      <SectionCard title={isEn ? 'Default Language & Theme' : 'اللغة الافتراضية والوضع'}>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
            {isEn ? 'Default language (public profile)' : 'اللغة الافتراضية (الصفحة العامة)'}
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['ar', 'en'] as const).map((l) => (
              <button
                key={l}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    appearance: { ...(prev.appearance ?? {}), defaultLanguage: l },
                  }))
                }
                style={{
                  padding: '6px 20px',
                  borderRadius: '8px',
                  border: `2px solid ${defaultLanguage === l ? accentColor : '#374151'}`,
                  background: defaultLanguage === l ? 'rgba(99,102,241,0.15)' : 'transparent',
                  color: '#f9fafb',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
              >
                {l === 'ar' ? (isEn ? 'Arabic (عربي)' : 'العربية') : 'English'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label style={{ color: '#9ca3af', fontSize: '0.85rem', display: 'block', marginBottom: '8px' }}>
            {isEn ? 'Public theme' : 'وضع العرض العام'}
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    appearance: { ...(prev.appearance ?? {}), publicTheme: t },
                  }))
                }
                style={{
                  padding: '6px 20px',
                  borderRadius: '8px',
                  border: `2px solid ${publicTheme === t ? accentColor : '#374151'}`,
                  background: publicTheme === t ? 'rgba(99,102,241,0.15)' : 'transparent',
                  color: '#f9fafb',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
              >
                {t === 'light' ? `${isEn ? 'Light' : 'فاتح'} ☀️` : `${isEn ? 'Dark' : 'داكن'} 🌙`}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
