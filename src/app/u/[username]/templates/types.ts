export interface TemplateProfile {
  displayName: string | null
  professionalTitle: string | null
  bio: string | null
  avatarUrl: string | null
  username: string
  location: string | null
  skills: string[]
  experience: unknown
  education: unknown
  projects: unknown
  contactLinks: unknown
  portfolioItems: unknown[]
  testimonials: unknown[]
  services: unknown[]
  localized?: unknown
}

export interface TemplateAppearance {
  accentColor: string
  hideBadge: boolean
  sections: Array<{ key: string; visible: boolean }>
  font?: string
  darkBg?: string
  darkCard?: string
  darkText?: string
  lightBg?: string
  lightCard?: string
  lightText?: string
  defaultLanguage?: 'ar' | 'en'
  publicTheme?: 'light' | 'dark'
  lightPrimary?: string
  lightSurface?: string
  lightMuted?: string
  darkPrimary?: string
  darkSurface?: string
  darkMuted?: string
}

// Optional palette override from the live preview (unsaved builder state).
export interface PaletteOverride {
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
}

export interface TemplateProps {
  profile: TemplateProfile
  appearance: TemplateAppearance
  isPro: boolean
  visibleSections: string[]
  lang: 'ar' | 'en'
  theme: 'light' | 'dark'
}

export const DEMO_PROFILE: TemplateProfile = {
  displayName: 'نرمين سعيد',
  professionalTitle: 'كاتبة محتوى | مديرة حسابات',
  bio: 'صانعة محتوى بخبرة أكثر من 5 سنوات في التسويق الرقمي وإدارة الحسابات عبر أسواق متعددة.',
  avatarUrl: null,
  username: 'demo',
  location: 'القاهرة، مصر',
  skills: ['كتابة المحتوى', 'إدارة السوشيال ميديا', 'التسويق الرقمي', 'تحليل البيانات', 'استراتيجية المحتوى'],
  experience: [
    { title: 'كاتبة محتوى أولى', company: 'وكالة سمراي', period: '2023 – حتى الآن', description: 'كتابة محتوى لأكثر من 20 عميل في مجالات متعددة.' },
    { title: 'مديرة حسابات', company: 'وكالة فوكسي', period: '2020 – 2024', description: 'إدارة علاقات العملاء وتنسيق حملات التسويق.' },
    { title: 'متدربة تسويق', company: 'شركة النيل', period: '2019 – 2020', description: 'دعم فريق التسويق وإعداد التقارير الأسبوعية.' },
  ],
  education: [
    { degree: 'بكالوريوس تجارة', institution: 'جامعة القاهرة', fieldOfStudy: 'محاسبة', location: 'القاهرة', startDate: '2015', endDate: '2019', description: 'تخرجت بتقدير جيد جداً.' },
  ],
  projects: [],
  contactLinks: [
    { label: 'email', url: 'mailto:demo@portfoliohub.com' },
    { label: 'linkedin', url: 'https://linkedin.com/in/demo' },
    { label: 'whatsapp', url: 'https://wa.me/201000000000' },
  ],
  portfolioItems: [],
  testimonials: [],
  services: [
    { title: 'كتابة محتوى سوشيال ميديا', description: 'محتوى تسويقي وتفاعلي وتعليمي', price: 'من 500 جنيه' },
    { title: 'استراتيجية محتوى', description: 'خطة محتوى شهرية كاملة', price: 'من 1500 جنيه' },
  ],
}

export const DEMO_APPEARANCE: TemplateAppearance = {
  accentColor: '#522f95',
  hideBadge: false,
  lightPrimary: '#6366f1',
  lightBg: '#ffffff',
  lightSurface: '#f8fafc',
  lightCard: '#ffffff',
  lightText: '#111827',
  lightMuted: '#6b7280',
  darkPrimary: '#818cf8',
  darkBg: '#0b0f1a',
  darkSurface: '#111827',
  darkCard: '#1f2937',
  darkText: '#f9fafb',
  darkMuted: '#9ca3af',
  sections: [
    { key: 'experience', visible: true },
    { key: 'education', visible: true },
    { key: 'skills', visible: true },
    { key: 'projects', visible: true },
    { key: 'services', visible: true },
    { key: 'contact', visible: true },
  ],
}
