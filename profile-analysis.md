# Profile System Analysis

## 1. Prisma UserProfile Model (50 lines)

```prisma
model UserProfile {
  id          String   @id @default(uuid())
  userId      String   @unique @map("user_id")
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  username    String   @unique
  displayName String?  @map("display_name")
  bio               String?
  avatarUrl         String?  @map("avatar_url")
  professionalTitle String?  @map("professional_title")
  location          String?  @map("location")
  skills            String[] @default([])
  experience        Json?
  education          Json?
  projects          Json?    @map("projects")
  contactLinks      Json?    @map("contact_links")
  appearance        Json?
  localized         Json?
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  portfolioItems PortfolioItem[]
  testimonials   Testimonial[]
  services       Service[]

  @@map("user_profiles")
}

model PortfolioItem {
  id        String   @id @default(uuid())
  profileId String   @map("profile_id")
  profile   UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  contentId String   @map("content_id")
  content   Content  @relation(fields: [contentId], references: [id], onDelete: Cascade)
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at")

  @@unique([profileId, contentId])
  @@index([profileId])
  @@index([contentId])
  @@map("portfolio_items")
}

model Testimonial {
  id        String   @id @default(uuid())
  profileId String   @map("profile_id")
  profile   UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  author    String
  role      String?
  body      String
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at")
```

## 2. Prisma PortfolioItem Model (20 lines)

```prisma
model PortfolioItem {
  id        String   @id @default(uuid())
  profileId String   @map("profile_id")
  profile   UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  contentId String   @map("content_id")
  content   Content  @relation(fields: [contentId], references: [id], onDelete: Cascade)
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at")

  @@unique([profileId, contentId])
  @@index([profileId])
  @@index([contentId])
  @@map("portfolio_items")
}

model Testimonial {
  id        String   @id @default(uuid())
  profileId String   @map("profile_id")
  profile   UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  author    String
  role      String?
```

## 3. Prisma Testimonial Model (15 lines)

```prisma
model Testimonial {
  id        String   @id @default(uuid())
  profileId String   @map("profile_id")
  profile   UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  author    String
  role      String?
  body      String
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@index([profileId])
  @@map("testimonials")
}

model Service {
```

## 4. Prisma Service Model (15 lines)

```prisma
model Service {
  id          String   @id @default(uuid())
  profileId   String   @map("profile_id")
  profile     UserProfile @relation(fields: [profileId], references: [id], onDelete: Cascade)
  title       String
  description String?
  price       String?
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  @@index([profileId])
  @@map("services")
}
```

## 5. ProfileBuilder.tsx Line Count

```
787 src/components/profile/standalone/ProfileBuilder.tsx
```

## 6. ProfileBuilder.tsx First 100 Lines

