'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { getStrategy, createStrategy, updateStrategy, markStrategyComplete } from '@/lib/actions/strategy'
import { getWorkspaces } from '@/lib/actions/workspace'
import type { Strategy } from '@/types'
import { useI18n } from '@/components/I18nProvider'


const stepLabels = ['Brand Info', 'Goals & Audience', 'Brand Voice', 'AI Review']

const industries = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'Real Estate',
  'E-commerce', 'Hospitality', 'Fashion', 'Food & Beverage', 'Fitness',
  'Travel', 'Entertainment', 'Professional Services', 'Nonprofit', 'Other',
]

const toneOptions = ['Professional', 'Casual', 'Playful', 'Humorous', 'Authoritative', 'Empathetic', 'Bold']
const valueOptions = ['Innovation', 'Trust', 'Quality', 'Community', 'Sustainability', 'Transparency', 'Creativity', 'Inclusivity', 'Simplicity', 'Expertise']

interface WizardData {
  brand_name: string
  industry: string
  description: string
  website: string
  goals: { primary: string; secondary: string }
  audience: { demographics: string; painPoints: string }
  brand_voice: { tone: string; values: string[]; messagingStyle: string }
}

const defaultData: WizardData = {
  brand_name: '',
  industry: '',
  description: '',
  website: '',
  goals: { primary: '', secondary: '' },
  audience: { demographics: '', painPoints: '' },
  brand_voice: { tone: '', values: [], messagingStyle: '' },
}

