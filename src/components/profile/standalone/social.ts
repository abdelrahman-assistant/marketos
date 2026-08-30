import type { ContactLink } from '@/lib/portfolio'
import { SOCIAL_TYPES, EMAIL_LABEL } from '@/lib/contact'

export { EMAIL_LABEL }

export const SOCIAL_FIELDS = SOCIAL_TYPES

export function getSocialLink(links: ContactLink[], label: string): string {
  const found = links.find((l) => l.label.toLowerCase() === label.toLowerCase())
  return found?.url ?? ''
}

export function setSocialLink(links: ContactLink[], label: string, raw: string): ContactLink[] {
  const trimmed = raw.trim()
  const others = links.filter((l) => l.label.toLowerCase() !== label.toLowerCase())
  if (!trimmed) return others
  const url =
    label === EMAIL_LABEL && !/^mailto:/i.test(trimmed) ? `mailto:${trimmed}` : trimmed
  return [...others, { label, url }]
}