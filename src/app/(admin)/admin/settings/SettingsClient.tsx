'use client'

import { useState } from 'react'
import { Settings, Edit2, Plus, ExternalLink, Save, Sparkles, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { SUBSCRIPTION_SETTINGS_DEFAULTS } from '@/lib/subscription-settings-defaults'

interface PlanItem {
  id: string
  name: string
  priceEgp: number
  priceEgpAnnual: number | null
  workspaceLimit: number
  postsPerMonth: number
  storageMb: number
  channelsLimit: number
  isActive: boolean
  trialDays: number
  sortOrder: number
  features: Record<string, unknown>
}

interface SettingItem {
  id: string
  key: string
  value: unknown
  type: string
  description: string | null
}

interface SettingsClientProps {
  initialPlans: PlanItem[]
  initialSettings: SettingItem[]
}

export function SettingsClient({ initialPlans, initialSettings }: SettingsClientProps) {
  const { t, dir } = useI18n()
  const { toast } = useToast()
  const [plans, setPlans] = useState<PlanItem[]>(initialPlans)
  const [settings] = useState<SettingItem[]>(initialSettings)
  const [tab, setTab] = useState<'general' | 'payments' | 'email' | 'security'>('payments')
  const [savingSettings, setSavingSettings] = useState(false)

  // Plan Edit State
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
  const [planForm, setPlanForm] = useState<Partial<PlanItem>>({})
  const [savingPlan, setSavingPlan] = useState(false)
  const [isCreatingPlan, setIsCreatingPlan] = useState(false)

  // System Settings state
  const getSettingValue = (key: string, defaultVal: unknown) => {
    const s = settings.find((item) => item.key === key)
    if (!s || s.value === null || s.value === undefined) return defaultVal
    if (typeof s.value === 'string' || typeof s.value === 'number') return s.value
    if (typeof s.value === 'object' && s.value !== null) {
      const obj = s.value as Record<string, unknown>
      if ('number' in obj) return obj.number
      if ('enabled' in obj) return obj.enabled
      if ('days' in obj) return obj.days
      if ('pct' in obj) return obj.pct
      if ('name' in obj) return obj.name
      if ('price' in obj) return obj.price
      if ('label' in obj) return obj.label
      if ('value' in obj) return obj.value
    }
    return s.value
  }

  const [xpayEnabled, setXpayEnabled] = useState<boolean>(() =>
    Boolean(settings.find((i) => i.key === 'xpay.enabled') && getSettingValue('xpay.enabled', false)),
  )
  const [xpayMode, setXpayMode] = useState<'test' | 'live'>(() =>
    String(settings.find((i) => i.key === 'xpay.mode')?.value || 'test') === 'live' ? 'live' : 'test',
  )
  const [xpayTestPk, setXpayTestPk] = useState('')
  const [xpayTestSk, setXpayTestSk] = useState('')
  const [xpayLivePk, setXpayLivePk] = useState('')
  const [xpayLiveSk, setXpayLiveSk] = useState('')
  const [savingXpay, setSavingXpay] = useState(false)

  // Per-channel billing (channel passes)
  const [perChannelEnabled, setPerChannelEnabled] = useState<boolean>(() =>
    Boolean(getSettingValue('billing.per_channel_enabled', false)),
  )
  const [channelDefaultPrice, setChannelDefaultPrice] = useState<string>(() => {
    const raw = settings.find((i) => i.key === 'billing.channel_prices')?.value
    if (raw && typeof raw === 'object' && 'default' in (raw as Record<string, unknown>)) {
      return String((raw as Record<string, unknown>).default ?? '')
    }
    return ''
  })
  const [channelNetworkPrices, setChannelNetworkPrices] = useState<Record<string, string>>(() => {
    const raw = settings.find((i) => i.key === 'billing.channel_prices')?.value
    const nets = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).networks : null
    const out: Record<string, string> = {}
    if (nets && typeof nets === 'object') {
      for (const [k, v] of Object.entries(nets as Record<string, unknown>)) out[k] = String(v)
    }
    return out
  })
  const [savingChannelBilling, setSavingChannelBilling] = useState(false)

  const [whatsappNumber, setWhatsappNumber] = useState<string>(
    String(
      getSettingValue(
        'WHATSAPP_NUMBER',
        getSettingValue('whatsapp.upgrade_number', SUBSCRIPTION_SETTINGS_DEFAULTS.whatsappNumber),
      ) || SUBSCRIPTION_SETTINGS_DEFAULTS.whatsappNumber,
    ),
  )
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(
    Number(getSettingValue('billing.grace_period_days', 7))
  )
  const [signupsEnabled, setSignupsEnabled] = useState<boolean>(
    Boolean(getSettingValue('signups_enabled', true))
  )
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(
    Boolean(getSettingValue('maintenance_mode', false))
  )
  const [autoCreateFree, setAutoCreateFree] = useState<boolean>(
    Boolean(getSettingValue('subscription.auto_create_free', true))
  )
  const [monthlyPrice, setMonthlyPrice] = useState<string>(
    String(getSettingValue('PLAN_PRO_MONTHLY_PRICE', SUBSCRIPTION_SETTINGS_DEFAULTS.monthlyPrice) || SUBSCRIPTION_SETTINGS_DEFAULTS.monthlyPrice)
  )
  const [annualPrice, setAnnualPrice] = useState<string>(
    String(getSettingValue('PLAN_PRO_ANNUAL_PRICE', SUBSCRIPTION_SETTINGS_DEFAULTS.annualPrice) || SUBSCRIPTION_SETTINGS_DEFAULTS.annualPrice)
  )
  const [annualSavings, setAnnualSavings] = useState<string>(
    String(
      getSettingValue(
        'PLAN_PRO_ANNUAL_SAVINGS',
        getSettingValue('billing.annual_discount_pct', SUBSCRIPTION_SETTINGS_DEFAULTS.annualSavings),
      ) || SUBSCRIPTION_SETTINGS_DEFAULTS.annualSavings,
    )
  )

  const hasSettingKey = (key: string) => settings.some((item) => item.key === key)
  const xpayTestConfigured = hasSettingKey('xpay.test_secret_key')
  const xpayLiveConfigured = hasSettingKey('xpay.live_secret_key')

  const handleSaveXpay = async () => {
    setSavingXpay(true)
    try {
      const updates: { key: string; value: unknown }[] = [
        { key: 'xpay.enabled', value: { enabled: xpayEnabled } },
        { key: 'xpay.mode', value: xpayMode },
      ]
      if (xpayTestPk.trim()) updates.push({ key: 'xpay.test_public_key', value: xpayTestPk.trim() })
      if (xpayTestSk.trim()) updates.push({ key: 'xpay.test_secret_key', value: xpayTestSk.trim() })
      if (xpayLivePk.trim()) updates.push({ key: 'xpay.live_public_key', value: xpayLivePk.trim() })
      if (xpayLiveSk.trim()) updates.push({ key: 'xpay.live_secret_key', value: xpayLiveSk.trim() })
      for (const u of updates) {
        const res = await fetch('/admin/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'setting', ...u }),
        })
        if (!res.ok) throw new Error(`Failed to save setting: ${u.key}`)
      }
      setXpayTestPk('')
      setXpayTestSk('')
      setXpayLivePk('')
      setXpayLiveSk('')
      toast('success', t('تم حفظ إعدادات XPay'))
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setSavingXpay(false)
    }
  }

  const handleSaveChannelBilling = async () => {
    setSavingChannelBilling(true)
    try {
      const networks: Record<string, number> = {}
      for (const [k, v] of Object.entries(channelNetworkPrices)) {
        const n = Number(v)
        if (v.trim() && n > 0) networks[k] = Math.round(n)
      }
      const updates = [
        { key: 'billing.per_channel_enabled', value: { enabled: perChannelEnabled } },
        {
          key: 'billing.channel_prices',
          value: { default: Math.round(Number(channelDefaultPrice) || 0), networks },
        },
      ]
      for (const u of updates) {
        const res = await fetch('/admin/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'setting', ...u }),
        })
        if (!res.ok) throw new Error(`Failed to save setting: ${u.key}`)
      }
      toast('success', t('تم حفظ إعدادات اشتراكات القنوات'))
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setSavingChannelBilling(false)
    }
  }

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      const updates = [
        { key: 'WHATSAPP_NUMBER', value: { number: whatsappNumber.trim() } },
        // legacy mirror so older readers keep working
        { key: 'whatsapp.upgrade_number', value: { number: whatsappNumber.trim() } },
        { key: 'PLAN_PRO_MONTHLY_PRICE', value: { price: monthlyPrice.trim() } },
        { key: 'PLAN_PRO_ANNUAL_PRICE', value: { price: annualPrice.trim() } },
        { key: 'PLAN_PRO_ANNUAL_SAVINGS', value: { pct: annualSavings.trim() } },
        { key: 'billing.grace_period_days', value: { days: gracePeriodDays } },
        { key: 'signups_enabled', value: { enabled: signupsEnabled } },
        { key: 'maintenance_mode', value: { enabled: maintenanceMode } },
        { key: 'subscription.auto_create_free', value: { enabled: autoCreateFree } },
      ]

      for (const u of updates) {
        const res = await fetch('/admin/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'setting', ...u }),
        })
        if (!res.ok) throw new Error(`Failed to save setting: ${u.key}`)
      }

      toast('success', t('تم حفظ إعدادات النظام بنجاح'))
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setSavingSettings(false)
    }
  }

  const handleStartEditPlan = (plan: PlanItem) => {
    setIsCreatingPlan(false)
    setEditingPlanId(plan.id)
    setPlanForm({ ...plan })
  }

  const handleStartCreatePlan = () => {
    setIsCreatingPlan(true)
    setEditingPlanId('new')
    setPlanForm({
      name: '',
      priceEgp: 0,
      priceEgpAnnual: 0,
      workspaceLimit: 1,
      postsPerMonth: 30,
      storageMb: 500,
      isActive: true,
      trialDays: 0,
      features: {},
    })
  }

  const handleSavePlan = async () => {
    if (!planForm.name?.trim()) {
      toast('error', t('اسم الخطة مطلوب'))
      return
    }

    setSavingPlan(true)
    try {
      const isNew = isCreatingPlan || editingPlanId === 'new'
      const payload = {
        type: 'plan',
        id: isNew ? null : editingPlanId,
        name: planForm.name.trim().toLowerCase(),
        priceEgp: Number(planForm.priceEgp) || 0,
        priceEgpAnnual: Number(planForm.priceEgpAnnual) || 0,
        workspaceLimit: Number(planForm.workspaceLimit) || 1,
        postsPerMonth: Number(planForm.postsPerMonth) || 0,
        storageMb: Number(planForm.storageMb) || 0,
        channelsLimit: Number(planForm.channelsLimit) || 100,
        isActive: Boolean(planForm.isActive),
        trialDays: Number(planForm.trialDays) || 0,
        features: planForm.features || {},
      }

      const res = await fetch('/admin/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || t('فشل حفظ الخطة'))
      }

      await res.json()
      toast('success', t('تم حفظ الخطة بنجاح'))

      // Refresh plans
      const ref = await fetch('/admin/api/settings')
      const refData = await ref.json()
      setPlans(refData.plans)

      setEditingPlanId(null)
      setIsCreatingPlan(false)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setSavingPlan(false)
    }
  }

  return (
    <div className="min-h-screen space-y-8 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
          {t('إعدادات النظام والخطط')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('التحكم في باقات الأسعار، وحدود الاستخدام، وقنوات التواصل المباشرة.')}</p>
      </div>

      {/* Tabs: the owner asked for four sections instead of one long page */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={t('أقسام الإعدادات')}>
        {([
          { key: 'general', label: t('عام') },
          { key: 'payments', label: t('المدفوعات') },
          { key: 'email', label: t('البريد') },
          { key: 'security', label: t('الأمان') },
        ] as const).map((item) => (
          <button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
              tab === item.key ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <Card className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] text-balance">{t('إعدادات عامة')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">{t('هوية المنصة واللغة الافتراضية وجهة التواصل. القيم دي بتتقرأ من إعدادات التشغيل.')}</p>
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('اسم المنصة')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">MarketOS</dd>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('اللغة الافتراضية')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{t('العربية')}</dd>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('العملة')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">EGP</dd>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('تسجيل الدخول بجوجل')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{settings.some((s) => s.key === 'auth.google') ? t('مفعّل') : t('غير مفعّل')}</dd>
            </div>
          </dl>
        </Card>
      )}

      {tab === 'email' && (
        <Card className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] text-balance">{t('البريد والإشعارات')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">{t('قنوات إرسال الرسائل والإشعارات الفورية وحالتها.')}</p>
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('بريد المعاملات')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{t('مفعّل عبر Resend')}</dd>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('الإشعارات الفورية')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{settings.some((s) => s.key === 'fcm.enabled') ? t('مفعّلة') : t('غير مفعّلة')}</dd>
            </div>
          </dl>
        </Card>
      )}

      {tab === 'security' && (
        <Card className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] text-balance">{t('الأمان والوصول')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">{t('مين يقدر يدخل لوحة الإدارة، وإعدادات حماية الحساب.')}</p>
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('حسابات الإدارة')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{t('تُدار من صفحة المستخدمين')}</dd>
            </div>
            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
              <dt className="text-xs text-[var(--color-text-muted)]">{t('تسجيل الدخول بجوجل')}</dt>
              <dd className="mt-1 font-semibold text-[var(--color-text-primary)]">{settings.some((s) => s.key === 'auth.google') ? t('مفعّل') : t('غير مفعّل')}</dd>
            </div>
          </dl>
        </Card>
      )}

      {tab === 'payments' && (
      <>
      {/* القسم الأول: خطط الاشتراك */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)] flex items-center gap-2 text-balance">
              <Sparkles className="w-5 h-5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              {t('خطط وباقات الاشتراك')}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">{t('تعديل أسعار وحدود الباقات الفعالة على المنصة.')}</p>
          </div>
          {!editingPlanId && (
            <Button variant="primary" onClick={handleStartCreatePlan} className="text-xs">
              <Plus className="w-4 h-4 ml-1 shrink-0" aria-hidden="true" />
              {t('إنشاء خطة جديدة')}
            </Button>
          )}
        </div>

        <Card className="glass-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right" aria-label={t('جدول خطط الاشتراك')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('اسم الخطة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('السعر الشهري')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('السعر السنوي')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('مساحات العمل')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المنشورات/شهر')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المساحة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('القنوات')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الحالة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الإجراء')}</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => {
                  return (
                    <tr key={p.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <td className="px-4 py-4 font-bold text-[var(--color-text-primary)] uppercase">{p.name}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.priceEgp} {t('ج.م')}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.priceEgpAnnual ? `${p.priceEgpAnnual} ${t('ج.م')}` : '—'}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.workspaceLimit}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.postsPerMonth}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.storageMb >= 1024 ? `${Math.round(p.storageMb / 1024)}GB` : `${p.storageMb}MB`}</td>
                      <td className="px-4 py-4 text-sm tabular-nums">{p.channelsLimit ?? 100}</td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${p.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}>
                          {p.isActive ? t('نشطة') : t('معطلة')}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                          onClick={() => handleStartEditPlan(p)}
                          aria-label={t('تعديل خطة {name}', {name: p.name})}
                        >
                          <Edit2 className="w-3.5 h-3.5 ml-1 shrink-0" aria-hidden="true" />
                          {t('تعديل')}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Plan Edit / Create Drawer Form */}
        {editingPlanId && (
          <Card className="glass-card shadow-sm border-[var(--color-primary)] p-6 space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text-primary)] flex items-center gap-2 text-balance">
              {isCreatingPlan ? t('إنشاء خطة اشتراك جديدة') : t('تعديل الخطة: {name}', { name: planForm.name || '' })}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label htmlFor="plan-name-input" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('اسم الخطة (بالإنجليزية)')}
                </label>
                <input
                  id="plan-name-input"
                  name="planName"
                  type="text"
                  value={planForm.name || ''}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  placeholder="starter"
                  autoComplete="off"
                />
              </div>

              <div>
                <label htmlFor="plan-price-monthly" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('السعر الشهري (ج.م)')}
                </label>
                <input
                  id="plan-price-monthly"
                  name="priceEgp"
                  type="number"
                  inputMode="numeric"
                  value={planForm.priceEgp ?? 0}
                  onChange={(e) => setPlanForm({ ...planForm, priceEgp: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label htmlFor="plan-price-annual" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('السعر السنوي (ج.م)')}
                </label>
                <input
                  id="plan-price-annual"
                  name="priceEgpAnnual"
                  type="number"
                  inputMode="numeric"
                  value={planForm.priceEgpAnnual ?? 0}
                  onChange={(e) => setPlanForm({ ...planForm, priceEgpAnnual: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label htmlFor="plan-workspace-limit" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('حد مساحات العمل')}
                </label>
                <input
                  id="plan-workspace-limit"
                  name="workspaceLimit"
                  type="number"
                  inputMode="numeric"
                  value={planForm.workspaceLimit ?? 1}
                  onChange={(e) => setPlanForm({ ...planForm, workspaceLimit: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label htmlFor="plan-posts-month" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('منشورات شهرياً')}
                </label>
                <input
                  id="plan-posts-month"
                  name="postsPerMonth"
                  type="number"
                  inputMode="numeric"
                  value={planForm.postsPerMonth ?? 30}
                  onChange={(e) => setPlanForm({ ...planForm, postsPerMonth: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label htmlFor="plan-storage-mb" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('سعة التخزين (MB)')}
                </label>
                <input
                  id="plan-storage-mb"
                  name="storageMb"
                  type="number"
                  inputMode="numeric"
                  value={planForm.storageMb ?? 500}
                  onChange={(e) => setPlanForm({ ...planForm, storageMb: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label htmlFor="plan-channels-limit" className="text-xs text-[var(--color-text-muted)] block mb-1">
                  {t('حد القنوات')}
                </label>
                <input
                  id="plan-channels-limit"
                  name="channelsLimit"
                  type="number"
                  inputMode="numeric"
                  value={planForm.channelsLimit ?? 100}
                  onChange={(e) => setPlanForm({ ...planForm, channelsLimit: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label htmlFor="plan-is-active" className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] cursor-pointer">
                <input
                  id="plan-is-active"
                  name="isActive"
                  type="checkbox"
                  checked={Boolean(planForm.isActive)}
                  onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                  className="rounded border-[var(--color-border)] w-4 h-4 text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
                {t('الخطة نشطة ومتاحة للاشتراك')}
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--color-border)]">
              <Button variant="ghost" onClick={() => setEditingPlanId(null)} disabled={savingPlan}>
                {t('إلغاء')}
              </Button>
              <Button variant="primary" onClick={handleSavePlan} loading={savingPlan}>
                {t('حفظ التعديلات')}
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* قسم إعدادات الاشتراك والتواصل (يدوي عبر واتساب) */}
      <Card className="glass-card shadow-xs p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--color-text-primary)] text-balance">{t('إعدادات الاشتراك والتواصل')}</h3>
            <p className="text-xs text-[var(--color-text-muted)]">{t('رقم الواتساب وأسعار باقة Pro المعروضة في صفحة الأسعار وداخل التطبيق.')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="sm:col-span-2">
            <label htmlFor="sub-whatsapp-number" className="text-xs text-[var(--color-text-secondary)] block mb-1">
              {t('رقم الواتساب (WHATSAPP_NUMBER)')}
            </label>
            <input
              id="sub-whatsapp-number"
              name="subscriptionWhatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              spellCheck={false}
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="201223789179"
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-primary)] font-mono text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              dir="ltr"
            />
          </div>

          <div>
            <label htmlFor="sub-monthly-price" className="text-xs text-[var(--color-text-secondary)] block mb-1">
              {t('سعر الباقة الشهرية بالجنيه (PLAN_PRO_MONTHLY_PRICE)')}
            </label>
            <input
              id="sub-monthly-price"
              name="subscriptionMonthlyPrice"
              type="text"
              inputMode="numeric"
              value={monthlyPrice}
              onChange={(e) => setMonthlyPrice(e.target.value)}
              placeholder="150"
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              dir="ltr"
            />
          </div>

          <div>
            <label htmlFor="sub-annual-price" className="text-xs text-[var(--color-text-secondary)] block mb-1">
              {t('سعر الباقة السنوية بالجنيه (PLAN_PRO_ANNUAL_PRICE)')}
            </label>
            <input
              id="sub-annual-price"
              name="subscriptionAnnualPrice"
              type="text"
              inputMode="numeric"
              value={annualPrice}
              onChange={(e) => setAnnualPrice(e.target.value)}
              placeholder="999"
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              dir="ltr"
            />
          </div>

          <div>
            <label htmlFor="sub-annual-savings" className="text-xs text-[var(--color-text-secondary)] block mb-1">
              {t('نسبة التوفير السنوي % (PLAN_PRO_ANNUAL_SAVINGS)')}
            </label>
            <input
              id="sub-annual-savings"
              name="subscriptionAnnualSavings"
              type="text"
              inputMode="numeric"
              value={annualSavings}
              onChange={(e) => setAnnualSavings(e.target.value)}
              placeholder="33"
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              dir="ltr"
            />
          </div>

          {whatsappNumber && (
            <div className="sm:col-span-2 p-3 bg-[var(--color-surface-secondary)] rounded-xl flex items-center justify-between text-xs">
              <span className="text-[var(--color-text-muted)] font-mono">wa.me/{whatsappNumber.replace(/\D/g, '')}</span>
              <a
                href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                {t('اختبار الرابط')}
                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </Card>

      {/* القسم الثاني: إعدادات النظام وتكامل واتساب */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* تكامل واتساب للترقية */}
        <Card className="glass-card shadow-xs p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)] text-balance">{t('رقم واتساب المباشر للترقية')}</h3>
              <p className="text-xs text-[var(--color-text-muted)]">{t('يتم توجيه العملاء إلى هذا الرقم عند الضغط على زر الترقية.')}</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label htmlFor="whatsapp-number-input" className="text-xs text-[var(--color-text-secondary)] block mb-1">
                {t('رقم الهاتف (مع كود الدولة، مثال: 201000000000)')}
              </label>
              <input
                id="whatsapp-number-input"
                name="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                spellCheck={false}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="201000000000"
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-primary)] font-mono text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                dir="ltr"
              />
            </div>

            {whatsappNumber && (
              <div className="p-3 bg-[var(--color-surface-secondary)] rounded-xl flex items-center justify-between text-xs">
                <span className="text-[var(--color-text-muted)] font-mono">wa.me/{whatsappNumber.replace(/\D/g, '')}</span>
                <a
                  href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                >
                  {t('اختبار الرابط')}
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </Card>

        {/* إعدادات الفوترة والمنصة */}
        <Card className="glass-card shadow-xs p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)] text-balance">{t('قواعد النظام والفوترة')}</h3>
              <p className="text-xs text-[var(--color-text-muted)]">{t('إعدادات التسجيل، الصيانة، وفترة السماح عند الإلغاء.')}</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <label htmlFor="grace-period-input" className="text-xs text-[var(--color-text-secondary)] block mb-1">
                {t('فترة السماح بعد الإلغاء (بالأيام)')}
              </label>
              <input
                id="grace-period-input"
                name="gracePeriod"
                type="number"
                inputMode="numeric"
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <div className="space-y-2.5">
              <label htmlFor="signups-enabled-toggle" className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-[var(--color-text-primary)]">{t('السماح بتسجيل حسابات جديدة')}</span>
                <input
                  id="signups-enabled-toggle"
                  name="signupsEnabled"
                  type="checkbox"
                  checked={signupsEnabled}
                  onChange={(e) => setSignupsEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </label>

              <label htmlFor="auto-create-free-toggle" className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-[var(--color-text-primary)]">{t('إنشاء اشتراك مجاني تلقائياً لكل مساحة')}</span>
                <input
                  id="auto-create-free-toggle"
                  name="autoCreateFree"
                  type="checkbox"
                  checked={autoCreateFree}
                  onChange={(e) => setAutoCreateFree(e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </label>

              <label htmlFor="maintenance-mode-toggle" className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-red-400">{t('وضع الصيانة (Maintenance Mode)')}</span>
                <input
                  id="maintenance-mode-toggle"
                  name="maintenanceMode"
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="w-4 h-4 rounded text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                />
              </label>
            </div>
          </div>
        </Card>
      </div>

      {/* Per-channel billing (channel passes) */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">{t('اشتراكات القنوات (Per-channel billing)')}</h3>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              {t('لما يتفعل، النشر على كل قناة متوصلة بيحتاج اشتراك شهري مدفوع للقناة. الخطط تفضل للحدود فقط.')}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={perChannelEnabled}
            onClick={() => setPerChannelEnabled(!perChannelEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${perChannelEnabled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-secondary)]'}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${perChannelEnabled ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-1 rtl:-translate-x-1'}`}
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label htmlFor="channel-default-price" className="text-xs text-[var(--color-text-muted)] block mb-1">
              {t('السعر الافتراضي للقناة (ج.م/شهر)')}
            </label>
            <input
              id="channel-default-price"
              name="channelDefaultPrice"
              type="number"
              inputMode="numeric"
              min={0}
              value={channelDefaultPrice}
              onChange={(e) => setChannelDefaultPrice(e.target.value)}
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              placeholder="50"
            />
          </div>
        </div>

        <div>
          <p className="text-xs text-[var(--color-text-muted)] mb-2">
            {t('أسعار خاصة لشبكات معينة (اتركها فاضية لاستخدام السعر الافتراضي)')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {['instagram','facebook','linkedin','linkedin_page','x','tiktok','threads','bluesky','mastodon','slack'].map((net) => (
              <div key={net}>
                <label htmlFor={`channel-price-${net}`} className="text-[11px] capitalize text-[var(--color-text-muted)] block mb-1">
                  {net === 'x' ? 'X (Twitter)' : net === 'linkedin_page' ? 'LinkedIn Page' : net}
                </label>
                <input
                  id={`channel-price-${net}`}
                  name={`channelPrice_${net}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={channelNetworkPrices[net] ?? ''}
                  onChange={(e) =>
                    setChannelNetworkPrices((prev) => ({ ...prev, [net]: e.target.value }))
                  }
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-1.5 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  placeholder="—"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="primary" onClick={handleSaveChannelBilling} loading={savingChannelBilling} className="px-5 py-2 text-sm">
            {t('حفظ إعدادات القنوات')}
          </Button>
        </div>
      </Card>

      {/* XPay payments */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[var(--color-text-primary)]">{t('بوابة الدفع XPay')}</h3>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] p-1" role="group" aria-label={t('وضع التشغيل')}>
              <button
                type="button"
                onClick={() => setXpayMode('test')}
                className={`rounded px-3 py-1 text-xs font-semibold transition-colors ${xpayMode === 'test' ? 'bg-amber-500/15 text-amber-400' : 'text-[var(--color-text-muted)]'}`}
              >
                {t('تجريبي')}
              </button>
              <button
                type="button"
                onClick={() => setXpayMode('live')}
                className={`rounded px-3 py-1 text-xs font-semibold transition-colors ${xpayMode === 'live' ? 'bg-emerald-500/15 text-emerald-400' : 'text-[var(--color-text-muted)]'}`}
              >
                {t('حقيقي')}
              </button>
            </div>
            <label htmlFor="xpay-enabled" className="flex items-center gap-2 text-sm text-[var(--color-text-primary)] cursor-pointer">
              <input
                id="xpay-enabled"
                type="checkbox"
                checked={xpayEnabled}
                onChange={(e) => setXpayEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
              {t('تفعيل البوابة')}
            </label>
          </div>
        </div>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t('أدخل مفاتيح وضعي التجربة والتشغيل مرة واحدة، وبعدها التبديل بينهما من هنا فقط. المفاتيح السرية لا تظهر بعد الحفظ.')}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-amber-400">{t('وضع التجربة')}</p>
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${xpayTestConfigured ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}>
                {xpayTestConfigured ? t('مفاتيح محفوظة') : t('غير مهيأ')}
              </span>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="xpay-test-pk" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('المفتاح العام (pk_test)')}</label>
                <input
                  id="xpay-test-pk" type="text" dir="ltr" autoComplete="off" value={xpayTestPk}
                  onChange={(e) => setXpayTestPk(e.target.value)} placeholder="pk_test_..."
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
              <div>
                <label htmlFor="xpay-test-sk" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('المفتاح السري (sk_test)')}</label>
                <input
                  id="xpay-test-sk" type="password" dir="ltr" autoComplete="new-password" value={xpayTestSk}
                  onChange={(e) => setXpayTestSk(e.target.value)} placeholder={xpayTestConfigured ? '••••••••' : 'sk_test_...'}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-emerald-400">{t('الوضع الحقيقي')}</p>
              <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${xpayLiveConfigured ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}>
                {xpayLiveConfigured ? t('مفاتيح محفوظة') : t('غير مهيأ')}
              </span>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="xpay-live-pk" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('المفتاح العام (pk_live)')}</label>
                <input
                  id="xpay-live-pk" type="text" dir="ltr" autoComplete="off" value={xpayLivePk}
                  onChange={(e) => setXpayLivePk(e.target.value)} placeholder="pk_live_..."
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
              <div>
                <label htmlFor="xpay-live-sk" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('المفتاح السري (sk_live)')}</label>
                <input
                  id="xpay-live-sk" type="password" dir="ltr" autoComplete="new-password" value={xpayLiveSk}
                  onChange={(e) => setXpayLiveSk(e.target.value)} placeholder={xpayLiveConfigured ? '••••••••' : 'sk_live_...'}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button variant="primary" onClick={handleSaveXpay} loading={savingXpay} className="px-5 py-2 text-sm">
            {t('حفظ إعدادات XPay')}
          </Button>
        </div>
      </Card>

      <div className="flex justify-end pt-2">
        <Button variant="primary" onClick={handleSaveSettings} loading={savingSettings} className="px-6 py-2.5 text-sm">
          <Save className="w-4 h-4 ml-2 shrink-0" aria-hidden="true" />
          {t('حفظ جميع إعدادات النظام')}
        </Button>
      </div>
      </>
      )}
    </div>
  )
}
