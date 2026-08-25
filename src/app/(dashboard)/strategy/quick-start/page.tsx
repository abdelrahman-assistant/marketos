'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { createStrategy } from '@/lib/actions/strategy'
import { getWorkspaces } from '@/lib/actions/workspace'
import { useI18n } from '@/components/I18nProvider'


const industries = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'Real Estate',
  'E-commerce', 'Hospitality', 'Fashion', 'Food & Beverage', 'Fitness',
  'Travel', 'Entertainment', 'Professional Services', 'Nonprofit', 'Other',
]

const platforms = [
  'instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads',
]

export default function QuickStartPage() {
  const { t } = useI18n()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [brandName, setBrandName] = useState('')
  const [industry, setIndustry] = useState('')
  const [platform, setPlatform] = useState('instagram')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!brandName.trim()) {
      setError(t('Brand name is required'))
      return
    }
    if (!industry) {
      setError(t('Please select an industry'))
      return
    }

    setLoading(true)
    setError(null)

    try {
      const workspaces = await getWorkspaces()
      const workspaceId = workspaces[0]?.id
      if (!workspaceId) throw new Error(t('No workspace found'))

      await createStrategy(workspaceId, {
        brand_name: brandName.trim(),
        industry,
        is_complete: true,
        goals: { primary: 'awareness' },
        audience: { demographics: '' },
        brand_voice: { tone: 'professional', values: [] },
      } as Record<string, unknown>)

      router.push('/strategy')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to create strategy'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto">
      <button
        onClick={() => router.push('/strategy')}
        className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] mb-6 cursor-pointer transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back to Strategy')}
      </button>

      <Card>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[var(--color-text-primary)]">
              {t('Quick Start')}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('Set up your strategy in 30 seconds')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label={t('Brand name')}
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder={t('e.g. Acme Marketing')}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">
              {t('Industry')}
            </label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="h-12 rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent cursor-pointer"
              required
            >
              <option value="">{t('Select industry...')}</option>
              {industries.map((ind) => (
                <option key={ind} value={ind.toLowerCase()}>
                  {t(ind)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">
              {t('Primary platform')}
            </label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="h-12 rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent cursor-pointer"
            >
              {platforms.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {error}
            </p>
          )}

          <Button type="submit" loading={loading} className="w-full">
            {loading ? t('Creating...') : t('Create Strategy')}
          </Button>
        </form>
      </Card>
    </div>
  )
}