```tsx
'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent as ReactMouseEvent } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Monitor,
  Smartphone,
  Tablet,
  Eye,
  X,
  Check,
  Loader2,
  Plus,
  GripVertical,
  User,
  Info,
  FolderKanban,
  Wrench,
  Briefcase,
  GraduationCap,
  Mail,
  Link2,
  ExternalLink,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { ProfilePreview } from './ProfilePreview'
import { PublicPreview } from './PublicPreview'
import { buildLiveDraft } from './livePreview'
import { CVImportButton, type ExtractedCV } from '@/components/profile/CVImportButton'
import { ProfileStepper, type StepDef } from './ProfileStepper'
import { HeroStep } from './steps/HeroStep'
import { AboutStep } from './steps/AboutStep'
import { ProjectsStep } from './steps/ProjectsStep'
import { SkillsStep } from './steps/SkillsStep'
import { ExperienceStep } from './steps/ExperienceStep'
import { EducationStep } from './steps/EducationStep'
import { ContactStep } from './steps/ContactStep'
import { AppearanceStep } from '@/components/profile/steps/AppearanceStep'
import { profileToState, type ProfileFormState, type SaveStatus } from './types'
import type { Appearance, ProfileView } from '@/lib/portfolio'

const ALL_SECTIONS: (StepDef & { required: boolean })[] = [
  { key: 'hero', label: 'Hero', icon: <User className="h-3.5 w-3.5" />, required: true },
  { key: 'about', label: 'About', icon: <Info className="h-3.5 w-3.5" />, required: false },
  { key: 'projects', label: 'المشاريع', icon: <FolderKanban className="h-3.5 w-3.5" />, required: false },
  { key: 'skills', label: 'المهارات', icon: <Wrench className="h-3.5 w-3.5" />, required: false },
  { key: 'experience', label: 'الخبرات', icon: <Briefcase className="h-3.5 w-3.5" />, required: false },
  { key: 'education', label: 'التعليم', icon: <GraduationCap className="h-3.5 w-3.5" />, required: false },
  { key: 'contact', label: 'روابط التواصل', icon: <Mail className="h-3.5 w-3.5" />, required: true },
  { key: 'appearance', label: 'المظهر والقالب', icon: <Sparkles className="h-3.5 w-3.5" />, required: true },
]

const STEPS: StepDef[] = ALL_SECTIONS.map((s) => ({ key: s.key, label: s.label, icon: s.icon }))

function buildStepsFromAppearance(appearance: Appearance | null): StepDef[] {
  const saved = (appearance as { sections?: Array<{ key: string; visible: boolean }> } | null)?.sections
  if (!saved || saved.length === 0) return STEPS

  const knownKeys = new Set(ALL_SECTIONS.map((s) => s.key))
  const withoutRequired = saved
    .filter((s) => knownKeys.has(s.key) && s.visible)
    .map((s) => ALL_SECTIONS.find((a) => a.key === s.key)!)
    .filter((s) => s.key !== 'hero' && s.key !== 'contact')
  const hero = ALL_SECTIONS.find((s) => s.key === 'hero')!
  const contact = ALL_SECTIONS.find((s) => s.key === 'contact')!
  const appearanceStep = ALL_SECTIONS.find((s) => s.key === 'appearance')!
  return [hero, ...withoutRequired, contact, appearanceStep]
}

export function ProfileBuilder({ profile, workspaceId, isPro }: { profile: ProfileView; workspaceId: string; isPro: boolean }) {
  const [state, setState] = useState<ProfileFormState>(() => profileToState(profile))
  const [steps, setSteps] = useState<StepDef[]>(() => buildStepsFromAppearance(profile.appearance))
  const [current, setCurrent] = useState(0)
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({})
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [addOpen, setAddOpen] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [leftWidth, setLeftWidth] = useState(420)
  const [rightWidth, setRightWidth] = useState(280)
  const [copied, setCopied] = useState(false)
  const [editorLang, setEditorLang] = useState<'ar' | 'en'>('ar')
  const [previewLang, setPreviewLang] = useState<'ar' | 'en'>(
    (profile.appearance as { defaultLanguage?: 'ar' | 'en' } | null)?.defaultLanguage ?? 'ar',
  )
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>(
    (profile.appearance as { publicTheme?: 'light' | 'dark' } | null)?.publicTheme ?? 'dark',
  )

  const firstRun = useRef(true)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const resize = useRef<{ which: 'left' | 'right'; startX: number; startW: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saving = useRef(false)
  const queued = useRef<ProfileFormState | null>(null)
```

## 7. Navigation (profile/media references)

```
  { href: '/media', label: 'Files', icon: FolderOpen },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/plans', label: 'Plans', icon: CreditCard, requiredCapability: 'workspace:manage' },
  { href: '/settings', label: 'Settings', icon: Settings, requiredCapability: 'workspace:manage' },
  { href: '/admin', label: 'Admin', icon: ShieldCheck, requiresPlatformAdmin: true },
]
--
      { href: 'media', label: 'Files', icon: FolderOpen },
    ],
  },
  {
    label: 'Strategy',
    items: [
--
      { href: '/profile', label: 'بروفايلي', icon: SquareUser },
      { href: 'settings', label: 'Workspace Settings', icon: Settings, requiredCapability: 'workspace:settings' },
      { href: 'settings/billing', label: 'Billing', icon: CreditCard, requiredCapability: 'workspace:manage' },
    ],
  },
]
```

