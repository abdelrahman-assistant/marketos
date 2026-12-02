'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  User,
  CreditCard,
  Check,
  CheckCircle,
  Upload,
  Lock,
  Sun,
  Moon,
  Laptop,
  Sparkles,
  XCircle,
  Plug,
  Bell,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { usePushSetup } from '@/lib/hooks/useFCM'
import {
  updateAccountPersonalInfo,
  changeAccountPassword,
} from '@/lib/actions/settings'
import { resendVerificationEmail } from '@/lib/actions/resend-verification'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/billing'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import { SubscribeWhatsAppButton } from '@/components/SubscribeWhatsAppButton'
import ConnectedAppsPanel from './ConnectedAppsPanel'
import type { SubscriptionSettings } from '@/lib/subscription-settings-defaults'
import { SUBSCRIPTION_SETTINGS_DEFAULTS } from '@/lib/subscription-settings-defaults'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Subscription } from '@/types'

export interface UserAccountData {
  id: string
  email: string
  displayName: string
  avatarUrl: string
  emailVerified: boolean
}

export interface UsageStatsData {
  workspacesUsed: number
  postsThisMonth: number
}

interface SettingsClientProps {
  current: CurrentPlanInfo
  subscription: Subscription | null
  user: UserAccountData
  usageStats: UsageStatsData
  subscriptionSettings?: SubscriptionSettings
  userName?: string
  userEmail?: string
}

function EmailVerificationCard({ emailVerified }: { emailVerified: boolean }) {
  const { t, dir } = useI18n()
  const { toast } = useToast()
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [cooldown])

  const handleResend = async () => {
    if (sending || cooldown > 0) return
    setSending(true)
    try {
      const res = await resendVerificationEmail()
      if (res?.error) {
        toast('error', res.error)
      } else {
        setSent(true)
        setCooldown(60)
        toast('success', t('✅ اتبعت! تحقق من بريدك الوارد.'))
      }
    } catch {
      toast('error', t('حصل خطأ، حاول تاني'))
    } finally {
      setSending(false)
    }
  }

  return (
    <Card
      className={`p-4 sm:p-5 ${
        emailVerified
          ? 'border-[var(--color-success)]/25 bg-[var(--color-success)]/5'
          : 'border-amber-500/30 bg-amber-500/5'
      }`}
    >
      <div dir={dir} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
            {t('تأكيد البريد الإلكتروني')}
          </h2>
          {emailVerified ? (
            <p className="mt-1 text-sm text-[var(--color-success)]">{t('بريدك الإلكتروني متأكد')}</p>
          ) : (
            <p className="mt-1 text-sm text-[var(--color-warning)]">{t('بريدك الإلكتروني لسه متأكدش')}</p>
          )}
        </div>
        {!emailVerified && (
          <Button
            variant="secondary"
            onClick={handleResend}
            disabled={sending || cooldown > 0}
            className="shrink-0"
          >
            {sent
              ? t('✅ اتبعت! تحقق من بريدك الوارد.')
              : sending
                ? t('جاري الإرسال...')
                : cooldown > 0
                  ? t('إرسال رابط التأكيد مرة أخرى ({n})', {n: cooldown})
                  : t('إرسال رابط التأكيد مرة أخرى')}
          </Button>
        )}
      </div>
    </Card>
  )
}

function PushNotificationsCard() {
  const { t, dir } = useI18n()
  const { toast } = useToast()
  const { supported, permission, enabled, busy, enable, disable } = usePushSetup()

  const onEnable = async () => {
    const r = await enable()
    if (r === 'ok') toast('success', t('Push notifications are on for this device.'))
    else if (r === 'denied') toast('error', t('Notifications are blocked. Allow them in your browser settings, then try again.'))
    else toast('error', t('Could not turn on push notifications. Try again.'))
  }

  return (
    <Card className="p-5 sm:p-6">
      <div dir={dir} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--color-text-primary)]" />
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Push notifications')}</h2>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('Get publishing results, channel pass reminders and subscription updates on this device, even when MarketOS is closed.')}
          </p>
          {supported === false && (
            <p className="mt-2 text-xs text-[var(--color-warning)]">{t('This browser does not support push notifications.')}</p>
          )}
          {supported && permission === 'denied' && (
            <p className="mt-2 text-xs text-[var(--color-warning)]">{t('Notifications are blocked in your browser settings for this site.')}</p>
          )}
        </div>
        {supported && permission !== 'denied' && (
          enabled ? (
            <Button variant="secondary" onClick={disable} loading={busy} className="shrink-0">
              {t('Turn off on this device')}
            </Button>
          ) : (
            <Button variant="primary" onClick={onEnable} loading={busy} className="shrink-0">
              {t('Turn on notifications')}
            </Button>
          )
        )}
      </div>
    </Card>
  )
}

