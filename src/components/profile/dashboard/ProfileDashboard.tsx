'use client'

import { useState } from 'react'
import {
  Eye,
  Rocket,
  Link2,
  FileText,
  FolderKanban,
  Settings,
  Plus,
  Trash2,
  Check,
  Loader2,
  User,
  Info,
  Wrench,
  Briefcase,
  GraduationCap,
  Mail,
  Package,
  Users,
  BarChart3,
  MessageSquare,
  Megaphone,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  ExternalLink,
  Copy,
  Layout,
  Columns2,
  Smartphone,
  EyeOff,
  MoveUp,
  MoveDown,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { ProjectManager, type ProjectPage } from './ProjectManager'
import { AppearanceSettings } from './AppearanceSettings'
import { SectionForm, type PageSection } from './SectionForm'
import { LivePreviewFrame } from './LivePreviewFrame'
import type { ProfileView } from '@/lib/portfolio'

interface ProfilePage {
  id: string
  title: string
  slug: string
  pageOrder: number
  isPublished: boolean
  sections: PageSection[]
}

const SECTION_META: Record<
  string,
  {
    icon: LucideIcon
    color: string
    title: string
    category: 'identity' | 'showcase' | 'trust' | 'connect' | 'custom'
    description: string
  }
> = {
  hero: {
    icon: User,
    color: '#6366f1',
    title: 'الواجهة الرئيسية (Hero)',
    category: 'identity',
    description: 'الاسم الكامل، المسمى الوظيفي، الصورة الشخصية والنبذة الترحيبية',
  },
  about: {
    icon: Info,
    color: '#06b6d4',
    title: 'نبذة عني (About)',
    category: 'identity',
    description: 'سيرة ذاتية مفصلة ورؤيتك وقصتك المهنية',
  },
  skills: {
    icon: Wrench,
    color: '#f59e0b',
    title: 'المهارات والتقنيات (Skills)',
    category: 'showcase',
    description: 'قائمة المهارات والتقنيات والأدوات التي تتقنها في بطاقات تفاعلية',
  },
  experience: {
    icon: Briefcase,
    color: '#10b981',
    title: 'الخبرة المهنية (Experience)',
    category: 'showcase',
    description: 'التسلسل الزمني للوظائف والأعمال والمسؤوليات السابقة',
  },
  education: {
    icon: GraduationCap,
    color: '#8b5cf6',
    title: 'التعليم والشهادات (Education)',
    category: 'showcase',
    description: 'المؤهلات الأكاديمية والشهادات المهنية والتخصصات',
  },
  projects_grid: {
    icon: FolderKanban,
    color: '#f97316',
    title: 'شبكة المشاريع (Projects Grid)',
    category: 'showcase',
    description: 'عرض تلقائي للمشاريع المضافة مع الصور وروابط المعاينة',
  },
  services: {
    icon: Package,
    color: '#14b8a6',
    title: 'الخدمات والباقات (Services)',
    category: 'showcase',
    description: 'قائمة الخدمات التي تقدمها مع التفاصيل والأسعار المقترحة',
  },
  team: {
    icon: Users,
    color: '#a78bfa',
    title: 'فريق العمل (Team)',
    category: 'trust',
    description: 'استعراض أعضاء الفريق ومسمياتهم الوظيفية وصورهم الشخصية',
  },
  stats: {
    icon: BarChart3,
    color: '#34d399',
    title: 'الأرقام والإحصائيات (Stats)',
    category: 'trust',
    description: 'أرقام وإنجازات تعكس حجم أعمالك وسنوات خبرتك ومشاريعك',
  },
  testimonials: {
    icon: MessageSquare,
    color: '#fb923c',
    title: 'آراء وتوصيات العملاء (Testimonials)',
    category: 'trust',
    description: 'شهادات وتوصيات تثبت مصداقية وجودة أعمالك',
  },
  contact: {
    icon: Mail,
    color: '#ec4899',
    title: 'روابط التواصل (Contact)',
    category: 'connect',
    description: 'أزرار التواصل المباشر عبر واتساب، الإيميل وحسابات التواصل',
  },
  cta_banner: {
    icon: Megaphone,
    color: '#f43f5e',
    title: 'شريط دعوة لإجراء (CTA Banner)',
    category: 'connect',
    description: 'شريط بارز يجذب انتباه الزوار لاتخاذ خطوة مثل التواصل أو حجز موعد',
  },
  custom: {
    icon: FileText,
    color: '#94a3b8',
    title: 'قسم مخصص (Custom Section)',
    category: 'custom',
    description: 'مساحة حرة لإضافة نصوص وروابط وعناوين مخصصة بحرية',
  },
}

function getSectionSummary(section: PageSection): string {
  const c = section.content || {}
  switch (section.sectionType) {
    case 'hero':
      return c.displayName ? `${c.displayName} · ${c.professionalTitle || 'محترف'}` : 'لم يتم إدخال بيانات الاسم بعد'
    case 'about':
      return typeof c.content === 'string' && c.content ? `${c.content.slice(0, 45)}...` : 'نبذة تعريفية'
    case 'skills':
      return Array.isArray(c.skills) && c.skills.length > 0 ? `${c.skills.length} مهارات مسجلة` : 'أضف مهاراتك'
    case 'contact':
      return Array.isArray(c.contactLinks) && c.contactLinks.length > 0 ? `${c.contactLinks.length} روابط تواصل` : 'أضف وسائل التواصل'
    case 'services':
      return Array.isArray(c.services) && c.services.length > 0 ? `${c.services.length} خدمات معروضة` : 'أضف باقاتك وخدماتك'
    case 'stats':
      return Array.isArray(c.stats) && c.stats.length > 0 ? `${c.stats.length} مؤشرات وإحصائيات` : 'أضف أرقامك القياسية'
    case 'team':
      return Array.isArray(c.members) && c.members.length > 0 ? `${c.members.length} أعضاء فريق` : 'أضف أفراد الفريق'
    case 'experience':
      return Array.isArray(c.items) && c.items.length > 0 ? `${c.items.length} خبرات وظيفية` : 'أضف تجاربك المهنية'
    case 'education':
      return Array.isArray(c.items) && c.items.length > 0 ? `${c.items.length} مؤهلات تعليمية` : 'أضف مؤهلاتك'
    case 'projects_grid':
      return 'تستعرض مشاريعك من تبويب المشاريع'
    case 'cta_banner':
      return typeof c.headline === 'string' && c.headline ? c.headline : 'دعوة للتواصل وحجز الخدمات'
    default:
      return 'قسم مخصص'
  }
}

interface ProfileDashboardProps {
  profile: ProfileView
  pages: ProfilePage[]
  projectPages: ProjectPage[]
  username: string
}

export function ProfileDashboard({
  profile,
  pages: initialPages,
  projectPages: initialProjects,
  username,
}: ProfileDashboardProps) {
  const { toast } = useToast()

  // Main navigation & view mode
  const [view, setView] = useState<'pages' | 'projects' | 'settings'>('pages')
  const [previewLayout, setPreviewLayout] = useState<'editor' | 'split' | 'preview'>('split')

  // Pages & Sections state
  const [pages, setPages] = useState<ProfilePage[]>(initialPages)
  const [selectedPageIdx, setSelectedPageIdx] = useState(0)
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null)

  // Projects state
  const [projects, setProjects] = useState<ProjectPage[]>(initialProjects)

  // Modals & Action states
  const [copied, setCopied] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [showSectionPicker, setShowSectionPicker] = useState(false)

  // Add Page modal
  const [showAddPageModal, setShowAddPageModal] = useState(false)
  const [newPageTitle, setNewPageTitle] = useState('')
  const [creatingPage, setCreatingPage] = useState(false)

  // Delete Section dialog
  const [deleteSectionId, setDeleteSectionId] = useState<string | null>(null)
  const [deletingSection, setDeletingSection] = useState(false)

  // Delete Page dialog
  const [deletePageId, setDeletePageId] = useState<string | null>(null)
  const [deletingPage, setDeletingPage] = useState(false)

  const selectedPage = view === 'pages' ? pages[selectedPageIdx] || pages[0] : null
  const publishedCount = pages.filter((p) => p.isPublished).length

  // Quick Copy
  const handleCopyLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://marketos.app'
    await navigator.clipboard.writeText(`${origin}/u/${username}`)
    setCopied(true)
    toast('success', 'تم نسخ رابط ملفك التعريفي')
    setTimeout(() => setCopied(false), 2000)
  }

  // Publish changes
  const handlePublish = async () => {
    setPublishing(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (res.ok) {
        toast('success', 'تم نشر التحديثات على موقعك بنجاح!')
      } else {
        toast('error', 'تعذر نشر التحديثات')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء النشر')
    } finally {
      setPublishing(false)
    }
  }

  // Add Section
  const handleAddSection = async (sectionType: string) => {
    if (!selectedPage) return
    const res = await fetch(`/api/profile/pages/${selectedPage.id}/sections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sectionType, content: {} }),
    })
    if (res.ok) {
      const { section } = await res.json()
      setPages((prev) =>
        prev.map((p) => (p.id === selectedPage.id ? { ...p, sections: [...p.sections, section] } : p)),
      )
      setExpandedSectionId(section.id)
      setShowSectionPicker(false)
      toast('success', 'تمت إضافة القسم')
    } else {
      toast('error', 'فشل إضافة القسم')
    }
  }

  // Update Section
  const handleSectionUpdate = async (sectionId: string, content: Record<string, unknown>) => {
    if (!selectedPage) return
    const res = await fetch(`/api/profile/pages/${selectedPage.id}/sections/${sectionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    })
    if (res.ok) {
      setPages((prev) =>
        prev.map((p) =>
          p.id === selectedPage.id
            ? {
                ...p,
                sections: p.sections.map((s) => (s.id === sectionId ? { ...s, content } : s)),
              }
            : p,
        ),
      )
      setExpandedSectionId(null)
      toast('success', 'تم حفظ محتوى القسم')
    } else {
      toast('error', 'فشل حفظ محتوى القسم')
    }
  }

  // Delete Section
  const confirmDeleteSection = async () => {
    if (!selectedPage || !deleteSectionId) return
    setDeletingSection(true)
    try {
      const res = await fetch(`/api/profile/pages/${selectedPage.id}/sections/${deleteSectionId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setPages((prev) =>
          prev.map((p) =>
            p.id === selectedPage.id
              ? { ...p, sections: p.sections.filter((s) => s.id !== deleteSectionId) }
              : p,
          ),
        )
        if (expandedSectionId === deleteSectionId) setExpandedSectionId(null)
        toast('success', 'تم حذف القسم بنجاح')
      } else {
        toast('error', 'فشل حذف القسم')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء حذف القسم')
    } finally {
      setDeletingSection(false)
      setDeleteSectionId(null)
    }
  }

  // Move Section Up or Down
  const handleMoveSection = async (sectionId: string, direction: 'up' | 'down') => {
    if (!selectedPage) return
    const sections = [...selectedPage.sections]
    const idx = sections.findIndex((s) => s.id === sectionId)
    if (idx === -1) return
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= sections.length) return

    // Swap
    const temp = sections[idx]
    sections[idx] = sections[targetIdx]
    sections[targetIdx] = temp

    // Re-index sectionOrder
    const reordered = sections.map((s, i) => ({ ...s, sectionOrder: i }))

    // Optimistic update
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPage.id ? { ...p, sections: reordered } : p)),
    )

    // Sync to backend
    try {
      await fetch(`/api/profile/pages/${selectedPage.id}/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sections: reordered.map((s) => ({ id: s.id, sectionOrder: s.sectionOrder })),
        }),
      })
    } catch {
      // ignore
    }
  }

  // Add Page
  const handleCreatePage = async () => {
    if (!newPageTitle.trim()) return
    setCreatingPage(true)
    try {
      const res = await fetch('/api/profile/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newPageTitle.trim() }),
      })
      if (res.ok) {
        const { page } = await res.json()
        setPages((prev) => [...prev, page])
        setSelectedPageIdx(pages.length)
        setShowAddPageModal(false)
        setNewPageTitle('')
        toast('success', 'تم إنشاء الصفحة الجديدة')
      } else {
        toast('error', 'تعذر إنشاء الصفحة')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء إنشاء الصفحة')
    } finally {
      setCreatingPage(false)
    }
  }

  // Toggle Page Publish Status
  const handleTogglePagePublish = async (pageId: string, current: boolean) => {
    setPages((prev) =>
      prev.map((p) => (p.id === pageId ? { ...p, isPublished: !current } : p)),
    )
    try {
      await fetch(`/api/profile/pages/${pageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !current }),
      })
      toast('success', !current ? 'تم تفعيل نشر الصفحة' : 'تم تحويل الصفحة إلى مسودة')
    } catch {
      setPages((prev) =>
        prev.map((p) => (p.id === pageId ? { ...p, isPublished: current } : p)),
      )
    }
  }

  // Delete Page
  const confirmDeletePage = async () => {
    if (!deletePageId || pages.length <= 1) return
    setDeletingPage(true)
    try {
      const res = await fetch(`/api/profile/pages/${deletePageId}`, { method: 'DELETE' })
      if (res.ok) {
        setPages((prev) => prev.filter((p) => p.id !== deletePageId))
        setSelectedPageIdx(0)
        toast('success', 'تم حذف الصفحة بنجاح')
      } else {
        toast('error', 'فشل حذف الصفحة')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء حذف الصفحة')
    } finally {
      setDeletingPage(false)
      setDeletePageId(null)
    }
  }

  return (
    <div className="flex h-full w-full flex-col bg-[var(--color-page)] overflow-hidden">
      {/* ────────── Command Top Bar ────────── */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-5 shadow-xs">
        {/* Left: Identity Pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1 pe-3 ps-1">
            <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <span>{(profile.displayName || username || 'U').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold leading-tight text-[var(--color-text-primary)]">
                {profile.displayName || username}
              </span>
              <span className="text-[10px] text-[var(--color-text-muted)] dir-ltr leading-tight">
                @{username}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>نشط ومنشور</span>
          </div>
        </div>

        {/* Center: Segmented Navigation Switcher */}
        <div className="flex items-center rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-1">
          <button
            type="button"
            onClick={() => {
              setView('pages')
              setExpandedSectionId(null)
            }}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold transition-all ${
              view === 'pages'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>الصفحات والأقسام</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setView('projects')
              setExpandedSectionId(null)
            }}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold transition-all ${
              view === 'projects'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span>معرض المشاريع</span>
            <span className="rounded-full bg-[var(--color-primary)]/10 px-1.5 py-0.2 text-[10px] text-[var(--color-primary)]">
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setView('settings')
              setExpandedSectionId(null)
            }}
            className={`flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold transition-all ${
              view === 'settings'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>المظهر والإعدادات</span>
          </button>
        </div>

        {/* Right: Layout Switcher & Primary Action */}
        <div className="flex items-center gap-2">
          {view === 'pages' && (
            <div className="hidden lg:flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
              <button
                type="button"
                title="محرر كامل بدون معاينة"
                onClick={() => setPreviewLayout('editor')}
                className={`p-1.5 rounded-[var(--radius-sm)] transition-colors ${
                  previewLayout === 'editor'
                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Layout className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="عرض مقسم: محرر مع معاينة حية متزامنة"
                onClick={() => setPreviewLayout('split')}
                className={`p-1.5 rounded-[var(--radius-sm)] transition-colors ${
                  previewLayout === 'split'
                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="معاينة كاملة للموقع"
                onClick={() => setPreviewLayout('preview')}
                className={`p-1.5 rounded-[var(--radius-sm)] transition-colors ${
                  previewLayout === 'preview'
                    ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <Button variant="ghost" size="sm" onClick={handleCopyLink} className="gap-1.5 text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--color-success)]" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">نسخ الرابط</span>
          </Button>

          <a
            href={`/u/${username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">زيارة الموقع</span>
          </a>

          <Button size="sm" onClick={handlePublish} disabled={publishing} className="gap-1.5 text-xs px-4">
            {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            <span>نشر التغييرات</span>
          </Button>
        </div>
      </header>

      {/* ────────── Main Workspace Body ────────── */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* VIEW 1: PAGES & SECTIONS BUILDER */}
        {view === 'pages' && (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {/* Left Sidebar: Pages Tree */}
            {previewLayout !== 'preview' && (
              <aside className="flex w-64 shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface)]">
                {/* Pages Header */}
                <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--color-text-primary)]">صفحات الموقع</span>
                    <span className="rounded-full bg-[var(--color-surface-secondary)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--color-text-muted)]">
                      {pages.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    title="إضافة صفحة جديدة"
                    onClick={() => setShowAddPageModal(true)}
                    className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Pages List */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {pages.map((page, idx) => {
                    const isSelected = idx === selectedPageIdx
                    return (
                      <div
                        key={page.id}
                        onClick={() => {
                          setSelectedPageIdx(idx)
                          setExpandedSectionId(null)
                        }}
                        className={`group relative flex items-center justify-between rounded-[var(--radius-md)] p-2.5 text-xs transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-bold border border-[var(--color-primary)]/25'
                            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{page.title}</span>
                          {page.slug === 'home' && (
                            <span className="rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] px-1 py-0.2 text-[9px] text-[var(--color-text-muted)]">
                              الرئيسية
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-[var(--color-text-muted)]">
                            {page.sections.length}
                          </span>

                          <button
                            type="button"
                            title={page.isPublished ? 'منشورة - انقر للتحويل إلى مسودة' : 'مسودة - انقر للنشر'}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleTogglePagePublish(page.id, page.isPublished)
                            }}
                            className={`h-2 w-2 rounded-full transition-colors ${
                              page.isPublished ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-600'
                            }`}
                          />

                          {pages.length > 1 && (
                            <button
                              type="button"
                              title="حذف الصفحة"
                              onClick={(e) => {
                                e.stopPropagation()
                                setDeletePageId(page.id)
                              }}
                              className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-opacity"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Add Page CTA button */}
                <div className="border-t border-[var(--color-border)] p-3">
                  <button
                    type="button"
                    onClick={() => setShowAddPageModal(true)}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>إضافة صفحة جديدة</span>
                  </button>
                </div>
              </aside>
            )}

            {/* Center Canvas: Active Page Sections */}
            {previewLayout !== 'preview' && selectedPage && (
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[var(--color-page)] p-6">
                {/* Active Page Header Banner */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[var(--color-text-primary)]">{selectedPage.title}</h2>
                      <span className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-mono text-[var(--color-text-muted)] dir-ltr">
                        /u/{username}{selectedPage.slug === 'home' ? '' : `/${selectedPage.slug}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      تحتوي هذه الصفحة على {selectedPage.sections.length} أقسام. يمكنك إعادة ترتيبها وتعديل محتواها بسهولة.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePagePublish(selectedPage.id, selectedPage.isPublished)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                        selectedPage.isPublished
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${selectedPage.isPublished ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                      <span>{selectedPage.isPublished ? 'منشورة للعامة' : 'مسودة خاصة'}</span>
                    </button>

                    <Button size="sm" onClick={() => setShowSectionPicker(true)} className="gap-1.5 text-xs">
                      <Plus className="h-3.5 w-3.5" />
                      إضافة قسم
                    </Button>
                  </div>
                </div>

                {/* Sections List */}
                {selectedPage.sections.length > 0 ? (
                  <div className="space-y-3">
                    {selectedPage.sections.map((section, sIndex) => {
                      const meta = SECTION_META[section.sectionType] || SECTION_META.custom
                      const Icon = meta.icon
                      const isExpanded = expandedSectionId === section.id
                      const summary = getSectionSummary(section)

                      return (
                        <div
                          key={section.id}
                          className={`overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--color-surface)] transition-all duration-200 ${
                            isExpanded
                              ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20 shadow-md'
                              : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/40 shadow-xs'
                          }`}
                        >
                          {/* Card Header Bar */}
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setExpandedSectionId(isExpanded ? null : section.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setExpandedSectionId(isExpanded ? null : section.id)
                              }
                            }}
                            className="flex w-full cursor-pointer items-center justify-between p-4 text-right select-none"
                          >
                            <div className="flex items-center gap-3.5 overflow-hidden">
                              <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
                                style={{ backgroundColor: `${meta.color}15`, color: meta.color }}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="truncate">
                                <div className="flex items-center gap-2">
                                  <h3 className="text-xs font-bold text-[var(--color-text-primary)]">
                                    {meta.title}
                                  </h3>
                                  <span className="rounded bg-[var(--color-surface-secondary)] px-1.5 py-0.2 text-[9px] font-mono text-[var(--color-text-muted)]">
                                    #{sIndex + 1}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-[11px] text-[var(--color-text-muted)]">
                                  {summary}
                                </p>
                              </div>
                            </div>

                            {/* Actions & Chevron */}
                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {/* Move Up */}
                              <button
                                type="button"
                                title="تحريك لأعلى"
                                disabled={sIndex === 0}
                                onClick={() => handleMoveSection(section.id, 'up')}
                                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <MoveUp className="h-3.5 w-3.5" />
                              </button>

                              {/* Move Down */}
                              <button
                                type="button"
                                title="تحريك لأسفل"
                                disabled={sIndex === selectedPage.sections.length - 1}
                                onClick={() => handleMoveSection(section.id, 'down')}
                                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-30 disabled:pointer-events-none"
                              >
                                <MoveDown className="h-3.5 w-3.5" />
                              </button>

                              {/* Delete Section */}
                              <button
                                type="button"
                                title="حذف القسم"
                                onClick={() => setDeleteSectionId(section.id)}
                                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>

                              {/* Expand Chevron */}
                              <div
                                onClick={() => setExpandedSectionId(isExpanded ? null : section.id)}
                                className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180 text-[var(--color-primary)]' : ''
                                  }`}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Expanded Form Area */}
                          {isExpanded && (
                            <SectionForm
                              section={section}
                              onSave={(content) => handleSectionUpdate(section.id, content)}
                              onCancel={() => setExpandedSectionId(null)}
                            />
                          )}
                        </div>
                      )
                    })}

                    {/* Bottom Add Section Button */}
                    <button
                      type="button"
                      onClick={() => setShowSectionPicker(true)}
                      className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 text-xs font-semibold text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-primary)]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>إضافة قسم جديد لهذه الصفحة</span>
                    </button>
                  </div>
                ) : (
                  /* Empty State for Page */
                  <div className="flex flex-1 flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] py-20 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                      <Layers className="h-7 w-7" />
                    </div>
                    <h3 className="text-sm font-bold text-[var(--color-text-primary)]">هذه الصفحة فارغة حالياً</h3>
                    <p className="mt-1 max-w-sm text-xs text-[var(--color-text-muted)]">
                      أضف قسماً للبدء في تشكيل محتوى هذه الصفحة، مثل نبذة عنك، المهارات، أو الخدمات.
                    </p>
                    <Button size="sm" onClick={() => setShowSectionPicker(true)} className="mt-5 gap-1.5">
                      <Plus className="h-4 w-4" />
                      إضافة أول قسم
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Right Panel: Live Preview Frame in Split or Full Preview */}
            {(previewLayout === 'split' || previewLayout === 'preview') && (
              <div
                className={`min-h-0 ${
                  previewLayout === 'preview' ? 'w-full flex-1' : 'w-[480px] xl:w-[580px] shrink-0'
                }`}
              >
                <LivePreviewFrame username={username} currentSlug={selectedPage?.slug} />
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: PROJECT MANAGER */}
        {view === 'projects' && (
          <ProjectManager projects={projects} setProjects={setProjects} profileId={profile.id} />
        )}

        {/* VIEW 3: APPEARANCE & SETTINGS */}
        {view === 'settings' && <AppearanceSettings profile={profile} />}
      </div>

      {/* ────────── Add Section Modal ────────── */}
      {showSectionPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowSectionPicker(false)} />
          <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-[var(--radius-2xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--color-text-primary)]">إضافة قسم جديد إلى الصفحة</h3>
                <p className="text-xs text-[var(--color-text-muted)]">اختر نوع القسم الذي ترغب بإضافته إلى الصفحة الحالية</p>
              </div>
              <button
                onClick={() => setShowSectionPicker(false)}
                className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content - Categorized Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Object.entries(SECTION_META).map(([typeKey, meta]) => {
                  const Icon = meta.icon
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => handleAddSection(typeKey)}
                      className="group flex items-start gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 text-right transition-all duration-150 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/[0.02] hover:shadow-xs"
                    >
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: `${meta.color}15`, color: meta.color }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                          {meta.title}
                        </h4>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)] line-clamp-2">
                          {meta.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────── Add Page Modal ────────── */}
      {showAddPageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setShowAddPageModal(false)} />
          <div className="relative w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">إضافة صفحة جديدة</h3>
              <button
                onClick={() => setShowAddPageModal(false)}
                className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">عنوان الصفحة *</label>
                <input
                  type="text"
                  placeholder="مثال: خدماتنا أو شهادات العملاء..."
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[var(--color-border)] pt-4">
              <Button variant="ghost" size="sm" onClick={() => setShowAddPageModal(false)}>
                إلغاء
              </Button>
              <Button size="sm" onClick={handleCreatePage} disabled={creatingPage || !newPageTitle.trim()} className="gap-1.5">
                {creatingPage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                إنشاء الصفحة
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Section Dialog */}
      <ConfirmDialog
        open={Boolean(deleteSectionId)}
        onClose={() => setDeleteSectionId(null)}
        onConfirm={confirmDeleteSection}
        title="حذف القسم"
        message="هل أنت متأكد من رغبتك في حذف هذا القسم؟ سيتم حذف جميع النصوص والبيانات المرتبطة به."
        confirmLabel="حذف القسم"
        variant="danger"
        loading={deletingSection}
      />

      {/* Delete Page Dialog */}
      <ConfirmDialog
        open={Boolean(deletePageId)}
        onClose={() => setDeletePageId(null)}
        onConfirm={confirmDeletePage}
        title="حذف الصفحة"
        message="هل أنت متأكد من رغبتك في حذف هذه الصفحة وجميع أقسامها؟ لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="حذف الصفحة"
        variant="danger"
        loading={deletingPage}
      />
    </div>
  )
}
