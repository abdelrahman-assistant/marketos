'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Clock, ArrowRight, Sun, Moon, Link2, Check, Sparkles } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMounted } from '@/lib/hooks/useMounted'
import { useToast } from '@/components/ui/Toast'
import { categoryMeta, priorityColors, priorityLabels } from './swot-meta'
import type { SwotCard as SwotCardType, SwotCategory } from '@/types'
import { useI18n } from '@/components/I18nProvider'

const CATEGORY_ORDER: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface SwotShareClientProps {
  workspaceName: string
  brandLogoUrl?: string | null
  cards: SwotCardType[]
  platformName: string
  registerUrl: string
}

export function SwotShareClient({
  workspaceName,
  brandLogoUrl,
  cards,
  platformName,
  registerUrl,
}: SwotShareClientProps) {
  const { t, lang, setLang } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  const isDark = resolvedTheme === 'dark'
  const cardsByCategory = new Map<SwotCategory, SwotCardType[]>()
  for (const cat of CATEGORY_ORDER) cardsByCategory.set(cat, cards.filter((c) => c.category === cat))

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [t, toast])

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]">
              {brandLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brandLogoUrl} alt={workspaceName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-lg font-bold text-[var(--color-primary)]">
                  {workspaceName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('SWOT Analysis')}</h1>
              <p className="text-sm text-[var(--color-text-muted)]">{workspaceName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              aria-label={t('Copy share link')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Link copied!')}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('Copy link')}</span>
                </>
              )}
            </button>

            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="flex h-9 items-center justify-center px-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'English' : 'عربي'}
            </button>

            <button
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={t('Toggle theme')}
              className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {mounted && isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href={registerUrl}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 shadow-xs"
            >
              <Sparkles className="h-4 w-4" />
              <span>{t('Create your own SWOT with')} {platformName}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
            {t('Strengths, Weaknesses, Opportunities &amp; Threats')}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {t('A read-only view of the brand&apos;s SWOT board shared with you.')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CATEGORY_ORDER.map((cat) => {
            const meta = categoryMeta[cat]
            const list = cardsByCategory.get(cat) ?? []
            return (
              <section
                key={cat}
                className="flex flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.chip}`}>
                      {t(meta.label)}
                    </span>
                    <span className="text-xs text-[var(--color-text-muted)]">{list.length}</span>
                    <span className="hidden text-[10px] uppercase tracking-wide text-[var(--color-text-muted)] xl:inline">
                      {t(meta.hint)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2 p-2.5">
                  {list.length === 0 && (
                    <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-8 text-center">
                       <p className={`mb-1 text-lg font-semibold ${meta.accent}`}>{t(meta.label)}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{t('No items shared yet')}</p>
                    </div>
                  )}
                  {list.map((card) => (
                    <div
                      key={card.id}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-sm)]"
                    >
                      <div className="mb-1.5 flex items-start gap-2">
                        <span
                          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${priorityColors[card.priority]}`}
                          title={`Priority: ${t(priorityLabels[card.priority])}`}
                          aria-label={`Priority: ${t(priorityLabels[card.priority])}`}
                        />
                        <h4 className="min-w-0 flex-1 text-sm font-semibold text-[var(--color-text-primary)]">
                          {card.title}
                        </h4>
                      </div>
                      <p className="mb-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                        {card.description}
                      </p>
                      {card.tags.length > 0 && (
                        <div className="mb-2 flex flex-wrap items-center gap-1">
                          {card.tags.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]"
                            >
                              #{tag}
                            </span>
                          ))}
                          {card.tags.length > 4 && (
                            <span className="text-[10px] text-[var(--color-text-muted)]">+{card.tags.length - 4}</span>
                          )}
                        </div>
                      )}
                      {card.notes && (
                        <p className="mb-2 whitespace-pre-wrap text-xs text-[var(--color-text-muted)]">{card.notes}</p>
                      )}
                      <p className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
                        <Clock className="h-3 w-3" />
                         {t('Updated')} {t(timeAgo(card.updated_at))}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </main>

      <footer className="border-t border-[var(--color-border)] py-6 text-center text-xs text-[var(--color-text-muted)]">
        {t('Made with')} {platformName} {t('· SWOT Analysis')}
      </footer>
    </div>
  )
}