type TabId = 'account' | 'plan' | 'apps'

const tabs: { id: TabId; label: string; icon: typeof User }[] = [
  { id: 'account', label: 'الحساب', icon: User },
  { id: 'plan', label: 'الباقة والاشتراك', icon: CreditCard },
  { id: 'apps', label: 'تطبيقات الذكاء الاصطناعي', icon: Plug },
]

export default function SettingsClient({
  current,
  subscription,
  user,
  usageStats,
  subscriptionSettings,
  userName,
  userEmail,
}: SettingsClientProps) {
  const { t, lang, setLang, dir } = useI18n()
  const { toast } = useToast()
  const { theme, setTheme } = useTheme()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<TabId>('account')
  // Hydration guard: next-themes resolves `theme` on the client (localStorage),
  // which can differ from SSR (defaultTheme="light"). Render with the server
  // value until mounted so hydration output matches exactly.
  const [mounted, setMounted] = useState(false)
   
  useEffect(() => {
    // Hydration guard: set mounted once so theme renders only client-side (avoids SSR/CSR mismatch).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])
  const activeTheme = mounted ? theme : 'light'

  // Plan & Billing: monthly/annual toggle — static initial value so
  // server and client render identically.
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly')
  const subSettings = subscriptionSettings ?? SUBSCRIPTION_SETTINGS_DEFAULTS

  // Account Tab - Personal Info State
  const [displayName, setDisplayName] = useState(user.displayName)
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl)
  const [savingPersonal, setSavingPersonal] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)

  // Account Tab - Security State
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  // Plan & Billing Tab State
  const [cancelling, setCancelling] = useState(false)
  const [reactivating, setReactivating] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  const currentPlanName = current.plan.name.toLowerCase()

  // Handler: Update Personal Info
  const handleSavePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!displayName.trim()) {
      toast('error', t('Full name is required'))
      return
    }

    setSavingPersonal(true)
    const r = await updateAccountPersonalInfo({
      displayName: displayName.trim(),
      avatarUrl: avatarUrl.trim() || null,
    })
    if (!r.ok || r.data?.error) {
      toast('error', r.ok ? r.data.error || t('Failed to update personal info') : r.error)
    } else {
      toast('success', t('Personal info updated successfully'))
      router.refresh()
    }
    setSavingPersonal(false)
  }

  // Handler: Upload Profile Photo
  const handlePhotoUpload = async (file: File | null) => {
    if (!file) return
    const error = validateFile(file, true)
    if (error) {
      toast('error', error)
      return
    }

    setUploadingPhoto(true)
    try {
      const result = await uploadToCloudinary(file, 'avatar')
      setAvatarUrl(result.url)
      // Save directly to user profile
      const res = await updateAccountPersonalInfo({
        displayName: displayName.trim() || user.displayName,
        avatarUrl: result.url,
      })
      if (res.ok && !res.data?.error) {
        toast('success', t('Profile photo uploaded'))
        router.refresh()
      } else {
        toast('error', res.ok ? res.data?.error || t('Failed to upload profile photo') : res.error)
      }
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : ''
      toast('error', reason ? `${t('Failed to upload profile photo')}: ${reason}` : t('Failed to upload profile photo'))
    } finally {
      setUploadingPhoto(false)
    }
  }

  // Handler: Change Password
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 8) {
      toast('error', t('Password must be at least 8 characters'))
      return
    }
    if (newPassword !== confirmPassword) {
      toast('error', t('Passwords do not match'))
      return
    }

    setSavingPassword(true)
    const r = await changeAccountPassword({
      currentPassword,
      newPassword,
      confirmPassword,
    })
    if (!r.ok || r.data?.error) {
      toast('error', r.ok ? r.data.error || t('Failed to change password') : r.error)
    } else {
      toast('success', t('Password changed successfully'))
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    }
    setSavingPassword(false)
  }

  // Handler: Cancel Subscription
  const handleCancel = async () => {
    setCancelling(true)
    try {
      await cancelSubscription()
      setShowCancelConfirm(false)
      toast('success', t('Subscription will cancel at period end'))
      router.refresh()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to cancel subscription'))
    } finally {
      setCancelling(false)
    }
  }

  // Handler: Reactivate Subscription
  const handleReactivate = async () => {
    setReactivating(true)
    try {
      await reactivateSubscription()
      toast('success', t('Subscription reactivated'))
      router.refresh()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to reactivate subscription'))
    } finally {
      setReactivating(false)
    }
  }

  // Usage limits come from the plan catalog (Free: 3 workspaces / 30 posts,
  // Pro: 10 workspaces / unlimited posts).
  const maxWorkspaces = current.plan.workspace_limit
  const workspacesPercent = Math.min(100, Math.round((usageStats.workspacesUsed / Math.max(1, maxWorkspaces)) * 100))

  const maxPosts = currentPlanName === 'pro' ? Infinity : current.plan.posts_per_month
  const postsPercent = maxPosts === Infinity
    ? Math.min(100, usageStats.postsThisMonth * 2)
    : Math.min(100, Math.round((usageStats.postsThisMonth / Math.max(1, maxPosts)) * 100))

  const userInitials = (displayName || user.displayName || user.email.split('@')[0] || 'U')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="w-full" dir={dir}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          {t('الإعدادات')}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {t('إدارة حسابك الشخصي وخطة اشتراكك')}
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label={t('الإعدادات')}
        className="mb-6 flex flex-wrap gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-w-[8.5rem] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2 text-[13px] font-medium transition-colors sm:px-4 sm:text-sm ${
                isActive
                  ? 'bg-[var(--color-surface)] font-semibold text-[var(--color-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t(tab.label)}</span>
            </button>
          )
        })}
      </div>

      {/* ── TAB 1: Account (NEW) ── */}
      {activeTab === 'account' && (
        <div className="space-y-4 sm:space-y-5">
          <EmailVerificationCard emailVerified={user.emailVerified} />
          {/* GROUP 1: Personal Info */}
          <Card className="p-5 sm:p-6">
            <div className="mb-1 flex items-center gap-2">
              <User className="h-4 w-4 text-[var(--color-text-primary)]" />
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                {t('Personal Info')}
              </h2>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mb-6">
              {t('Update your public profile details and avatar.')}
            </p>

            <form onSubmit={handleSavePersonalInfo} className="space-y-5">
              {/* Profile Photo */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                  {t('Profile Photo')}
                </label>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    aria-label={t('Upload')}
                    className="group relative h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-full border border-[var(--color-border)] shadow-xs transition-shadow hover:shadow-[var(--shadow-md)]"
                  >
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt={displayName} className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-[var(--color-primary)] text-lg font-bold text-white">
                        {userInitials}
                      </span>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <Upload className="h-5 w-5" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://example.com/photo.jpg"
                        className="min-w-0 flex-1 text-sm"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={uploadingPhoto}
                        onClick={() => photoInputRef.current?.click()}
                        className="shrink-0"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {t('Upload')}
                      </Button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                      {t('Enter an image URL or upload a file (JPG, PNG, WebP up to 5MB).')}
                    </p>
                  </div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                  />
                </div>
              </div>

              {/* Full Name + Email side by side on desktop */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {t('Full Name')}
                  </label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t('Your name')}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {t('Email Address')}
                  </label>
                  <Input
                    value={user.email}
                    readOnly
                    disabled
                    className="bg-[var(--color-surface-secondary)] cursor-not-allowed opacity-80"
                  />
                  <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                    {t('Email address is linked to your authentication account and cannot be changed.')}
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t border-[var(--color-border)] pt-4">
                <Button type="submit" variant="primary" loading={savingPersonal}>
                  {t('Save Personal Info')}
                </Button>
              </div>
            </form>
          </Card>

          {/* GROUP 2: Security */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-1">
              <Lock className="h-4 w-4 text-[var(--color-text-primary)]" />
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                {t('Security')}
              </h2>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mb-6">
              {t('Change password to keep your account safe.')}
            </p>

            <form onSubmit={handleSavePassword} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('Current Password')}
                </label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('New Password')}
                </label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('Confirm Password')}
                </label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
              </div>
              </div>

              <div className="flex justify-end border-t border-[var(--color-border)] pt-4">
                <Button type="submit" variant="primary" loading={savingPassword}>
                  {t('Save Password')}
                </Button>
              </div>
            </form>
          </Card>

          {/* GROUP 3: Preferences */}
          <Card className="p-5 sm:p-6">
            <div className="mb-1 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--color-text-primary)]" />
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                {t('Preferences')}
              </h2>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mb-6">
              {t('Customize your language and visual appearance.')}
            </p>

            <div className="grid sm:grid-cols-2 gap-6">
              {/* Language Dropdown */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                  {t('Language')}
                </label>
                <select
                  value={lang}
                  onChange={(e) => {
                    setLang(e.target.value as 'en' | 'ar')
                    router.refresh()
                  }}
                  className="w-full h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none cursor-pointer"
                >
                  <option value="en">English (US)</option>
                  <option value="ar">{t('العربية (Arabic)')}</option>
                </select>
              </div>

              {/* Theme Toggle */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                  {t('Theme')}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center gap-1.5 h-10 rounded-[var(--radius-md)] border text-xs font-semibold transition-colors cursor-pointer ${
                      activeTheme === 'light'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>{t('Light')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center gap-1.5 h-10 rounded-[var(--radius-md)] border text-xs font-semibold transition-colors cursor-pointer ${
                      activeTheme === 'dark'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    <span>{t('Dark')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme('system')}
                    className={`flex items-center justify-center gap-1.5 h-10 rounded-[var(--radius-md)] border text-xs font-semibold transition-colors cursor-pointer ${
                      activeTheme === 'system'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <Laptop className="h-3.5 w-3.5" />
                    <span>{t('System')}</span>
                  </button>
                </div>
              </div>
            </div>
          </Card>

          <PushNotificationsCard />
        </div>
      )}

      {/* ── TAB 2: Plan & Billing ── */}
      {activeTab === 'plan' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Monthly / Annual toggle */}
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-1 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1" role="group" aria-label={t('دورة الفوترة')}>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                aria-pressed={billingCycle === 'monthly'}
                className={`cursor-pointer rounded-[var(--radius-full)] px-5 py-2 text-sm font-medium transition-all ${billingCycle === 'monthly' ? 'bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
              >
                {t('شهري')}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                aria-pressed={billingCycle === 'annual'}
                className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius-full)] px-5 py-2 text-sm font-medium transition-all ${billingCycle === 'annual' ? 'bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
              >
                {t('سنوي')}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${billingCycle === 'annual' ? 'bg-white/20 text-white' : 'bg-[var(--color-success)]/10 text-[var(--color-success)]'}`}>
                  {t('وفّر {n}%', {n: subSettings.annualSavings})}
                </span>
              </button>
            </div>
          </div>

          {/* Free + Pro Plans Side-by-Side */}
          <div className="grid gap-5 sm:grid-cols-2 items-stretch">
            {/* 1. Free Plan */}
            <Card
              className={`relative flex flex-col justify-between p-5 ${
                currentPlanName === 'free' ? 'border-2 border-[var(--color-primary)]/70' : ''
              }`}
            >
              <div>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                  {t('مجاني')}
                </h3>
                <div className="mt-2 mb-4">
                  <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                    {t('0 ج.م')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>3</strong> {t('ورك سبيس')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('مشاركة برابط مباشر')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>30</strong> {t('محتوى/شهر')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('عضو واحد')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('الـ API وموافقات العملاء مضمّنة')}</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled
                >
                  {currentPlanName === 'free' ? t('باقتك الحالية') : t('مجاني')}
                </Button>
              </div>
            </Card>

            {/* 2. Pro Plan (Highlighted) */}
            <Card className="relative flex flex-col justify-between p-5 border-2 border-[var(--color-primary)] shadow-md">
              {/* Most Popular Badge */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-primary)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                {t('الأكثر شعبية')}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    {t('برو')}
                  </h3>
                </div>
                <div className="mt-2 mb-1">
                  <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                    {billingCycle === 'monthly'
                      ? t('{price} ج.م/شهر', {price: subSettings.monthlyPrice})
                      : t('{price} ج.م/سنة', {price: subSettings.annualPrice})}
                  </span>
                </div>
                {billingCycle === 'annual' && (
                  <span className="inline-flex w-fit items-center rounded-full bg-[var(--color-success)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-success)]">
                    {t('وفّر {n}%', {n: subSettings.annualSavings})}
                  </span>
                )}

                <ul className="mt-4 space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>10</strong> {t('ورك سبيس')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('إحصائيات متقدمة')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('محتوى غير محدود')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>10</strong> {t('أعضاء')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('الـ API وموافقات العملاء مضمّنة')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span>{t('سعر ثابت بالجنيه، من غير رسوم لكل عضو')}</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                {currentPlanName === 'pro' ? (
                  <Button variant="secondary" className="w-full" disabled>
                    {t('باقتك الحالية')}
                  </Button>
                ) : (
                  <div>
                    <SubscribeWhatsAppButton
                      billingCycle={billingCycle}
                      isLoggedIn={true}
                      whatsappNumber={subSettings.whatsappNumber}
                      monthlyPrice={subSettings.monthlyPrice}
                      annualPrice={subSettings.annualPrice}
                      annualSavings={subSettings.annualSavings}
                      userName={userName}
                      userEmail={userEmail}
                      label={t('اشترك الآن عبر واتساب ←')}
                    />
                    <p className="mt-2 text-center text-xs text-[var(--color-text-muted)]">
                      {t('سنتواصل معك خلال 24 ساعة لتفعيل اشتراكك')}
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Current Usage Stats (Progress Bars) */}
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-5">
              {t('الاستخدام الحالي')}
            </h3>

            <div className="space-y-5">
              {/* Workspaces progress */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {t('ورك سبيس مستخدمة')}
                  </span>
                  <span className="text-[var(--color-text-muted)]">
                    {usageStats.workspacesUsed} / {maxWorkspaces === Infinity ? t('Unlimited') : maxWorkspaces}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] transition-all duration-300"
                    style={{ width: `${workspacesPercent}%` }}
                  />
                </div>
              </div>

              {/* Posts this month progress */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {t('محتوى هذا الشهر')}
                  </span>
                  <span className="text-[var(--color-text-muted)]">
                    {usageStats.postsThisMonth} / {maxPosts === Infinity ? t('Unlimited') : maxPosts}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-primary)] transition-all duration-300"
                    style={{ width: `${postsPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Subscription Status & Management (if active) */}
          {subscription && currentPlanName !== 'free' && (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">
                    {t('Subscription Status')}
                  </h4>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    {subscription.status === 'canceled'
                      ? t('Your subscription has been canceled and will expire at the end of the billing period.')
                      : t('Your monthly subscription is active.')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {subscription.status === 'active' && (
                    showCancelConfirm ? (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowCancelConfirm(false)}
                        >
                          {t('Keep Plan')}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          loading={cancelling}
                          onClick={handleCancel}
                        >
                          <XCircle className="h-4 w-4" />
                          {t('Confirm Cancel')}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCancelConfirm(true)}
                        className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        {t('Cancel Subscription')}
                      </Button>
                    )
                  )}

                  {subscription.status === 'canceled' && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={reactivating}
                      onClick={handleReactivate}
                    >
                      <CheckCircle className="h-4 w-4" />
                      {t('Reactivate Subscription')}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'apps' && <ConnectedAppsPanel />}

    </div>
  )
}