export default function WizardPage() {
  const { t } = useI18n()
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [strategyId, setStrategyId] = useState<string | null>(null)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<WizardData>(defaultData)
  const [aiReview, setAiReview] = useState<string[]>([])
  const [aiLoading, setAiLoading] = useState(false)
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    async function init() {
      try {
        const workspaces = await getWorkspaces()
        const wsId = workspaces[0]?.id
        if (!wsId) {
          router.push('/workspace/create')
          return
        }
        setWorkspaceId(wsId)

        const existing = await getStrategy(wsId)
        if (existing) {
          setStrategyId(existing.id)
          setData({
            brand_name: existing.brand_name || '',
            industry: existing.industry || '',
            description: existing.description || '',
            website: existing.website || '',
            goals: (existing.goals as WizardData['goals']) || defaultData.goals,
            audience: (existing.audience as WizardData['audience']) || defaultData.audience,
            brand_voice: (existing.brand_voice as WizardData['brand_voice']) || defaultData.brand_voice,
          })
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t('Failed to initialize'))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [router])

  const saveStep = useCallback(async (currentData: WizardData) => {
    if (!workspaceId) return
    setSaving(true)
    setError(null)
    const payload: Partial<Strategy> = {
      brand_name: currentData.brand_name,
      industry: currentData.industry,
      description: currentData.description,
      website: currentData.website,
      goals: currentData.goals as unknown as Record<string, unknown>,
      audience: currentData.audience as unknown as Record<string, unknown>,
      brand_voice: currentData.brand_voice as unknown as Record<string, unknown>,
    }
    try {
      if (strategyId) {
        await updateStrategy(strategyId, payload)
      } else {
        const created = await createStrategy(workspaceId, payload)
        setStrategyId(created.id)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('Failed to save')
      setError(msg)
      throw err
    } finally {
      setSaving(false)
    }
  }, [workspaceId, strategyId])

  const goNext = async () => {
    const currentData = data
    setError(null)
    try {
      await saveStep(currentData)
      setStep((s) => Math.min(s + 1, 3))
    } catch {
      // error is set by saveStep via state
    }
  }

  const goBack = () => {
    setStep((s) => Math.max(s - 1, 0))
  }

  const handleGenerateReview = async () => {
    setAiLoading(true)
    setError(null)

    await new Promise((r) => setTimeout(r, 800))

    const tone = data.brand_voice.tone || 'professional'
    const values = data.brand_voice.values.length > 0
      ? data.brand_voice.values.join(', ')
      : 'quality, innovation'

    const reviews = [
      data.brand_name
        ? `${data.brand_name} operates in the ${data.industry || 'marketing'} industry. ${data.description || 'Their focus is on delivering value to their audience.'} Their primary goal is ${data.goals.primary || 'brand awareness'}.`
        : t('Your brand will be defined here once you complete your strategy.'),
      data.audience.demographics
        ? `Your target audience is: ${data.audience.demographics}. ${data.audience.painPoints ? `They struggle with: ${data.audience.painPoints}.` : ''} Your content should address these pain points directly.`
        : t('Your audience profile will appear here once you define your target audience.'),
      `Your brand voice is ${tone} with core values: ${values}. ${data.brand_voice.messagingStyle ? `Messaging style: ${data.brand_voice.messagingStyle}.` : ''} All content should reflect this tone and these values consistently.`,
    ]

    setAiReview(reviews)
    setAiLoading(false)
  }

  const handleComplete = async () => {
    if (!strategyId) return
    setCompleting(true)
    setError(null)
    try {
      await markStrategyComplete(strategyId)
      router.push('/strategy')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to complete strategy'))
    } finally {
      setCompleting(false)
    }
  }

  const updateField = (field: keyof WizardData, value: unknown) => {
    setData((prev) => ({ ...prev, [field]: value }))
  }

  const updateNested = (section: keyof WizardData, field: string, value: unknown) => {
    setData((prev) => ({
      ...prev,
      [section]: { ...(prev[section] as Record<string, unknown>), [field]: value },
    }))
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-64 w-full rounded-[var(--radius-lg)]" />
      </div>
    )
  }

  const canGoNext = (): boolean => {
    switch (step) {
      case 0: return data.brand_name.trim().length > 0 && data.industry.length > 0
      case 1: return data.goals.primary.trim().length > 0
      case 2: return data.brand_voice.tone.length > 0
      case 3: return true
      default: return true
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={() => router.push('/strategy')}
        className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back to Strategy')}
      </button>

      <div className="mb-8">
        <h1 className="text-lg font-bold text-[var(--color-text-primary)] mb-6">
          {t('Build Your Strategy')}
        </h1>
        <div className="flex items-center gap-2">
          {stepLabels.map((label, i) => (
            <div key={label} className="flex items-center gap-2 flex-1">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  i < step
                    ? 'bg-[var(--color-primary)] text-white'
                    : i === step
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-2 border-[var(--color-primary)]'
                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                }`}
              >
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={`text-xs font-medium hidden sm:block ${
                  i === step
                    ? 'text-[var(--color-text-primary)]'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {t(label)}
              </span>
              {i < stepLabels.length - 1 && (
                <div
                  className={`flex-1 h-px ${
                    i < step
                      ? 'bg-[var(--color-primary)]'
                      : 'bg-[var(--color-border)]'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2 mb-4">
          {error}
        </p>
      )}

      <Card>
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="font-semibold text-[var(--color-text-primary)]">
              {t('Brand Info')}
            </h2>
            <Input
              label={t('Brand name')}
              value={data.brand_name}
              onChange={(e) => updateField('brand_name', e.target.value)}
              placeholder={t('e.g. Acme Marketing')}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Industry')}
              </label>
              <select
                value={data.industry}
                onChange={(e) => updateField('industry', e.target.value)}
                className="h-12 rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent cursor-pointer"
                required
              >
                <option value="">{t('Select industry...')}</option>
                {industries.map((ind) => (
                  <option key={ind} value={ind.toLowerCase()}>{t(ind)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Description')}
              </label>
              <textarea
                value={data.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder={t('Briefly describe what your brand does...')}
                rows={3}
                className="w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
            <Input
              label={t('Website')}
              value={data.website}
              onChange={(e) => updateField('website', e.target.value)}
              placeholder={t('https://example.com')}
              type="url"
            />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-semibold text-[var(--color-text-primary)]">
              {t('Goals & Audience')}
            </h2>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Primary goal')}
              </label>
              <select
                value={data.goals.primary}
                onChange={(e) => updateNested('goals', 'primary', e.target.value)}
                className="h-12 rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent cursor-pointer"
                required
              >
                <option value="">{t('Select primary goal...')}</option>
                <option value="awareness">{t('Brand Awareness')}</option>
                <option value="sales">{t('Sales & Conversions')}</option>
                <option value="engagement">{t('Community Engagement')}</option>
                <option value="retention">{t('Customer Retention')}</option>
                <option value="education">{t('Education & Authority')}</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Secondary goal')}
              </label>
              <select
                value={data.goals.secondary}
                onChange={(e) => updateNested('goals', 'secondary', e.target.value)}
                className="h-12 rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent cursor-pointer"
              >
                <option value="">{t('Select secondary goal...')}</option>
                <option value="awareness">{t('Brand Awareness')}</option>
                <option value="sales">{t('Sales & Conversions')}</option>
                <option value="engagement">{t('Community Engagement')}</option>
                <option value="retention">{t('Customer Retention')}</option>
                <option value="education">{t('Education & Authority')}</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Target audience')}
              </label>
              <textarea
                value={data.audience.demographics}
                onChange={(e) => updateNested('audience', 'demographics', e.target.value)}
                placeholder={t('Describe your target audience (age, location, interests, etc.)')}
                rows={2}
                className="w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Pain points')}
              </label>
              <textarea
                value={data.audience.painPoints}
                onChange={(e) => updateNested('audience', 'painPoints', e.target.value)}
                placeholder={t('What problems does your audience face?')}
                rows={2}
                className="w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-semibold text-[var(--color-text-primary)]">
              {t('Brand Voice')}
            </h2>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Tone')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {toneOptions.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => updateNested('brand_voice', 'tone', tone.toLowerCase())}
                    className={`rounded-[var(--radius-md)] border px-3 py-2 text-sm font-medium transition-all cursor-pointer ${
                      data.brand_voice.tone === tone.toLowerCase()
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/30 hover:bg-[var(--color-surface-hover)]'
                    }`}
                    >
                      {t(tone)}
                    </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Values')}
              </label>
              <div className="flex flex-wrap gap-2">
                {valueOptions.map((value) => {
                  const isSelected = data.brand_voice.values.includes(value.toLowerCase())
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        const current = data.brand_voice.values
                        const updated = isSelected
                          ? current.filter((v) => v !== value.toLowerCase())
                          : [...current, value.toLowerCase()]
                        updateNested('brand_voice', 'values', updated)
                      }}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/30'
                      }`}
                      >
                        {t(value)}
                      </button>
                  )
                })}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">
                {t('Messaging style')}
              </label>
              <textarea
                value={data.brand_voice.messagingStyle}
                onChange={(e) => updateNested('brand_voice', 'messagingStyle', e.target.value)}
                placeholder={t('Any specific messaging guidelines or phrases your brand uses?')}
                rows={2}
                className="w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[var(--color-text-primary)]">
                {t('AI Review')}
              </h2>
              <Button
                variant="secondary"
                onClick={handleGenerateReview}
                loading={aiLoading}
                disabled={aiLoading}
              >
                <Sparkles className="h-4 w-4" />
                {t('Generate Review')}
              </Button>
            </div>

            {aiLoading && (
              <div className="space-y-4">
                <Skeleton className="h-24 w-full rounded-[var(--radius-md)]" />
                <Skeleton className="h-24 w-full rounded-[var(--radius-md)]" />
                <Skeleton className="h-24 w-full rounded-[var(--radius-md)]" />
              </div>
            )}

            {!aiLoading && aiReview.length > 0 && (
              <div className="space-y-4">
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">
                    {t('Brand Summary')}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {aiReview[0] || t('AI-generated brand summary will appear here.')}
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">
                    {t('Audience Summary')}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {aiReview[1] || t('AI-generated audience summary will appear here.')}
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-2">
                    {t('Voice Guide')}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    {aiReview[2] || t('AI-generated voice guide will appear here.')}
                  </p>
                </div>
              </div>
            )}

            {!aiLoading && aiReview.length === 0 && (
              <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-8 text-center">
                <Sparkles className="h-8 w-8 mx-auto mb-3 text-[var(--color-text-muted)]" />
                <p className="text-sm text-[var(--color-text-muted)]">
                  {t('Click &quot;Generate Review&quot; to see an AI summary of your brand, audience, and voice.')}
                </p>
              </div>
            )}

            {strategyId && (
              <div className="pt-4 border-t border-[var(--color-border)]">
                <Button
                  variant="primary"
                  onClick={handleComplete}
                  loading={completing}
                  className="w-full"
                >
                  {completing ? (
                    t('Completing...')
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      {t('Complete Strategy')}
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between mt-6">
        <Button
          variant="ghost"
          onClick={goBack}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Back')}
        </Button>

        <div className="flex items-center gap-2">
          {saving && (
            <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              {t('Saving...')}
            </span>
          )}
          {step < 3 && (
            <Button
              variant="primary"
              onClick={goNext}
              disabled={!canGoNext() || saving}
            >
              {t('Next')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
