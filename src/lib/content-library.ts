import {
  PenSquare,
  Target,
  ClipboardList,
  Calendar,
  BookOpen,
  FileText,
  type LucideIcon,
} from 'lucide-react'
import type { ContentItemStatus, ContentItemType } from '@/types'
import { fmtDate } from '@/lib/format-localized'

export interface ContentItemTypeMeta {
  key: ContentItemType
  label: string
  short: string
  description: string
  icon: LucideIcon
}

export const CONTENT_ITEM_TYPE_META: ContentItemTypeMeta[] = [
  { key: 'post', label: 'منشور', short: 'Posts', description: 'منشور وسائط اجتماعية أو مقال قصير', icon: PenSquare },
  { key: 'strategy', label: 'استراتيجية', short: 'Strategies', description: 'استراتيجية تسويق متكاملة', icon: Target },
  { key: 'content_plan', label: 'خطة محتوى', short: 'Plans', description: 'خطة نشر لأيام أو أسابيع', icon: ClipboardList },
  { key: 'calendar', label: 'تقويم', short: 'Calendars', description: 'تقويم محتوى وأحداث قادمة', icon: Calendar },
  { key: 'case_study', label: 'دراسة حالة', short: 'Case Studies', description: 'توثيق تجربة وعرض نتائج', icon: BookOpen },
  { key: 'document', label: 'مستند', short: 'Documents', description: 'ملف أو مستند عام', icon: FileText },
]

export const CONTENT_ITEM_TYPE_BY_KEY: Record<ContentItemType, ContentItemTypeMeta> = Object.fromEntries(
  CONTENT_ITEM_TYPE_META.map((meta) => [meta.key, meta]),
) as Record<ContentItemType, ContentItemTypeMeta>

export function contentItemTypeMeta(type: ContentItemType): ContentItemTypeMeta {
  return CONTENT_ITEM_TYPE_BY_KEY[type]
}

export const CONTENT_ITEM_STATUS_META: Record<ContentItemStatus, { label: string; badge: string }> = {
  draft: { label: 'مسودة', badge: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]' },
  published: { label: 'منشور', badge: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' },
  archived: { label: 'مؤرشف', badge: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]' },
}

export function timeAgo(iso: string): string {
  const en = typeof document !== 'undefined' && document.documentElement.lang === 'en'
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return en ? 'Just now' : 'الآن'
  if (mins < 60) return en ? `${mins} min ago` : `منذ ${mins} دقيقة`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return en ? `${hours}h ago` : `منذ ${hours} ساعة`
  const days = Math.floor(hours / 24)
  if (days < 30) return en ? `${days}d ago` : `منذ ${days} يوم`
  const months = Math.floor(days / 30)
  if (months < 12) return en ? `${months}mo ago` : `منذ ${months} شهر`
  return en ? `${Math.floor(months / 12)}y ago` : `منذ ${Math.floor(months / 12)} سنة`
}

export function formatDate(iso: string): string {
  return fmtDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })
}