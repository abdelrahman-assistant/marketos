'use client'

import { Clock, Inbox } from 'lucide-react'
import { categoryMeta, priorityColors, priorityLabels } from './swot-meta'
import type { SwotCard as SwotCardType, SwotCategory } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { SharePageLayout } from '@/components/share/SharePageLayout'
import { fmtDate } from '@/lib/format-localized'

const CATEGORY_ORDER: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']

const CATEGORY_ACCENTS: Record<
  SwotCategory,
  {
    borderTop: string
    glowGradient: string
    pillBg: string
    pillText: string
    pillBorder: string
    iconColor: string
  }
> = {
  strengths: {
    borderTop: 'border-t-4 border-t-[var(--color-success)]',
    glowGradient: 'from-[var(--color-success)]/[0.05] to-transparent',
    pillBg: 'bg-[var(--color-success)]/10',
    pillText: 'text-[var(--color-success)]',
    pillBorder: 'border-[var(--color-success)]/20',
    iconColor: 'text-[var(--color-success)]',
  },
  weaknesses: {
    borderTop: 'border-t-4 border-t-[var(--color-danger)]',
    glowGradient: 'from-[var(--color-danger)]/[0.05] to-transparent',
    pillBg: 'bg-[var(--color-danger)]/10',
    pillText: 'text-[var(--color-danger)]',
    pillBorder: 'border-[var(--color-danger)]/20',
    iconColor: 'text-[var(--color-danger)]',
  },
  opportunities: {
    borderTop: 'border-t-4 border-t-[var(--color-info)]',
    glowGradient: 'from-[var(--color-info)]/[0.05] to-transparent',
    pillBg: 'bg-[var(--color-info)]/10',
    pillText: 'text-[var(--color-info)]',
    pillBorder: 'border-[var(--color-info)]/20',
    iconColor: 'text-[var(--color-info)]',
  },
  threats: {
    borderTop: 'border-t-4 border-t-[var(--color-warning)]',
    glowGradient: 'from-[var(--color-warning)]/[0.05] to-transparent',
    pillBg: 'bg-[var(--color-warning)]/10',
    pillText: 'text-[var(--color-warning)]',
    pillBorder: 'border-[var(--color-warning)]/20',
    iconColor: 'text-[var(--color-warning)]',
  },
}

function timeAgo(iso: string, t: (s: string, vars?: Record<string, string | number>) => string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t('just now')
  if (mins < 60) return t('{mins}m ago', { mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('{hours}h ago', { hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('{days}d ago', { days })
  return fmtDate(new Date(iso), { month: 'short', day: 'numeric' })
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
  const { t } = useI18n()

  const cardsByCategory = new Map<SwotCategory, SwotCardType[]>()
  for (const cat of CATEGORY_ORDER) cardsByCategory.set(cat, cards.filter((c) => c.category === cat))

  return (
    <SharePageLayout
      badgeText={t('تحليل رباعي · مشارك معك')}
      title={t('نقاط القوة والضعف والفرص والتهديدات')}
      subtitle={t('عرض للقراءة فقط')}
      workspaceName={workspaceName}
      workspaceLogoUrl={brandLogoUrl}
      platformName={platformName}
      registerUrl={registerUrl}
    >
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {CATEGORY_ORDER.map((cat) => {
            const meta = categoryMeta[cat]
            const accent = CATEGORY_ACCENTS[cat]
            const list = cardsByCategory.get(cat) ?? []
            return (
              <section
                key={cat}
                className={`relative flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs ${accent.borderTop}`}
              >
                {/* Subtle top accent gradient */}
                <div
                  aria-hidden
                  className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${accent.glowGradient}`}
                />

                {/* Board Header */}
                <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[var(--color-border)]/80 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                      {t(meta.label)}
                    </h2>
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--color-surface-secondary)] px-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                      {list.length}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${accent.pillBg} ${accent.pillText} ${accent.pillBorder}`}
                  >
                    {t(meta.hint)}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="relative z-10 flex flex-1 flex-col gap-3.5 p-4 sm:p-5 min-h-[220px]">
                  {list.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-4 py-12 text-center">
                      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] ${accent.iconColor}`}>
                        <Inbox className="h-5 w-5 opacity-70" />
                      </div>
                      <p className="text-sm font-medium text-[var(--color-text-muted)]">
                        {t('No items shared yet')}
                      </p>
                    </div>
                  ) : (
                    list.map((card) => (
                      <div
                        key={card.id}
                        className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-4 transition-colors hover:border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)]/75 shadow-2xs"
                      >
                        <div className="mb-2 flex items-start gap-2.5">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${priorityColors[card.priority]}`}
                            title={`Priority: ${t(priorityLabels[card.priority])}`}
                            aria-label={`Priority: ${t(priorityLabels[card.priority])}`}
                          />
                          <h3 className="min-w-0 flex-1 text-sm sm:text-base font-semibold leading-snug text-[var(--color-text-primary)]">
                            {card.title}
                          </h3>
                        </div>
                        {card.description && (
                          <p className="mb-3 text-[13px] sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                            {card.description}
                          </p>
                        )}
                        {card.tags.length > 0 && (
                          <div className="mb-3 flex flex-wrap items-center gap-1.5">
                            {card.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]"
                              >
                                #{tag}
                              </span>
                            ))}
                            {card.tags.length > 4 && (
                              <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                                +{card.tags.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                        {card.notes && (
                          <div className="mb-3 rounded-[var(--radius-sm)] border border-[var(--color-border)]/60 bg-[var(--color-surface)]/70 p-2.5 text-xs leading-relaxed text-[var(--color-text-muted)] whitespace-pre-wrap">
                            {card.notes}
                          </div>
                        )}
                        <p className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                          <Clock className="h-3 w-3" />
                          <span>{t('Updated')} {timeAgo(card.updated_at, t)}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </SharePageLayout>
  )
}
