'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Camera, FolderPlus, Plug, PenTool, CalendarClock, X, Loader2, Sparkles } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { useToast } from '@/components/ui/Toast'
import { getOnboarding, dismissOnboarding, type OnboardingState } from '@/lib/actions/onboarding'
import { updateAccountPersonalInfo } from '@/lib/actions/settings'
import { uploadToCloudinary } from '@/lib/cloudinary'

type Key = 'photo' | 'workspace' | 'account' | 'post' | 'schedule'

/** First-run guide: five real steps, each detected from real data, one clear "do this next" button. */
export function OnboardingGuide() {
  const { t } = useI18n()
  const { toast } = useToast()
  const router = useRouter()
  const [s, setS] = useState<OnboardingState | null>(null)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    const r = await getOnboarding()
    if (r.ok) setS(r.data)
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])

  if (!s || !s.show) return null
  const w = s.workspaceId ? `/workspace/${s.workspaceId}` : null
  const items: { key: Key; icon: typeof Camera; title: string; why: string; cta: string; href?: string; onClick?: () => void; locked?: boolean }[] = [
    { key: 'photo', icon: Camera, title: t('Add your photo'), why: t('Your team and clients see it next to your work.'), cta: t('Upload photo'), onClick: () => document.getElementById('onboarding-photo')?.click() },
    { key: 'workspace', icon: FolderPlus, title: t('Create your workspace'), why: t('One workspace per client or brand. Everything you do lives inside it.'), cta: t('Create workspace'), href: '/workspace/create' },
    { key: 'account', icon: Plug, title: t('Connect a social account'), why: t('So MarketOS can publish for you. Start with Bluesky or Mastodon, no approval needed.'), cta: t('Connect account'), href: w ? `${w}/connect` : undefined, locked: !w },
    { key: 'post', icon: PenTool, title: t('Write your first post'), why: t('Caption, image and platform in one place. Save it as a draft any time.'), cta: t('Create post'), href: w ? `${w}/content/new` : undefined, locked: !w },
    { key: 'schedule', icon: CalendarClock, title: t('Schedule it'), why: t('Pick a date and time. MarketOS posts it for you.'), cta: t('Open content'), href: w ? `${w}/content` : undefined, locked: !w },
  ]
  const done = items.filter((i) => s.steps[i.key]).length
  const next = items.find((i) => !s.steps[i.key])

  const onPhoto = async (f: File | null) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('error', t('Please choose an image'))
    setUploading(true)
    try {
      const up = await uploadToCloudinary(f, 'avatar')
      const r = await updateAccountPersonalInfo({ displayName: s.displayName || 'User', avatarUrl: up.url })
      if (!r.ok || r.data?.error) toast('error', r.ok ? r.data.error || t('Failed to upload profile photo') : r.error)
      else { toast('success', t('Profile photo uploaded')); await load(); router.refresh() }
    } catch {
      toast('error', t('Failed to upload profile photo'))
    } finally { setUploading(false) }
  }

  return (
    <section aria-label={t('Getting started')} className="mb-6 rounded-[var(--radius-lg)] border border-[var(--color-primary)]/30 bg-[var(--color-surface)] p-5 shadow-xs">
      <input id="onboarding-photo" type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0] ?? null); e.target.value = '' }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"><Sparkles className="h-4 w-4 text-[var(--color-primary)]" /> {t('Get started with MarketOS')}</h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">{t('Five short steps. You are done when you have scheduled your first post.')}</p>
        </div>
        <button type="button" title={t('Hide this guide')} aria-label={t('Hide this guide')} className="shrink-0 cursor-pointer rounded-full p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]" onClick={async () => { await dismissOnboarding(); setS({ ...s, show: false }) }}><X className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]"><div className="h-full rounded-full bg-[var(--color-primary)] transition-all" style={{ width: `${(done / items.length) * 100}%` }} /></div>
        <span className="text-xs font-medium text-[var(--color-text-muted)]">{done}/{items.length}</span>
      </div>
      <ol className="mt-4 space-y-2">
        {items.map((it, idx) => {
          const ok = s.steps[it.key]
          const isNext = next?.key === it.key
          const Icon = it.icon
          return (
            <li key={it.key} className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border p-3 ${isNext ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary)]/5' : 'border-[var(--color-border)]'}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-[var(--color-success)] text-white' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'}`}>
                {ok ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${ok ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text-primary)]'}`}>{idx + 1}. {it.title}</p>
                {!ok && <p className="text-xs text-[var(--color-text-muted)]">{it.why}</p>}
              </div>
              {!ok && isNext && !it.locked && (
                it.href
                  ? <Link href={it.href} className="inline-flex items-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90">{it.cta}</Link>
                  : <button type="button" disabled={uploading} onClick={it.onClick} className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">{uploading && <Loader2 className="h-4 w-4 animate-spin" />}{it.cta}</button>
              )}
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-xs text-[var(--color-text-muted)]">{t('You can skip a step and come back. The guide disappears when all steps are done.')}</p>
    </section>
  )
}
