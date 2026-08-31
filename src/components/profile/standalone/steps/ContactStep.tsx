'use client'

import { ChevronUp, ChevronDown, Plus, Trash2, Link2 } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { SectionCard } from '../controls'
import type { Lang } from '../i18n'
import type { ProfileFormState, ContactLink } from '../types'
import { CONTACT_TYPES, contactPlaceholder, normalizeContactUrl } from '@/lib/contact'

export function ContactStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'
  const links = state.contactLinks ?? []

  const setLinks = (next: ContactLink[]) => setState((s) => ({ ...s, contactLinks: next }))

  const update = (idx: number, patch: Partial<ContactLink>) =>
    setLinks(links.map((c, i) => (i === idx ? { ...c, ...patch } : c)))

  const addLink = (label: string) => {
    const trimmed = label.trim()
    if (trimmed && links.some((l) => l.label.toLowerCase() === trimmed.toLowerCase())) return
    setLinks([...links, { label: trimmed, url: '' }])
  }

  const remove = (idx: number) => setLinks(links.filter((_, i) => i !== idx))

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= links.length) return
    const next = [...links]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setLinks(next)
  }

  const normalizeRow = (idx: number) => {
    const c = links[idx]
    update(idx, { label: (c.label ?? '').trim(), url: normalizeContactUrl(c) })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{isEn ? 'Contact links' : 'روابط التواصل'}</h4>
        <button
          type="button"
          onClick={() => addLink('')}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add contact link' : 'إضافة وسيلة تواصل'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CONTACT_TYPES.map((t) => {
          const exists = links.some((l) => l.label.toLowerCase() === t.label.toLowerCase())
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => addLink(t.label)}
              disabled={exists}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--color-border)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              {t.label}
            </button>
          )
        })}
      </div>

      {links.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          {isEn ? 'No contact links yet. Add your email and social media accounts.' : 'لا توجد روابط تواصل بعد. أضف الإيميل وحساباتك على السوشيال ميديا.'}
        </p>
      )}

      <div className="space-y-3">
        {links.map((c, idx) => (
          <SectionCard key={`${idx}-${c.label}`}>
            <div className="flex items-end gap-2">
              <div className="grid flex-1 gap-3 grid-cols-1">
                <Input
                  label={isEn ? 'Name' : 'الاسم'}
                  value={c.label}
                  onChange={(e) => update(idx, { label: e.target.value })}
                  onBlur={() => normalizeRow(idx)}
                  placeholder="LinkedIn / Facebook / Instagram / Website / Email"
                />
                <Input
                  label={isEn ? 'Link or email' : 'الرابط أو الإيميل'}
                  value={c.url}
                  onChange={(e) => update(idx, { url: e.target.value })}
                  onBlur={() => normalizeRow(idx)}
                  placeholder={contactPlaceholder(c.label)}
                  dir="ltr"
                />
              </div>
              <div className="mb-0.5 flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأعلى"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === links.length - 1}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأسفل"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  aria-label="حذف الرابط"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>

      {links.length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
          <Link2 className="h-3.5 w-3.5" />
          {isEn ? 'Order here is shown as in the preview and public page.' : 'الترتيب هنا يظهر كما هو في المعاينة والصفحة العامة.'}
        </p>
      )}
    </div>
  )
}