## 8. ls src/app/workspace/[id]/profile/

```
ls: cannot access 'src/app/workspace/[id]/profile/': No such file or directory
```

## 9. cat src/app/workspace/[id]/profile/page.tsx

```
cat: 'src/app/workspace/[id]/profile/page.tsx': No such file or directory
```

## 10. API Route Profile (first 80 lines)

```ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { normalizeContactUrl } from '@/lib/contact'
import {
  getOrCreateProfile,
  getProfileByUserId,
  PRO_PLAN_NAME,
  type ProfileInput,
} from '@/lib/portfolio'

function isProFromPlan(name?: string): boolean {
  return name?.toLowerCase() === PRO_PLAN_NAME
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
}

async function defaultUsername(user: { displayName?: string | null; email?: string | null }): Promise<string> {
  let candidate = slugify(user.displayName || user.email?.split('@')[0] || 'user') || 'user'
  if (candidate.length < 3) candidate = (candidate + 'user').slice(0, 30)
  const exists = async (u: string) => !!(await prisma.userProfile.findUnique({ where: { username: u } }))
  if (!(await exists(candidate))) return candidate
  let attempt = 0
  while (attempt < 10) {
    const withSuffix = `${candidate}-${Math.floor(1000 + Math.random() * 9000)}`
    if (!(await exists(withSuffix))) return withSuffix
    attempt++
  }
  return `${candidate}-${Math.floor(1000 + Math.random() * 9000)}${Math.floor(1000 + Math.random() * 9000)}`
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const profile = await getOrCreateProfile(user)
  // All features unlocked for all users as requested
  return NextResponse.json({ profile, isPro: true })
}

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const profile = await getOrCreateProfile(user)
  return NextResponse.json({ profile, isPro: true }, { status: 201 })
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: ProfileInput
  try {
    body = (await request.json()) as ProfileInput
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  try {
    // Step 1: upsert the UserProfile scalar fields
    const data: any = {}
    if (body.localized && typeof body.localized === 'object') {
      const loc = body.localized as any
      const ar = (field: string) => {
        const v = loc[field]
        if (v && typeof v === 'object') return String(v.ar ?? '')
        return String(v ?? '')
      }
```

## 11. ls src/app/u/[username]/

```
page.tsx
PasswordGate.tsx
templates
```

## 12. ls src/app/u/[username]/templates/

```
ArabicPro.tsx
ClassicDark.tsx
i18n.ts
MinimalLight.tsx
theme.ts
types.ts
```

## 13. types.ts (standalone)

```ts
import type { ProfileExperience, ProfileEducation, ContactLink, ProfileView, Appearance, ProjectItem } from '@/lib/portfolio'
import { toLString, toLStringArray, type Lang, type LString } from './i18n'

export type { ProfileExperience, ProfileEducation, ContactLink, ProjectItem } from '@/lib/portfolio'

export interface ProfileFormState {
  username: string
  displayName: LString
  professionalTitle: LString
  location: LString
  bio: LString
  avatarUrl: string
  skills: { ar: string[]; en: string[] }
  experience: ProfileExperience[]
  education: ProfileEducation[]
  projects: ProjectItem[]
  contactLinks: ContactLink[]
  appearance: Appearance | null
}

export function profileToState(profile: ProfileView): ProfileFormState {
  const loc = profile.localized
  const scalar = (k: 'displayName' | 'professionalTitle' | 'bio' | 'location'): LString => {
    const v = loc?.[k] as Partial<LString> | undefined
    return {
      ar: v?.ar ?? profile[k] ?? '',
      en: v?.en ?? '',
    }
  }
  return {
    username: profile.username ?? '',
    displayName: scalar('displayName'),
    professionalTitle: scalar('professionalTitle'),
    location: scalar('location'),
    bio: scalar('bio'),
    avatarUrl: profile.avatarUrl ?? '',
    skills: loc?.skills ?? toLStringArray(profile.skills),
    experience: (profile.experience ?? []).map((e) => ({ ...e })),
    education: (profile.education ?? []).map((e) => ({ ...e })),
    projects: (profile.projects ?? []).map((p) => ({ ...p })),
    contactLinks: profile.contactLinks ?? [],
    appearance: profile.appearance ?? null,
  }
}

export { toLString, toLStringArray }
export type { Lang, LString }

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'
```

