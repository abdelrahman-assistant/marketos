export type Theme = 'light' | 'dark'

export interface PaletteInput {
  accentColor?: string
  defaultBg?: string
  defaultSurface?: string
  defaultCard?: string
  defaultText?: string
  defaultMuted?: string
  lightPrimary?: string
  lightBg?: string
  lightSurface?: string
  lightCard?: string
  lightText?: string
  lightMuted?: string
  darkPrimary?: string
  darkBg?: string
  darkSurface?: string
  darkCard?: string
  darkText?: string
  darkMuted?: string
  primaryMode?: 'light' | 'dark'
}

export interface Palette {
  primary: string
  primaryForeground: string
  background: string
  surface: string
  card: string
  text: string
  muted: string
  border: string
}

// WCAG-friendly contrast-aware foreground for the primary color.
export function contrastForeground(hex: string): string {
  const c = hex.replace('#', '')
  let r: number
  let g: number
  let b: number
  if (c.length === 3) {
    r = parseInt(c[0] + c[0], 16)
    g = parseInt(c[1] + c[1], 16)
    b = parseInt(c[2] + c[2], 16)
  } else {
    const full = c.length === 6 ? c : '6366f1'
    r = parseInt(full.slice(0, 2), 16)
    g = parseInt(full.slice(2, 4), 16)
    b = parseInt(full.slice(4, 6), 16)
  }
  if ([r, g, b].some((n) => Number.isNaN(n))) {
    r = 99
    g = 102
    b = 241
  }
  const luminance = 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)
  return luminance > 0.45 ? '#111827' : '#ffffff'
}

function srgb(channel: number): number {
  const s = channel / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function resolvePalette(input: PaletteInput, theme: Theme): Palette {
  const modePrimary = theme === 'light' ? input.lightPrimary : input.darkPrimary
  const primary = modePrimary || input.accentColor || '#6366f1'

  const base =
    theme === 'light'
      ? {
          bg: input.lightBg || input.defaultBg || '#ffffff',
          surface: input.lightSurface || input.defaultSurface || '#f8fafc',
          card: input.lightCard || input.defaultCard || '#ffffff',
          text: input.lightText || input.defaultText || '#111827',
          muted: input.lightMuted || input.defaultMuted || '#6b7280',
        }
      : {
          bg: input.darkBg || input.defaultBg || '#0b0d12',
          surface: input.darkSurface || input.defaultSurface || '#12151c',
          card: input.darkCard || input.defaultCard || '#171b24',
          text: input.darkText || input.defaultText || '#f9fafb',
          muted: input.darkMuted || input.defaultMuted || '#9ca3af',
        }

  return {
    primary,
    primaryForeground: contrastForeground(primary),
    background: base.bg,
    surface: base.surface,
    card: base.card,
    text: base.text,
    muted: base.muted,
    border: theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)',
  }
}

// Builds a CSS custom-property block consumed by the templates.
export function paletteCss(p: Palette, theme: Theme): string {
  const primaryGlow =
    theme === 'dark'
      ? `rgba(${hexRgb(p.primary).join(',')},0.18)`
      : `rgba(${hexRgb(p.primary).join(',')},0.12)`
  return `
    --portfolio-primary: ${p.primary};
    --portfolio-primary-foreground: ${p.primaryForeground};
    --portfolio-background: ${p.background};
    --portfolio-surface: ${p.surface};
    --portfolio-card: ${p.card};
    --portfolio-text: ${p.text};
    --portfolio-muted: ${p.muted};
    --portfolio-border: ${p.border};
    --portfolio-primary-glow: ${primaryGlow};
  `
}

function hexRgb(hex: string): number[] {
  const c = hex.replace('#', '')
  if (c.length === 3) {
    return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)]
  }
  const full = c.length === 6 ? c : '6366f1'
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}
