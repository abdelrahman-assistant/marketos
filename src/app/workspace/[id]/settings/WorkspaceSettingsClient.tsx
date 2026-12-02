'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Settings,
  CreditCard,
  Users,
  AlertTriangle,
  Check,
  Upload,
  Trash2,
  CheckCircle,
  XCircle,
  PauseCircle,
  PlayCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { TeamPage } from '@/components/members/TeamPage'
import { ChannelPassesCard } from './ChannelPassesCard'
import { SubscribeWhatsAppButton } from '@/components/SubscribeWhatsAppButton'
import { formatDateUTC } from '@/lib/format-date'
import type { SubscriptionSettings } from '@/lib/subscription-settings-defaults'
import { SUBSCRIPTION_SETTINGS_DEFAULTS } from '@/lib/subscription-settings-defaults'
import {
  updateWorkspaceSettings,
  archiveWorkspace,
  changeWorkspaceStatus,
  type WorkspaceStatus,
} from '@/lib/actions/workspace'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/billing'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Plan, Subscription } from '@/types'
import type { WorkspaceRole } from '@/types/roles'
import { Sparkles } from 'lucide-react'
import { PaymentEnvBadge } from '@/components/PaymentEnvBadge'

export interface WorkspaceData {
  id: string
  name: string
  description: string | null
  logoUrl: string | null
  themeColor: string | null
  status: WorkspaceStatus
  isOwner: boolean
}

export type SettingsTabId = 'general' | 'billing' | 'members' | 'danger'

interface WorkspaceSettingsClientProps {
  workspace: WorkspaceData
  currentPlan: CurrentPlanInfo
  allPlans: Plan[]
  subscription?: Subscription | null
  role: WorkspaceRole | null
  initialTab?: SettingsTabId
  subscriptionSettings?: SubscriptionSettings
  paymentEnv?: 'sandbox' | 'live'
  userName?: string
  userEmail?: string
}

const THEME_COLORS: { value: string; label: string }[] = [
  { value: '#0066cc', label: 'Blue' },
  { value: '#3B82F6', label: 'Sky' },
  { value: '#8B5CF6', label: 'Purple' },
  { value: '#EC4899', label: 'Pink' },
  { value: '#F97316', label: 'Orange' },
  { value: '#F59E0B', label: 'Amber' },
  { value: '#EF4444', label: 'Red' },
  { value: '#22C55E', label: 'Green' },
  { value: '#6366F1', label: 'Indigo' },
]

