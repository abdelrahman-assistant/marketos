'use client'

import { useState } from 'react'
import { Settings, Check, Edit2, Plus, ExternalLink, Save, Loader2, Sparkles, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'

interface PlanItem {
  id: string
  name: string
  priceEgp: number
  priceEgpAnnual: number | null
  workspaceLimit: number
  postsPerMonth: number
  aiGenerationsPerDay: number
  storageMb: number
  hasPublishing: boolean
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
  const { toast } = useToast()
  const [plans, setPlans] = useState<PlanItem[]>(initialPlans)
  const [settings, setSettings] = useState<SettingItem[]>(initialSettings)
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
    if (typeof s.value === 'object' && s.value !== null) {
      const obj = s.value as Record<string, unknown>
      if ('number' in obj) return obj.number
      if ('enabled' in obj) return obj.enabled
      if ('days' in obj) return obj.days
      if ('pct' in obj) return obj.pct
      if ('name' in obj) return obj.name
    }
    return s.value
  }

  const [whatsappNumber, setWhatsappNumber] = useState<string>(
    String(getSettingValue('whatsapp.upgrade_number', '') || '')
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

  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      const updates = [
        { key: 'whatsapp.upgrade_number', value: { number: whatsappNumber.trim() } },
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
        if (!res.ok) throw new Error(`فشل حفظ إعداد: ${u.key}`)
      }

      toast('success', 'تم حفظ إعدادات النظام بنجاح')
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
      aiGenerationsPerDay: 50,
      storageMb: 500,
      hasPublishing: false,
      isActive: true,
      trialDays: 0,
      features: {},
    })
  }

  const handleSavePlan = async () => {
    if (!planForm.name?.trim()) {
      toast('error', 'اسم الخطة مطلوب')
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
        aiGenerationsPerDay: Number(planForm.aiGenerationsPerDay) || 0,
        storageMb: Number(planForm.storageMb) || 0,
        hasPublishing: Boolean(planForm.hasPublishing),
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
        throw new Error(err.error || 'فشل حفظ الخطة')
      }

      const data = await res.json()
      toast('success', 'تم حفظ الخطة بنجاح')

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
    <div className="min-h-screen space-y-8 p-4 lg:p-6" dir="rtl">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">إعدادات النظام والخطط</h1>
        <p className="text-sm text-[var(--color-text-muted)]">التحكم في باقات الأسعار، وحدود الاستخدام، وقنوات التواصل المباشرة.</p>
      </div>

      {/* القسم الأول: خطط الاشتراك */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--color-primary)]" />
              خطط وباقات الاشتراك
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">تعديل أسعار وحدود الباقات الفعالة على المنصة.</p>
          </div>
          {!editingPlanId && (
            <Button variant="primary" onClick={handleStartCreatePlan} className="text-xs">
              <Plus className="w-4 h-4 ml-1" />
              إنشاء خطة جديدة
            </Button>
          )}
        </div>

        <Card className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">اسم الخطة</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">السعر الشهري</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">السعر السنوي</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">مساحات العمل</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">المنشورات/شهر</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">ذكاء اصطناعي/يوم</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">المساحة</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">النشر</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">الحالة</th>
                  <th className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => {
                  const isEditing = editingPlanId === p.id
                  return (
                    <tr key={p.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <td className="px-4 py-4 font-bold text-white uppercase">{p.name}</td>
                      <td className="px-4 py-4 text-sm">{p.priceEgp} ج.م</td>
                      <td className="px-4 py-4 text-sm">{p.priceEgpAnnual ? `${p.priceEgpAnnual} ج.م` : '—'}</td>
                      <td className="px-4 py-4 text-sm">{p.workspaceLimit}</td>
                      <td className="px-4 py-4 text-sm">{p.postsPerMonth}</td>
                      <td className="px-4 py-4 text-sm">{p.aiGenerationsPerDay}</td>
                      <td className="px-4 py-4 text-sm">{p.storageMb >= 1024 ? `${Math.round(p.storageMb / 1024)}GB` : `${p.storageMb}MB`}</td>
                      <td className="px-4 py-4 text-sm">{p.hasPublishing ? 'متاح' : 'معطل'}</td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${p.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-500/10 text-zinc-500'}`}>
                          {p.isActive ? 'نشطة' : 'معطلة'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <Button variant="secondary" className="h-8 px-2.5 text-xs" onClick={() => handleStartEditPlan(p)}>
                          <Edit2 className="w-3.5 h-3.5 ml-1" />
                          تعديل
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
          <Card className="glass-card border-[var(--color-primary)] p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              {isCreatingPlan ? 'إنشاء خطة اشتراك جديدة' : `تعديل الخطة: ${planForm.name}`}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">اسم الخطة (بالإنجليزية)</label>
                <input
                  type="text"
                  value={planForm.name || ''}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                  placeholder="starter"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">السعر الشهري (ج.م)</label>
                <input
                  type="number"
                  value={planForm.priceEgp ?? 0}
                  onChange={(e) => setPlanForm({ ...planForm, priceEgp: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">السعر السنوي (ج.م)</label>
                <input
                  type="number"
                  value={planForm.priceEgpAnnual ?? 0}
                  onChange={(e) => setPlanForm({ ...planForm, priceEgpAnnual: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">حد مساحات العمل</label>
                <input
                  type="number"
                  value={planForm.workspaceLimit ?? 1}
                  onChange={(e) => setPlanForm({ ...planForm, workspaceLimit: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">منشورات شهرياً</label>
                <input
                  type="number"
                  value={planForm.postsPerMonth ?? 30}
                  onChange={(e) => setPlanForm({ ...planForm, postsPerMonth: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">توليد AI يومياً</label>
                <input
                  type="number"
                  value={planForm.aiGenerationsPerDay ?? 50}
                  onChange={(e) => setPlanForm({ ...planForm, aiGenerationsPerDay: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">سعة التخزين (MB)</label>
                <input
                  type="number"
                  value={planForm.storageMb ?? 500}
                  onChange={(e) => setPlanForm({ ...planForm, storageMb: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-[var(--color-text-muted)] block mb-1">أيام التجربة المجانية</label>
                <input
                  type="number"
                  value={planForm.trialDays ?? 0}
                  onChange={(e) => setPlanForm({ ...planForm, trialDays: Number(e.target.value) })}
                  className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(planForm.hasPublishing)}
                  onChange={(e) => setPlanForm({ ...planForm, hasPublishing: e.target.checked })}
                  className="rounded border-[var(--color-border)] w-4 h-4 text-[var(--color-primary)] focus:ring-0"
                />
                تفعيل النشر التلقائي
              </label>

              <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(planForm.isActive)}
                  onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                  className="rounded border-[var(--color-border)] w-4 h-4 text-[var(--color-primary)] focus:ring-0"
                />
                الخطة نشطة ومتاحة للاشتراك
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--color-border)]">
              <Button variant="ghost" onClick={() => setEditingPlanId(null)} disabled={savingPlan}>
                إلغاء
              </Button>
              <Button variant="primary" onClick={handleSavePlan} loading={savingPlan}>
                حفظ التعديلات
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* القسم الثاني: إعدادات النظام وتكامل واتساب */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* تكامل واتساب للترقية */}
        <Card className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">رقم واتساب المباشر للترقية</h3>
              <p className="text-xs text-[var(--color-text-muted)]">يتم توجيه العملاء إلى هذا الرقم عند الضغط على زر الترقية.</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div>
              <label className="text-xs text-[var(--color-text-secondary)] block mb-1">رقم الهاتف (مع كود الدولة، مثال: 201000000000)</label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="201000000000"
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2.5 text-sm text-white font-mono text-left"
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
                  className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline"
                >
                  اختبار الرابط
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </Card>

        {/* إعدادات الفوترة والمنصة */}
        <Card className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">قواعد النظام والفوترة</h3>
              <p className="text-xs text-[var(--color-text-muted)]">إعدادات التسجيل، الصيانة، وفترة السماح عند الإلغاء.</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <label className="text-xs text-[var(--color-text-secondary)] block mb-1">فترة السماح بعد الإلغاء (بالأيام)</label>
              <input
                type="number"
                value={gracePeriodDays}
                onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-4 py-2 text-sm text-white"
              />
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-white">السماح بتسجيل حسابات جديدة</span>
                <input
                  type="checkbox"
                  checked={signupsEnabled}
                  onChange={(e) => setSignupsEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--color-primary)]"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-white">إنشاء اشتراك مجاني تلقائياً لكل مساحة</span>
                <input
                  type="checkbox"
                  checked={autoCreateFree}
                  onChange={(e) => setAutoCreateFree(e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--color-primary)]"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer">
                <span className="text-sm text-red-400">وضع الصيانة (Maintenance Mode)</span>
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                  className="w-4 h-4 rounded text-red-500"
                />
              </label>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex justify-end pt-2">
        <Button variant="primary" onClick={handleSaveSettings} loading={savingSettings} className="px-6 py-2.5 text-sm">
          <Save className="w-4 h-4 ml-2" />
          حفظ جميع إعدادات النظام
        </Button>
      </div>
    </div>
  )
}
