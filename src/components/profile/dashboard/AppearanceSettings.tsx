'use client'

import { useState } from 'react'
import {
  User,
  Building2,
  Check,
  Loader2,
  Copy,
  ExternalLink,
  Lock,
  Palette,
  Sun,
  Moon,
  Languages,
  Shield,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import type { ProfileView } from '@/lib/portfolio'

interface AppearanceSettingsProps {
  profile: ProfileView
}

const COLOR_PRESETS = [
  { name: 'إنديجو حديث', hex: '#6366f1' },
  { name: 'زمردي حيوي', hex: '#10b981' },
  { name: 'أزرق سماوي', hex: '#0284c7' },
  { name: 'بنفسجي إبداعي', hex: '#8b5cf6' },
  { name: 'كهرماني دافئ', hex: '#f59e0b' },
  { name: 'وردي قرمزي', hex: '#f43f5e' },
  { name: 'كربوني داكن', hex: '#272729' },
]

export function AppearanceSettings({ profile }: AppearanceSettingsProps) {
  const { toast } = useToast()
  const appearance = (profile.appearance ?? {}) as Record<string, unknown>

  const [username, setUsername] = useState(profile.username)
  const [accentColor, setAccentColor] = useState((appearance.accentColor as string) || (appearance.accent as string) || '#6366f1')
  const [publicTheme, setPublicTheme] = useState<'light' | 'dark'>((appearance.publicTheme as 'light' | 'dark') ?? 'dark')
  const [defaultLanguage, setDefaultLanguage] = useState<'ar' | 'en'>((appearance.defaultLanguage as 'ar' | 'en') ?? 'ar')
  const [profileType, setProfileType] = useState<'individual' | 'company'>((appearance.profileType as 'individual' | 'company') ?? 'individual')
  const [isPublic, setIsPublic] = useState<boolean>(appearance.isPublic !== false)
  const [password, setPassword] = useState('')

  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  // Type Switch Confirmation
  const [showTypeConfirm, setShowTypeConfirm] = useState(false)
  const [pendingType, setPendingType] = useState<'individual' | 'company' | null>(null)
  const [switchingType, setSwitchingType] = useState(false)

  const handleCopyLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://marketos.app'
    await navigator.clipboard.writeText(`${origin}/u/${username}`)
    setCopied(true)
    toast('success', 'تم نسخ رابط الملف التعريفي')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        username: username.toLowerCase().trim(),
        appearance: {
          ...appearance,
          accentColor,
          accent: accentColor,
          publicTheme,
          defaultLanguage,
          profileType,
          isPublic,
        },
      }

      if (password) {
        payload.password = password
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        toast('success', 'تم حفظ وتحديث إعدادات المظهر بنجاح')
        setPassword('')
      } else {
        toast('error', 'تعذر حفظ الإعدادات')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء حفظ الإعدادات')
    } finally {
      setSaving(false)
    }
  }

  const handleTypeSwitchRequest = (newType: 'individual' | 'company') => {
    if (newType === profileType) return
    setPendingType(newType)
    setShowTypeConfirm(true)
  }

  const handleTypeSwitchConfirm = async () => {
    if (!pendingType) return
    setSwitchingType(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appearance: {
            ...appearance,
            accentColor,
            accent: accentColor,
            publicTheme,
            defaultLanguage,
            profileType: pendingType,
            isPublic,
          },
        }),
      })
      if (res.ok) {
        setProfileType(pendingType)
        setShowTypeConfirm(false)
        setPendingType(null)
        toast('success', 'تم تغيير نوع البروفايل بنجاح')
      } else {
        toast('error', 'فشل تغيير نوع البروفايل')
      }
    } catch {
      toast('error', 'فشل تغيير نوع البروفايل')
    } finally {
      setSwitchingType(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header */}
        <div className="border-b border-[var(--color-border)] pb-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)]">المظهر والإعدادات العامة</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            خصص هوية موقعك التعريفي، الألوان، الرابط العام، واللغات والخصوصية
          </p>
        </div>

        {/* 1. Profile Type Card */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">نوع وهوية البروفايل</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleTypeSwitchRequest('individual')}
              className={`flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 text-right transition-all ${
                profileType === 'individual'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 ring-1 ring-[var(--color-primary)]/20'
                  : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/30'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  profileType === 'individual'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                }`}
              >
                <User className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--color-text-primary)]">ملف شخصي (مستقل / فرد)</p>
                  {profileType === 'individual' && <Check className="h-4 w-4 text-[var(--color-primary)]" />}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                  مثالي للمطورين، المصممين، الكتاب، والاستشاريين لعرض الخبرات والمهارات الشخصية.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleTypeSwitchRequest('company')}
              className={`flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 text-right transition-all ${
                profileType === 'company'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 ring-1 ring-[var(--color-primary)]/20'
                  : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/30'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  profileType === 'company'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                }`}
              >
                <Building2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--color-text-primary)]">شركة / وكالة (Company)</p>
                  {profileType === 'company' && <Check className="h-4 w-4 text-[var(--color-primary)]" />}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                  مخصص للوكالات، الاستوديوهات، والشركات الناشئة مع أقسام للخدمات وفريق العمل.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Public URL & Username */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">اسم المستخدم والرابط العام</h3>
            <a
              href={`/u/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline"
            >
              <span>زيارة الرابط</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[var(--color-text-secondary)]">اسم المستخدم (Handle)</label>
            <div className="flex items-center gap-2">
              <div className="relative flex flex-1 items-center">
                <span className="absolute start-3 text-xs text-[var(--color-text-muted)]">@</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pe-3 ps-7 text-xs font-mono text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <Button size="sm" variant="secondary" type="button" onClick={handleCopyLink} className="gap-1.5 shrink-0">
                {copied ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
                نسخ الرابط
              </Button>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-2.5 text-[11px] text-[var(--color-text-muted)] dir-ltr text-right">
              marketos.app/u/<span className="font-semibold text-[var(--color-primary)]">{username || 'your-username'}</span>
            </div>
          </div>
        </div>

        {/* 3. Color Theme & Palette */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--color-primary)]" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">لون السمة والتركيز (Accent Color)</h3>
          </div>

          {/* Presets */}
          <div>
            <label className="mb-2 block text-xs text-[var(--color-text-muted)]">اختر من لوحات الألوان المصممة:</label>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => setAccentColor(p.hex)}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all ${
                    accentColor.toLowerCase() === p.hex.toLowerCase()
                      ? 'border-[var(--color-primary)] bg-[var(--color-surface-secondary)] font-bold text-[var(--color-text-primary)] shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  <span className="h-3.5 w-3.5 rounded-full shadow-xs shrink-0" style={{ backgroundColor: p.hex }} />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Color Input */}
          <div>
            <label className="mb-1.5 block text-xs text-[var(--color-text-muted)]">أو حدد كود لون مخصص (HEX):</label>
            <div className="flex items-center gap-3">
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[var(--color-border)] shadow-xs">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="absolute -inset-2 h-14 w-14 cursor-pointer border-0 p-0"
                />
              </div>
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="max-w-[140px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-mono uppercase text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
              />
              <span className="text-xs text-[var(--color-text-muted)]">معاينة اللون المختار</span>
              <span className="h-4 w-12 rounded-full" style={{ backgroundColor: accentColor }} />
            </div>
          </div>
        </div>

        {/* 4. Default Theme & Language */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Theme */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <Sun className="h-4 w-4 text-[var(--color-warning)]" />
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">وضع العرض الافتراضي</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPublicTheme('dark')}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center transition-all ${
                  publicTheme === 'dark'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] font-bold'
                    : 'border-[var(--color-border)] bg-transparent text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/30'
                }`}
              >
                <Moon className="h-5 w-5" />
                <span className="text-xs">داكن (Dark)</span>
              </button>
              <button
                type="button"
                onClick={() => setPublicTheme('light')}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center transition-all ${
                  publicTheme === 'light'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] font-bold'
                    : 'border-[var(--color-border)] bg-transparent text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/30'
                }`}
              >
                <Sun className="h-5 w-5" />
                <span className="text-xs">فاتح (Light)</span>
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <Languages className="h-4 w-4 text-[var(--color-primary)]" />
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">اللغة والاتجاه الأساسي</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDefaultLanguage('ar')}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center transition-all ${
                  defaultLanguage === 'ar'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] font-bold'
                    : 'border-[var(--color-border)] bg-transparent text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/30'
                }`}
              >
                <span className="text-base font-bold">العربية</span>
                <span className="text-[11px] text-[var(--color-text-muted)]">من اليمين لليسار (RTL)</span>
              </button>
              <button
                type="button"
                onClick={() => setDefaultLanguage('en')}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center transition-all ${
                  defaultLanguage === 'en'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)] font-bold'
                    : 'border-[var(--color-border)] bg-transparent text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/30'
                }`}
              >
                <span className="text-base font-bold">English</span>
                <span className="text-[11px] text-[var(--color-text-muted)]">Left to Right (LTR)</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5. Privacy & Protection */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--color-primary)]" />
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">الخصوصية وأمان الصفحة</h3>
          </div>

          <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
            <div>
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">إتاحة الموقع للعامة (Public Visibility)</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">إذا تم إلغاء هذا الخيار، سيظهر الموقع رسالة غير متاح للزوار.</p>
            </div>
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 rounded-[var(--radius-sm)] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
              حماية الصفحة بكلمة مرور (اختياري)
            </label>
            <p className="mb-2 text-[11px] text-[var(--color-text-muted)]">
              اترك الحقل فارغاً إذا كنت تريد إبقاء موقعك متاحاً دون كلمة مرور.
            </p>
            <div className="relative max-w-sm">
              <Lock className="absolute start-3 top-2.5 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
              <input
                type="password"
                placeholder="أدخل كلمة مرور جديدة للقفل..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pe-3 ps-8 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end pt-2 pb-6">
          <Button onClick={handleSave} disabled={saving} className="gap-2 px-6">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            <span>حفظ وتطبيق جميع الإعدادات</span>
          </Button>
        </div>
      </div>

      {/* Type Switch Confirm Dialog */}
      <ConfirmDialog
        open={showTypeConfirm}
        onClose={() => {
          setShowTypeConfirm(false)
          setPendingType(null)
        }}
        onConfirm={handleTypeSwitchConfirm}
        title="تغيير نوع البروفايل"
        message="تغيير نوع البروفايل سيُحدّث الأقسام الافتراضية للموقع. لن يتم حذف أي من نصوصك أو مشاريعك الحالية."
        confirmLabel="تأكيد التغيير"
        variant="warning"
        loading={switchingType}
      />
    </div>
  )
}
