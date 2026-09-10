'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import {
  User,
  CreditCard,
  Globe,
  Check,
  CheckCircle,
  Upload,
  Lock,
  Sun,
  Moon,
  Laptop,
  Sparkles,
  Share2,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import {
  updateAccountPersonalInfo,
  changeAccountPassword,
  joinPublishingWaitlist,
} from '@/lib/actions/settings'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/billing'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Subscription } from '@/types'

export interface UserAccountData {
  id: string
  email: string
  displayName: string
  avatarUrl: string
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
}

type TabId = 'account' | 'plan' | 'publishing'

const tabs: { id: TabId; label: string; icon: typeof User }[] = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'plan', label: 'Plan & Billing', icon: CreditCard },
  { id: 'publishing', label: 'Publishing', icon: Globe },
]

export default function SettingsClient({
  current,
  subscription,
  user,
  usageStats,
}: SettingsClientProps) {
  const { t, lang, setLang } = useI18n()
  const { toast } = useToast()
  const { theme, setTheme } = useTheme()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<TabId>('account')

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
  const [subscribing, setSubscribing] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [reactivating, setReactivating] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  // Publishing Tab - Waitlist State
  const [waitlistEmail, setWaitlistEmail] = useState(user.email)
  const [joiningWaitlist, setJoiningWaitlist] = useState(false)
  const [waitlistSuccess, setWaitlistSuccess] = useState(false)

  const currentPlanName = current.plan.name.toLowerCase()

  // Handler: Update Personal Info
  const handleSavePersonalInfo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!displayName.trim()) {
      toast('error', t('Full name is required'))
      return
    }

    setSavingPersonal(true)
    try {
      const res = await updateAccountPersonalInfo({
        displayName: displayName.trim(),
        avatarUrl: avatarUrl.trim() || null,
      })

      if (res?.error) {
        toast('error', res.error)
      } else {
        toast('success', t('Personal info updated successfully'))
        router.refresh()
      }
    } catch {
      toast('error', t('Failed to update personal info'))
    } finally {
      setSavingPersonal(false)
    }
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
      const result = await uploadToCloudinary(file)
      setAvatarUrl(result.url)
      // Save directly to user profile
      const res = await updateAccountPersonalInfo({
        displayName: displayName.trim() || user.displayName,
        avatarUrl: result.url,
      })
      if (!res?.error) {
        toast('success', t('Profile photo uploaded'))
        router.refresh()
      }
    } catch {
      toast('error', t('Failed to upload profile photo'))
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
    try {
      const res = await changeAccountPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      })

      if (res?.error) {
        toast('error', res.error)
      } else {
        toast('success', t('Password changed successfully'))
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch {
      toast('error', t('Failed to change password'))
    } finally {
      setSavingPassword(false)
    }
  }

  // Handler: Upgrade Plan
  const handleSubscribe = async (planName: string) => {
    setSubscribing(planName)
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planName, billingCycle: 'monthly' }),
      })
      const data = await res.json()
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl)
      } else {
        toast('error', data.error || t('Failed to initiate payment'))
      }
    } catch {
      toast('error', t('Failed to process payment'))
    } finally {
      setSubscribing(null)
    }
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

  // Handler: Waitlist submission
  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waitlistEmail || !waitlistEmail.includes('@')) {
      toast('error', t('Please enter a valid email address'))
      return
    }

    setJoiningWaitlist(true)
    try {
      const res = await joinPublishingWaitlist(waitlistEmail)
      if (res?.error) {
        toast('error', res.error)
      } else {
        setWaitlistSuccess(true)
        toast('success', t("You're on the list!"))
      }
    } catch {
      toast('error', t('Failed to join waitlist'))
    } finally {
      setJoiningWaitlist(false)
    }
  }

  // Calculate usage percentages
  const maxWorkspaces = currentPlanName === 'agency' ? Infinity : currentPlanName === 'pro' ? 5 : 1
  const workspacesPercent = maxWorkspaces === Infinity
    ? Math.min(100, usageStats.workspacesUsed * 10)
    : Math.min(100, Math.round((usageStats.workspacesUsed / maxWorkspaces) * 100))

  const maxPosts = currentPlanName === 'agency' || currentPlanName === 'pro' ? Infinity : 30
  const postsPercent = maxPosts === Infinity
    ? Math.min(100, usageStats.postsThisMonth * 2)
    : Math.min(100, Math.round((usageStats.postsThisMonth / maxPosts) * 100))

  const userInitials = (displayName || user.displayName || user.email.split('@')[0] || 'U')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="mx-auto w-full max-w-[860px]">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          {t('Settings')}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          {t('Manage your personal profile, subscription plans, and publishing access.')}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto mb-8 border-b border-[var(--color-border)] pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t(tab.label)}</span>
            </button>
          )
        })}
      </div>

      {/* ── TAB 1: Account (NEW) ── */}
      {activeTab === 'account' && (
        <div className="space-y-8">
          {/* GROUP 1: Personal Info */}
          <Card className="p-6">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)] mb-1">
              {t('Personal Info')}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mb-6">
              {t('Update your public profile details and avatar.')}
            </p>

            <form onSubmit={handleSavePersonalInfo} className="space-y-5">
              {/* Profile Photo */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                  {t('Profile Photo')}
                </label>
                <div className="flex items-center gap-4">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="h-16 w-16 rounded-full object-cover border border-[var(--color-border)] shadow-xs"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)] text-lg font-bold text-white shadow-xs">
                      {userInitials}
                    </div>
                  )}

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://example.com/photo.jpg"
                        className="flex-1 text-xs"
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
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      {t('Enter an image URL or upload a file (JPG, PNG, WebP up to 5MB).')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('Full Name')}
                </label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('Your name')}
                  required
                />
              </div>

              {/* Email (Read-only) */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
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

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={savingPersonal}>
                  {t('Save Personal Info')}
                </Button>
              </div>
            </form>
          </Card>

          {/* GROUP 2: Security */}
          <Card className="p-6">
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

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" loading={savingPassword}>
                  {t('Save Password')}
                </Button>
              </div>
            </form>
          </Card>

          {/* GROUP 3: Preferences */}
          <Card className="p-6">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)] mb-1">
              {t('Preferences')}
            </h2>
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
                  <option value="ar">العربية (Arabic)</option>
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
                      theme === 'light'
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
                      theme === 'dark'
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
                      theme === 'system'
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
        </div>
      )}

      {/* ── TAB 2: Plan & Billing (REDESIGN) ── */}
      {activeTab === 'plan' && (
        <div className="space-y-8">
          {/* 3 Plan Cards Side-by-Side */}
          <div className="grid gap-5 sm:grid-cols-3 items-stretch">
            {/* 1. Free Plan */}
            <Card
              className={`relative flex flex-col justify-between p-5 ${
                currentPlanName === 'free' ? 'border-2 border-[var(--color-primary)]/70' : ''
              }`}
            >
              <div>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                  {t('Free')}
                </h3>
                <div className="mt-2 mb-4">
                  <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                    0 EGP
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] ms-1">
                    / {t('month')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>1</strong> {t('Workspace')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>30</strong> {t('Posts/month')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>1</strong> {t('Portfolio')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>1</strong> {t('Team member')}</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                <Button
                  variant="secondary"
                  className="w-full"
                  disabled
                >
                  {currentPlanName === 'free' ? t('Current Plan') : t('Free Plan')}
                </Button>
              </div>
            </Card>

            {/* 2. Pro Plan (Highlighted) */}
            <Card className="relative flex flex-col justify-between p-5 border-2 border-[var(--color-primary)] shadow-md">
              {/* Most Popular Badge */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-primary)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                {t('Most Popular')}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    {t('Pro')}
                  </h3>
                </div>
                <div className="mt-2 mb-4">
                  <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                    149 EGP
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] ms-1">
                    / {t('month')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>5</strong> {t('Workspaces')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>{t('Unlimited')}</strong> {t('Posts/month')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>3</strong> {t('Portfolios')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>10</strong> {t('Team members')}</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                {currentPlanName === 'pro' ? (
                  <Button variant="secondary" className="w-full" disabled>
                    {t('Current Plan')}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    className="w-full"
                    loading={subscribing === 'pro'}
                    onClick={() => handleSubscribe('pro')}
                  >
                    {t('Upgrade to Pro')}
                  </Button>
                )}
              </div>
            </Card>

            {/* 3. Agency Plan */}
            <Card
              className={`relative flex flex-col justify-between p-5 ${
                currentPlanName === 'agency' ? 'border-2 border-[var(--color-primary)]' : ''
              }`}
            >
              <div>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                  {t('Agency')}
                </h3>
                <div className="mt-2 mb-4">
                  <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                    299 EGP
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] ms-1">
                    / {t('month')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>{t('Unlimited')}</strong> {t('Workspaces')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>{t('Unlimited')}</strong> {t('Posts/month')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>{t('Unlimited')}</strong> {t('Portfolios')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    <span><strong>{t('Unlimited')}</strong> {t('Team members')}</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                {currentPlanName === 'agency' ? (
                  <Button variant="secondary" className="w-full" disabled>
                    {t('Current Plan')}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    className="w-full"
                    loading={subscribing === 'agency'}
                    onClick={() => handleSubscribe('agency')}
                  >
                    {t('Upgrade to Agency')}
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* Current Usage Stats (Progress Bars) */}
          <Card className="p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-5">
              {t('Current Usage')}
            </h3>

            <div className="space-y-5">
              {/* Workspaces progress */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[var(--color-text-primary)]">
                    {t('Workspaces Used')}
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
                    {t('Posts This Month')}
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
            <Card className="p-6">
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

      {/* ── TAB 3: Publishing (REDESIGN) ── */}
      {activeTab === 'publishing' && (
        <div className="space-y-8">
          {/* Hero section */}
          <Card className="p-8 text-center sm:p-12">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Globe className="h-8 w-8" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 px-3.5 py-1 text-xs font-semibold text-[var(--color-primary)] mb-4">
              <Share2 className="h-3.5 w-3.5" />
              <span>{t('Coming Soon')}</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl max-w-xl mx-auto">
              {t('Connect Social Media for Each Brand')}
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--color-text-muted)]">
              {t('Link different social accounts to each workspace — manage Instagram, Facebook, TikTok, LinkedIn and more, all from one place. Each brand gets its own connected accounts.')}
            </p>
          </Card>

          {/* Early Access Waitlist section */}
          <Card className="p-6 sm:p-8">
            <div className="max-w-md mx-auto text-center">
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                {t('Get Early Access')}
              </h3>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {t('Be the first to know when social publishing launches.')}
              </p>

              {waitlistSuccess ? (
                <div className="mt-6 flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-success)]/10 border border-[var(--color-success)]/20 p-4 text-sm font-semibold text-[var(--color-success)]">
                  <CheckCircle className="h-5 w-5 shrink-0" />
                  <span>{t("You're on the list!")}</span>
                </div>
              ) : (
                <form onSubmit={handleJoinWaitlist} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                  <Input
                    type="email"
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    placeholder={t('name@company.com')}
                    required
                    className="flex-1"
                  />
                  <Button type="submit" variant="primary" loading={joiningWaitlist} className="shrink-0">
                    {t('Join Waitlist')}
                  </Button>
                </form>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