export function WorkspaceSettingsClient({
  workspace,
  currentPlan,
  allPlans,
  subscription,
  role,
  initialTab = 'general',
  subscriptionSettings,
  userName,
  userEmail,
  paymentEnv,
}: WorkspaceSettingsClientProps) {
  const { t, dir, lang } = useI18n()
  const { toast } = useToast()
  const router = useRouter()

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly')
  const subSettings = subscriptionSettings ?? SUBSCRIPTION_SETTINGS_DEFAULTS

  // General Tab State
  const [name, setName] = useState(workspace.name)
  const [description, setDescription] = useState(workspace.description || '')
  const [themeColor, setThemeColor] = useState(workspace.themeColor || '#0066cc')
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>(workspace.logoUrl || '')
  const [removeLogo, setRemoveLogo] = useState(false)
  const [savingGeneral, setSavingGeneral] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  // Billing Tab State
  const [cancelling, setCancelling] = useState(false)
  const [reactivating, setReactivating] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  // Danger Zone State
  const [status, setStatus] = useState<WorkspaceStatus>(workspace.status)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  // Handle Logo selection
  const handleLogoChange = (file: File | null) => {
    if (!file) return
    const error = validateFile(file, true)
    if (error) {
      toast('error', error)
      return
    }
    setLogoFile(file)
    setRemoveLogo(false)
    const reader = new FileReader()
    reader.onload = () => {
      setLogoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  // Handle Save General Settings
  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast('error', t('Workspace name is required'))
      return
    }

    setSavingGeneral(true)
    try {
      let finalLogoUrl = removeLogo ? null : workspace.logoUrl
      if (logoFile) {
        const uploadResult = await uploadToCloudinary(logoFile, 'logo')
        finalLogoUrl = uploadResult.url
      }

      const res = await updateWorkspaceSettings(workspace.id, {
        name: name.trim(),
        description: description.trim() || null,
        logo_url: finalLogoUrl,
        theme_color: themeColor,
      })

      if (res?.error) {
        toast('error', res.error)
      } else {
        toast('success', t('Workspace settings updated'))
        setLogoFile(null)
        router.refresh()
      }
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : ''
      toast('error', reason ? `${t('Failed to save settings')}: ${reason}` : t('Failed to save settings'))
    } finally {
      setSavingGeneral(false)
    }
  }

  // Handle Cancel Subscription
  const handleCancel = async () => {
    setCancelling(true)
    try {
      await cancelSubscription()
      toast('success', t('Subscription will cancel at the end of the billing period'))
      setShowCancelConfirm(false)
      router.refresh()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to cancel subscription'))
    } finally {
      setCancelling(false)
    }
  }

  // Handle Reactivate Subscription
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

  // Handle Status Change (Pause / Resume)
  const handleToggleStatus = async () => {
    const nextStatus: WorkspaceStatus = status === 'paused' ? 'active' : 'paused'
    setUpdatingStatus(true)
    try {
      const res = await changeWorkspaceStatus(workspace.id, nextStatus)
      if (res?.error) {
        toast('error', res.error)
      } else {
        setStatus(nextStatus)
        toast('success', nextStatus === 'paused' ? t('Workspace paused') : t('Workspace resumed'))
        router.refresh()
      }
    } catch {
      toast('error', t('Failed to update workspace status'))
    } finally {
      setUpdatingStatus(false)
    }
  }

  // Handle Delete Workspace
  const handleDeleteWorkspace = async () => {
    if (deleteConfirmText !== workspace.name) {
      toast('error', t('Workspace name does not match'))
      return
    }

    setDeleting(true)
    try {
      const res = await archiveWorkspace(workspace.id)
      if (res?.error) {
        toast('error', res.error)
      } else {
        toast('success', t('Workspace deleted'))
        router.push('/workspace')
      }
    } catch {
      toast('error', t('Failed to delete workspace'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      {/* ── Main Content Area: Centered, max-width 800px ── */}
      <main className="mx-auto w-full max-w-[800px]">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
            {workspace.name} {t('Settings')}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {t('Manage your workspace configuration, subscription plan, team members, and danger zone.')}
          </p>
        </div>

        {/* ── Horizontal Navigation Tabs ── */}
        <div className="mb-8 flex gap-2 border-b border-[var(--color-border)] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors ${
              activeTab === 'general'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>{t('General')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors ${
              activeTab === 'billing'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <CreditCard className="h-4 w-4" />
            <span>{t('Billing')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors ${
              activeTab === 'members'
                ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>{t('Members')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('danger')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 pb-3 text-sm font-medium transition-colors ${
              activeTab === 'danger'
                ? 'border-[var(--color-danger)] text-[var(--color-danger)] font-semibold'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-danger)]'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            <span>{t('Danger Zone')}</span>
          </button>
        </div>

        {/* ── TAB 1: General ── */}
        {activeTab === 'general' && (
          <form onSubmit={handleSaveGeneral} className="space-y-6">
            <Card className="space-y-6 p-6">
              {/* Workspace Logo / Icon */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-3">
                  {t('Workspace Icon')}
                </label>
                <div className="flex items-center gap-4">
                  {logoPreview && !removeLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoPreview}
                      alt={workspace.name}
                      className="h-16 w-16 rounded-[var(--radius-lg)] border border-[var(--color-border)] object-cover shadow-sm"
                    />
                  ) : (
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] text-xl font-bold text-white shadow-sm"
                      style={{ backgroundColor: themeColor }}
                    >
                      {name ? name.charAt(0).toUpperCase() : 'W'}
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => logoInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {t('Upload Logo')}
                      </Button>
                      {(logoPreview || workspace.logoUrl) && !removeLogo && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRemoveLogo(true)
                            setLogoFile(null)
                            setLogoPreview('')
                          }}
                          className="text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t('Remove')}
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {t('Recommended: square JPG, PNG, or WebP. Max 5MB.')}
                    </p>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleLogoChange(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
              </div>

              {/* Workspace Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('Workspace Name')} *
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('e.g. Acme Marketing')}
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-1.5">
                  {t('Description')}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('Briefly describe the purpose of this workspace...')}
                  rows={3}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>

              {/* Theme Color */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                  {t('Theme Accent Color')}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {THEME_COLORS.map((c) => {
                    const selected = themeColor === c.value
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setThemeColor(c.value)}
                        title={c.label}
                        className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110 shadow-xs"
                        style={{ backgroundColor: c.value }}
                      >
                        {selected && <Check className="h-4 w-4 text-white" strokeWidth={3} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingGeneral}>
                {t('Save Changes')}
              </Button>
            </div>
          </form>
        )}

        {/* ── TAB 2: Billing ── */}
        {activeTab === 'billing' && (
          <div className="space-y-6" dir={dir}>
            {/* Current Plan Overview */}
            <Card className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {t('Current Plan')}
                    {paymentEnv ? <PaymentEnvBadge env={paymentEnv} /> : null}
                  </span>
                  <div className="mt-1 flex items-center gap-2.5">
                    <h2 className="text-2xl font-bold capitalize text-[var(--color-text-primary)]">
                      {currentPlan.plan.name}
                    </h2>
                    <span className="rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)]">
                      {subscription?.status === 'canceled' ? t('Cancels soon') : t('Active')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {currentPlan.plan.price_egp === 0
                      ? t('Free forever tier')
                      : `${currentPlan.plan.price_egp} EGP / ${t('month')}`}
                  </p>
                  {(() => {
                    const isFree = currentPlan.plan.name === 'free'
                    const expiresAt = subscription?.expires_at ? new Date(subscription.expires_at) : null
                    const isActive = subscription?.status === 'active' && (!expiresAt || expiresAt > new Date())
                    if (isFree) {
                      return (
                        <p className="mt-2 text-sm font-medium text-[var(--color-text-secondary)]">
                          {t('أنت على الباقة المجانية')}
                        </p>
                      )
                    }
                    if (isActive && expiresAt) {
                      return (
                        <p className="mt-2 text-sm font-medium text-emerald-500">
                          {t('اشتراكك Pro نشط حتى {date}', {date: formatDateUTC(expiresAt, lang)})}
                        </p>
                      )
                    }
                    if (isActive) {
                      return (
                        <p className="mt-2 text-sm font-medium text-emerald-500">
                          {t('اشتراكك Pro نشط')}
                        </p>
                      )
                    }
                    return (
                      <p className="mt-2 text-sm font-medium text-[var(--color-danger)]">
                        {t('اشتراكك انتهى — جدد دلوقتي')}
                      </p>
                    )
                  })()}
                </div>

                {subscription && currentPlan.plan.name !== 'free' && (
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
                        {t('Reactivate')}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {/* Channel passes (per-channel billing; hidden unless enabled) */}
            <ChannelPassesCard workspaceId={workspace.id} role={role} />

            {/* Plans Comparison */}
            <div>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {t('Available Plans')}
                </h2>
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
              <div className="grid gap-4 sm:grid-cols-2">
                {allPlans.map((plan) => {
                  const isCurrent = currentPlan.plan.name === plan.name
                  const displayPrice =
                    plan.name === 'pro'
                      ? billingCycle === 'monthly'
                        ? `${subSettings.monthlyPrice} EGP`
                        : `${subSettings.annualPrice} EGP`
                      : plan.price_egp === 0
                        ? t('Free')
                        : `${plan.price_egp} EGP`
                  return (
                    <Card
                      key={plan.id}
                      className={`relative flex flex-col justify-between p-6 ${
                        isCurrent ? 'border-2 border-[var(--color-primary)]' : ''
                      }`}
                    >
                      <div>
                        {isCurrent && (
                          <span className="absolute right-4 top-4 rounded-full bg-[var(--color-primary)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            {t('Current')}
                          </span>
                        )}
                        <h3 className="text-lg font-bold capitalize text-[var(--color-text-primary)]">
                          {plan.name}
                        </h3>
                        <div className="mt-2 mb-4">
                          <span className="text-3xl font-extrabold text-[var(--color-text-primary)]">
                            {displayPrice}
                          </span>
                          {plan.price_egp > 0 && (
                            <span className="text-xs text-[var(--color-text-muted)] ms-1">
                              / {billingCycle === 'monthly' ? subSettings.monthlyLabel : subSettings.annualLabel}
                            </span>
                          )}
                        </div>

                        <ul className="space-y-2.5 text-xs text-[var(--color-text-secondary)] border-t border-[var(--color-border)] pt-4">
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                            <span>{t('{n} workspaces', { n: plan.workspace_limit })}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                            <span>{t('{n} posts / month', { n: plan.posts_per_month })}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                            <span>{t('Strategy, Planning & Post Studio')}</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                            <span>{t('Marketing Calendar & Media Library')}</span>
                          </li>
                        </ul>
                      </div>

                      <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
                        {isCurrent ? (
                          <Button variant="secondary" className="w-full" disabled>
                            {t('Current Plan')}
                          </Button>
                        ) : plan.name !== 'free' ? (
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
                            <StripeCheckoutButton
                              planName={plan.name}
                              billingCycle={billingCycle}
                              workspaceId={workspace.id}
                            />
                            <p className="mt-2 text-center text-xs text-[var(--color-text-muted)]">
                              {t('سنتواصل معك خلال 24 ساعة لتفعيل اشتراكك')}
                            </p>
                          </div>
                        ) : (
                          <Button variant="secondary" className="w-full" disabled>
                            {t('Default Plan')}
                          </Button>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: Members ── */}
        {activeTab === 'members' && (
          <div className="space-y-6">
            <TeamPage workspaceId={workspace.id} currentRole={role} />
          </div>
        )}



        {/* ── TAB 4: Danger Zone ── */}
        {activeTab === 'danger' && (
          <div className="space-y-6">
            {/* Pause / Resume Workspace */}
            <Card className="p-6 border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                    {status === 'paused' ? t('Resume Workspace') : t('Pause Workspace')}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)] leading-relaxed max-w-md">
                    {status === 'paused'
                      ? t('Resume all actions, scheduling, and editing in this workspace.')
                      : t('Pause scheduled publishing for this workspace. You can keep editing, and resume anytime.')}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={handleToggleStatus}
                  loading={updatingStatus}
                  className="shrink-0"
                >
                  {status === 'paused' ? (
                    <>
                      <PlayCircle className="h-4 w-4 text-[var(--color-success)]" />
                      {t('Resume')}
                    </>
                  ) : (
                    <>
                      <PauseCircle className="h-4 w-4 text-[var(--color-warning)]" />
                      {t('Pause')}
                    </>
                  )}
                </Button>
              </div>
            </Card>

            {/* Delete Workspace */}
            <Card className="p-6 border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[var(--color-danger)]">
                    {t('Delete this workspace')}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)] leading-relaxed max-w-md">
                    {t('Once deleted, this workspace and all its content, tasks, calendar entries, and files will be permanently removed. This action cannot be undone.')}
                  </p>
                </div>
                <Button
                  variant="danger"
                  onClick={() => setShowDeleteModal(true)}
                  className="shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                  {t('Delete Workspace')}
                </Button>
              </div>
            </Card>

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
                <div className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl animate-in fade-in-0 zoom-in-95">
                  <div className="flex items-center gap-3 text-[var(--color-danger)] mb-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-danger)]/10">
                      <AlertTriangle className="h-5 w-5 text-[var(--color-danger)]" />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                      {t('Delete Workspace')}
                    </h3>
                  </div>

                  <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                    {t('This will permanently delete')} <strong className="text-[var(--color-text-primary)]">{workspace.name}</strong> {t('and all associated data.')}
                  </p>

                  <p className="text-xs text-[var(--color-text-muted)] mb-2">
                    {t('Please type')} <code className="font-bold text-[var(--color-text-primary)] bg-[var(--color-surface-secondary)] px-1.5 py-0.5 rounded">{workspace.name}</code> {t('to confirm:')}
                  </p>

                  <Input
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder={workspace.name}
                    className="mb-5"
                    autoFocus
                  />

                  <div className="flex items-center justify-end gap-3">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setShowDeleteModal(false)
                        setDeleteConfirmText('')
                      }}
                      disabled={deleting}
                    >
                      {t('Cancel')}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={handleDeleteWorkspace}
                      loading={deleting}
                      disabled={deleteConfirmText !== workspace.name}
                    >
                      {t('I understand, delete')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function StripeCheckoutButton({
  planName,
  billingCycle,
  workspaceId,
}: {
  planName: string
  billingCycle: 'monthly' | 'annual'
  workspaceId: string
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planName, billingCycle, provider: 'auto', workspaceId }),
      })
      const data = (await res.json().catch(() => ({}))) as { checkoutUrl?: string; error?: string }
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || t('تعذر بدء الدفع بالبطاقة'))
      }
      // Full navigation to Stripe Checkout is intentional.
      window.location.href = data.checkoutUrl
    } catch (err) {
      toast('error', (err as Error).message)
      setLoading(false)
    }
  }

  return (
    <Button variant="secondary" className="mt-2 w-full" onClick={handleClick} loading={loading}>
      {t('ادفع بالبطاقة')}
    </Button>
  )
}
