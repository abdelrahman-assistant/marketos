/** Human-readable file size, e.g. "2.1 MB". */
import { fmtDate } from '@/lib/format-localized'
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Arabic-formatted date for file cards, e.g. "30 أغسطس 2026". */
export function formatFileDate(iso: string): string {
  return fmtDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })
}