## 14. All .tsx files under src/components/profile

```
src/components/profile/CVImportButton.tsx
src/components/profile/ProjectCard.tsx
src/components/profile/standalone/controls.tsx
src/components/profile/standalone/ImageUpload.tsx
src/components/profile/standalone/ProfileBuilder.tsx
src/components/profile/standalone/ProfilePreview.tsx
src/components/profile/standalone/ProfileStepper.tsx
src/components/profile/standalone/PublicPreview.tsx
src/components/profile/standalone/SafeImage.tsx
src/components/profile/standalone/steps/AboutStep.tsx
src/components/profile/standalone/steps/ContactStep.tsx
src/components/profile/standalone/steps/EducationStep.tsx
src/components/profile/standalone/steps/ExperienceStep.tsx
src/components/profile/standalone/steps/HeroStep.tsx
src/components/profile/standalone/steps/ProjectsStep.tsx
src/components/profile/standalone/steps/SkillsStep.tsx
src/components/profile/steps/AppearanceStep.tsx
```

## 15. ClassicDark.tsx (first 120 lines)

```tsx
'use client'

import { Fragment, useState, type ReactNode, type CSSProperties } from 'react'
import type { TemplateProps } from './types'
import { normalizeContactUrl } from '@/lib/contact'
import { pick, pickArr, type Lang, type Theme, type LStringLike } from './i18n'
import { resolvePalette, paletteCss } from './theme'

function pickLocalArr(lang: Lang, localized: Record<string, LStringLike | string | null | undefined>, key: string, legacy: unknown): string[] {
  const v = localized[key] as { ar?: string[]; en?: string[] } | string[] | undefined
  const arr = pickArr(lang, v)
  if (arr.length) return arr
  if (Array.isArray(legacy)) return legacy.map(String)
  return []
}

function getInitials(name?: string | null, username?: string): string {
  const text = (name || username || 'U').trim()
  const parts = text.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}.${parts[1].charAt(0)}`
  }
  return text.charAt(0).toUpperCase()
}

function getPlatformIconClass(platform?: string): string {
  const p = (platform || '').toLowerCase()
  if (p.includes('youtube')) return 'fab fa-youtube'
  if (p.includes('instagram')) return 'fab fa-instagram'
  if (p.includes('facebook')) return 'fab fa-facebook'
  if (p.includes('twitter') || p.includes('x')) return 'fab fa-x-twitter'
  if (p.includes('linkedin')) return 'fab fa-linkedin'
  if (p.includes('tiktok')) return 'fab fa-tiktok'
  if (p.includes('github')) return 'fab fa-github'
  return 'fas fa-globe'
}

