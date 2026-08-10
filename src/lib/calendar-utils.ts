import { getPlatformColor } from '@/components/PlatformSelector'
import type { Content, PlanningItem } from '@/types'

function hexToRgb(hex: string) {
  const h = hex.replace('#', '')
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  }
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const rs = r / 255; const gs = g / 255; const bs = b / 255
  const rl = rs <= 0.03928 ? rs / 12.92 : ((rs + 0.055) / 1.055) ** 2.4
  const gl = gs <= 0.03928 ? gs / 12.92 : ((gs + 0.055) / 1.055) ** 2.4
  const bl = bs <= 0.03928 ? bs / 12.92 : ((bs + 0.055) / 1.055) ** 2.4
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
}

export function eventTextColor(platform: string) {
  const color = getPlatformColor(platform)
  return contrastTextColor(color)
}

/** Picks black or white text for a given hex background color. */
export function contrastTextColor(hex: string): string {
  return luminance(hex) > 0.5 ? '#1a1a1a' : '#ffffff'
}

export function formatTime(date: string | null) {
  if (!date) return ''
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatPlannedDate(date: string | null) {
  if (!date) return ''
  const d = new Date(date)
  const dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `${dateLabel} · ${formatTime(date)}`
}

export function isSameDay(date: string | null, ref: Date) {
  if (!date) return false
  const d = new Date(date)
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate()
}

export function contentToEvent(c: Content) {
  const platformColor = getPlatformColor(c.platform)
  return {
    id: c.id,
    title: c.title || c.caption || 'Untitled',
    start: c.planned_at || undefined,
    allDay: false as const,
    extendedProps: { content: c },
    backgroundColor: platformColor,
    borderColor: 'transparent',
    textColor: eventTextColor(c.platform),
  }
}

// Planning rows appear on the calendar as "Planned" placeholders (not real posts yet)
export function planningToEvent(item: PlanningItem) {
  const platformColor = getPlatformColor(item.platform)
  return {
    id: `planning:${item.id}`,
    title: item.topic || 'Planned post',
    start: item.planned_date || undefined,
    allDay: false as const,
    extendedProps: { planningItem: item },
    backgroundColor: platformColor,
    borderColor: 'transparent',
    textColor: eventTextColor(item.platform),
    classNames: ['planning-placeholder'],
  }
}
