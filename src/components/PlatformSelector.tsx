import { PLATFORM_BRANDS } from './platform-icons'

const platforms = [
  { value: 'instagram', label: 'Instagram', color: '#E4405F' },
  { value: 'facebook', label: 'Facebook', color: '#1877F2' },
  { value: 'linkedin', label: 'LinkedIn', color: '#0A66C2' },
  { value: 'tiktok', label: 'TikTok', color: '#000000' },
  { value: 'x', label: 'X', color: '#000000' },
  { value: 'threads', label: 'Threads', color: '#000000' },
]

export function getPlatformLabel(value: string): string {
  return PLATFORM_BRANDS[value as keyof typeof PLATFORM_BRANDS]?.label || platforms.find((p) => p.value === value)?.label || value
}

export function getPlatformColor(value: string): string {
  return platforms.find((p) => p.value === value)?.color || '#7a7a7a'
}
