'use client'

import { useCallback, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { BasicInfoTab } from '@/components/profile/tabs/BasicInfoTab'
import { PortfolioItemsTab } from '@/components/profile/tabs/PortfolioItemsTab'
import { AppearanceTab } from '@/components/profile/tabs/AppearanceTab'
import { TestimonialsServicesTab } from '@/components/profile/tabs/TestimonialsServicesTab'
import { LivePreviewPanel } from '@/components/profile/LivePreviewPanel'
import type { ContactLink, Appearance } from '@/lib/portfolio'

export interface ProfileFormState {
  displayName: string
  username: string
  bio: string
  avatarUrl: string
  skills: string[]
  contactLinks: ContactLink[]
  appearance: Appearance
  portfolioItemIds: string[]
  testimonials: { author: string; role: string; body: string }[]
  services: { title: string; description: string; price: string }[]
}

const TABS = [
  { key: 'basic', label: 'المعلومات الأساسية' },
  { key: 'portfolio', label: 'نماذج الأعمال' },
  { key: 'appearance', label: 'المظهر' },
  { key: 'extras', label: 'التوصيات والخدمات' },
] as const

type TabKey = (typeof TABS)[number]['key']

export function ProfileEditor({
  workspaceId,
  initial,
  isPro,
  contentItems,
}: {
  workspaceId: string
  initial: ProfileFormState
  isPro: boolean
  contentItems: { id: string; title: string; caption: string; mediaUrls: string[]; platform: string }[]
}) {
  const { toast } = useToast()
  const [state, setState] = useState<ProfileFormState>(initial)
  const [activeTab, setActiveTab] = useState<TabKey>('basic')
  const [saving, setSaving] = useState(false)

  const update = useCallback((patch: Partial<ProfileFormState>) => {
    setState((prev) => ({ ...prev, ...patch }))
  }, [])

  const publicUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/u/${state.username}`

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      })
      if (!res.ok) throw new Error('save failed')
      toast('success', '✅ تم حفظ البروفايل')
    } catch {
      toast('error', '❌ تعذّر حفظ البروفايل')
    } finally {
      setSaving(false)
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
      toast('success', '✅ تم نسخ الرابط')
    } catch {
      toast('error', '❌ تعذّر نسخ الرابط')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-page)] lg:flex-row" dir="rtl">
      <div className="flex-1 px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <h1 className="mb-1 text-xl font-bold text-[var(--color-text-primary)]">بروفايلي</h1>
          <p className="mb-4 text-sm text-[var(--color-text-muted)]">{publicUrl}</p>

          <div className="mb-6 flex gap-1 border-b border-[var(--color-border)]">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`relative px-3 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'text-[var(--color-primary)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {tab.label}
                {tab.key === 'appearance' || tab.key === 'extras' ? (
                  <span className="mr-1 rounded bg-[var(--color-surface-secondary)] px-1 text-[10px] text-[var(--color-text-muted)]">PRO</span>
                ) : null}
                {activeTab === tab.key && (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--color-primary)]" />
                )}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {activeTab === 'basic' && <BasicInfoTab state={state} update={update} isPro={isPro} />}
            {activeTab === 'portfolio' && (
              <PortfolioItemsTab state={state} update={update} isPro={isPro} contentItems={contentItems} workspaceId={workspaceId} />
            )}
            {activeTab === 'appearance' && <AppearanceTab state={state} update={update} isPro={isPro} />}
            {activeTab === 'extras' && <TestimonialsServicesTab state={state} update={update} isPro={isPro} />}
          </div>
        </div>
      </div>

      <LivePreviewPanel state={state} isPro={isPro} publicUrl={publicUrl} />

      <div className="sticky bottom-0 left-0 right-0 z-20 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 lg:pr-[360px]">
        <div className="mx-auto flex max-w-2xl items-center justify-end gap-3">
          <button
            onClick={handleShare}
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]"
          >
            مشاركة البروفايل
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
          </button>
        </div>
      </div>
    </div>
  )
}