function getContactIconClass(label?: string): string {
  const l = (label || '').toLowerCase()
  if (l.includes('whatsapp') || l.includes('واتساب')) return 'fab fa-whatsapp'
  if (l.includes('email') || l.includes('بريد') || l.includes('gmail')) return 'fas fa-envelope'
  if (l.includes('instagram') || l.includes('انستغرام')) return 'fab fa-instagram'
  if (l.includes('linkedin') || l.includes('لينكد')) return 'fab fa-linkedin'
  if (l.includes('facebook') || l.includes('فيسبوك')) return 'fab fa-facebook'
  if (l.includes('tiktok') || l.includes('تيك')) return 'fab fa-tiktok'
  if (l.includes('twitter') || l.includes('تويتر') || l.includes('x')) return 'fab fa-x-twitter'
  if (l.includes('phone') || l.includes('هاتف') || l.includes('جوال')) return 'fas fa-phone'
  return 'fas fa-link'
}

export default function ClassicDarkTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
  lang: langProp,
  theme: themeProp,
}: TemplateProps) {
  const [lang, setLang] = useState<Lang>(langProp || 'ar')
  const [theme, setTheme] = useState<Theme>(themeProp || 'dark')

  const palette = resolvePalette(appearance, theme)
  const accentFg = palette.primaryForeground
  const dark = theme === 'dark'
  const initials = getInitials(profile.displayName, profile.username)
  const hideBadge = appearance.hideBadge === true && isPro

  const loc = (profile.localized && typeof profile.localized === 'object' ? profile.localized : {}) as Record<string, LStringLike | string | null | undefined>
  const displayName = pick(lang, loc.displayName) || profile.displayName || profile.username
  const professionalTitle = pick(lang, loc.professionalTitle) || profile.professionalTitle || null
  const bio = pick(lang, loc.bio) || profile.bio || null
  const location = pick(lang, loc.location) || profile.location || null
  const skills = pickLocalArr(lang, loc, 'skills', profile.skills)

  const contactLinks = (Array.isArray(profile.contactLinks)
    ? (profile.contactLinks as Array<{ label?: string; url?: string }>)
    : []
  ).filter((c) => c && typeof c === 'object')
  const safeContacts = contactLinks
    .map((c) => ({ label: c.label ?? '', url: normalizeContactUrl(c) }))
    .filter((c) => c.url)
  const hasContact = safeContacts.length > 0
  const contactEmail = (safeContacts.find((c) => (c.label || '').toLowerCase().includes('email'))?.url || '')
    .replace(/^mailto:/i, '')
    .trim()

  const portfolioItems = (Array.isArray(profile.portfolioItems) ? profile.portfolioItems : []) as Array<{ id?: string; content?: { title?: string; caption?: string; mediaUrls?: string[]; platform?: string } }>

  const realProjects = (Array.isArray(profile.projects) ? profile.projects : [])
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
      const raw = p as Record<string, LStringLike | string | null | undefined>
      return {
        id: String(raw.id ?? ''),
        title: pick(lang, raw.title),
        imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
        description: pick(lang, raw.description),
        projectLink: String(raw.projectLink ?? ''),
        tags: Array.isArray(raw.tags) ? (raw.tags as unknown[]).map((t) => String(t)) : [],
      }
    })

  const testimonials = (Array.isArray(profile.testimonials) ? profile.testimonials : []) as Array<{ id?: string; author?: string; role?: string; body?: string }>
  const services = (Array.isArray(profile.services) ? profile.services : []) as Array<{ id?: string; title?: string; description?: string; price?: string }>

  const hasBio = Boolean(bio)
  const hasSkills = skills.some((s) => s.trim())
  const hasProjects = realProjects.length > 0 || portfolioItems.length > 0

  const rawExperience = Array.isArray(profile.experience)
    ? (profile.experience as unknown[]).filter((e) => e && typeof e === 'object') as Record<string, LStringLike | string | null | undefined>[]
    : []
  const rawEducation = Array.isArray(profile.education)
    ? (profile.education as unknown[]).filter((e) => e && typeof e === 'object') as Record<string, LStringLike | string | null | undefined>[]
    : []

  const experiences = rawExperience.map((e) => ({
    title: pick(lang, e.jobTitle) || pick(lang, e.title),
    company: pick(lang, e.company),
    location: pick(lang, e.location),
```
