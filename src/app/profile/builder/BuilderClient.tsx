/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import {
  ArrowLeft, Monitor, Smartphone, ExternalLink, Globe,
  Undo2, Redo2, CheckCircle, Check, Loader2, AlertCircle,
  GripVertical, Eye, EyeOff, ChevronRight, ChevronDown,
  Palette, Layout, FileText, Menu, X, Sliders, Plus, Trash2,
  Trophy, Star, Users, Briefcase, Heart, Zap, Target, Award,
  Clock, TrendingUp, Code, Layers, Rocket, PenTool, Sun, Moon
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import { updatePortfolio } from '@/lib/actions/portfolio'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { LivePreview } from './LivePreview'
import { ThemeSettings } from './ThemeSettings'
import { ProjectManager } from './ProjectManager'

const ICON_OPTIONS = [
  { key: 'trophy', icon: Trophy },
  { key: 'star', icon: Star },
  { key: 'users', icon: Users },
  { key: 'briefcase', icon: Briefcase },
  { key: 'heart', icon: Heart },
  { key: 'zap', icon: Zap },
  { key: 'target', icon: Target },
  { key: 'award', icon: Award },
  { key: 'clock', icon: Clock },
  { key: 'trendingup', icon: TrendingUp },
  { key: 'globe', icon: Globe },
  { key: 'code', icon: Code },
  { key: 'layers', icon: Layers },
  { key: 'checkcircle', icon: CheckCircle },
  { key: 'rocket', icon: Rocket },
  { key: 'layout', icon: Layout },
  { key: 'palette', icon: Palette },
  { key: 'pen', icon: PenTool },
] as const

function IconPicker({ value, onChange }: { value?: string; onChange: (key: string | undefined) => void }) {
  return (
    <div className="grid grid-cols-6 gap-1.5">
      {ICON_OPTIONS.map(({ key, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(value === key ? undefined : key)}
          className={`p-1.5 rounded-md border transition-all cursor-pointer flex items-center justify-center ${
            value === key
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/50 hover:text-[var(--color-text-primary)]'
          }`}
          title={key}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
      {value && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="p-1.5 rounded-md border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-all cursor-pointer flex items-center justify-center"
          title="Clear icon"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

export function BuilderClient({ initialProfile }: { initialProfile: any }) {
  const { toast } = useToast()
  const [profile, setProfile] = useState(initialProfile)
  const [leftTab, setLeftTab] = useState<'sections' | 'pages'>('sections')
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null)
  const [selectedSectionType, setSelectedSectionType] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date())
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false)
  const [rightSheetOpen, setRightSheetOpen] = useState(false)
  const [builderDarkMode, setBuilderDarkMode] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // Auto-save logic
  const handleSave = useCallback(async (data: any) => {
    try {
      const res = await updatePortfolio({
        id: data.id,
        username: data.username,
        avatarUrl: data.avatarUrl,
        appearance: data.appearance,
        localized: data.localized,
        contactLinks: data.contactLinks,
        sections: data.pages[0]?.sections,
        projects: data.projectPages,
      })
      if (res.success) {
        setLastSaved(new Date())
        // Avoid spamming toasts for auto-save, we rely on the header indicator
      } else {
        toast('error', res.error || 'Failed to save portfolio')
        throw new Error(res.error) // Throw so useAutosave catches it
      }
    } catch (err: any) {
      console.error('Failed to save portfolio', err)
      throw err
    }
  }, [toast])

  const handlePublish = async () => {
    try {
      const res = await updatePortfolio({
        id: profile.id,
        username: profile.username,
        avatarUrl: profile.avatarUrl,
        appearance: profile.appearance,
        localized: profile.localized,
        contactLinks: profile.contactLinks,
        sections: profile.pages[0]?.sections,
        projects: profile.projectPages,
      })
      if (res.success) {
        setLastSaved(new Date())
        toast('success', 'Portfolio published successfully!')
      } else {
        toast('error', res.error || 'Failed to publish portfolio')
      }
    } catch (err: any) {
      toast('error', 'An unexpected error occurred')
    }
  }

  const { status: saveStatus } = useAutosave({
    data: profile,
    onSave: handleSave,
    delay: 1500
  })

  // State updater
  const updateProfile = useCallback((updater: (prev: any) => any) => {
    setProfile(updater)
  }, [])

  // Sections from profile
  const sections = useMemo(() => {
    return [...(profile.pages?.[0]?.sections || [])].sort((a, b) => a.sectionOrder - b.sectionOrder)
  }, [profile.pages])

  const selectedSection = useMemo(() => {
    if (!selectedSectionId) return null
    return sections.find((s: any) => s.id === selectedSectionId) || null
  }, [sections, selectedSectionId])

  // Click on a section in the left panel
  const handleSelectSection = (section: any) => {
    setSelectedSectionId(section.id)
    setSelectedSectionType(section.sectionType)
    // Scroll preview to section element
    const el = document.getElementById(section.sectionType)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    // On mobile, auto-open the right sheet to edit properties
    if (window.innerWidth < 1024) {
      setLeftDrawerOpen(false)
      setRightSheetOpen(true)
    }
  }

  // Section visibility toggle
  const toggleSectionVisibility = (sectionId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    updateProfile((p: any) => {
      const newPages = [...(p.pages || [])]
      const newSections = (newPages[0]?.sections || []).map((s: any) => {
        if (s.id === sectionId) {
          const isVisible = s.settings?.isVisible !== false ? false : true
          return { ...s, settings: { ...s.settings, isVisible } }
        }
        return s
      })
      newPages[0].sections = newSections
      return { ...p, pages: newPages }
    })
  }

  // Move section up or down
  const moveSection = (index: number, direction: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation()
    if (index + direction < 0 || index + direction >= sections.length) return
    updateProfile((p: any) => {
      const newPages = [...(p.pages || [])]
      const newSections = [...(newPages[0]?.sections || [])]
      const temp = newSections[index]
      newSections[index] = newSections[index + direction]
      newSections[index + direction] = temp
      newSections.forEach((s: any, i: number) => { s.sectionOrder = i + 1 })
      newPages[0].sections = newSections
      return { ...p, pages: newPages }
    })
  }

  // Section content updater
  const updateSectionContent = (sectionId: string, field: string, lang: 'en' | 'ar', value: any) => {
    updateProfile((p: any) => {
      const newPages = [...(p.pages || [])]
      if (!newPages[0]) return p
      const newSections = (newPages[0].sections || []).map((s: any) => {
        if (s.id === sectionId) {
          const content = s.content || {}
          return {
            ...s,
            content: {
              ...content,
              [field]: { ...(content[field] || {}), [lang]: value }
            }
          }
        }
        return s
      })
      newPages[0].sections = newSections
      return { ...p, pages: newPages }
    })
  }

  const updateSectionContentRaw = (sectionId: string, field: string, value: any) => {
    updateProfile((p: any) => {
      const newPages = [...(p.pages || [])]
      if (!newPages[0]) return p
      const newSections = (newPages[0].sections || []).map((s: any) => {
        if (s.id === sectionId) {
          return { ...s, content: { ...(s.content || {}), [field]: value } }
        }
        return s
      })
      newPages[0].sections = newSections
      return { ...p, pages: newPages }
    })
  }

  // Localized profile updater
  const handleLocalizedChange = (field: string, lang: 'en' | 'ar', value: string) => {
    updateProfile((p: any) => ({
      ...p,
      localized: {
        ...p.localized,
        [field]: { ...p.localized?.[field], [lang]: value }
      }
    }))
  }

  // Contact links helpers
  const handleSocialChange = (index: number, key: string, value: string) => {
    const newLinks = [...(profile.contactLinks || [])]
    newLinks[index] = { ...newLinks[index], [key]: value }
    updateProfile((p: any) => ({ ...p, contactLinks: newLinks }))
  }

  const handleAddSocial = () => {
    const current = profile.contactLinks || []
    updateProfile((p: any) => ({
      ...p,
      contactLinks: [...current, { label: 'LinkedIn', url: '' }]
    }))
  }

  const handleRemoveSocial = (index: number) => {
    const newLinks = [...(profile.contactLinks || [])]
    newLinks.splice(index, 1)
    updateProfile((p: any) => ({ ...p, contactLinks: newLinks }))
  }

  const langMode = profile.appearance?.defaultLanguage || 'en'
  const showEn = langMode === 'en' || langMode === 'both'
  const showAr = langMode === 'ar' || langMode === 'both'

  // Render properties editor for selected section
  const renderRightPanelContent = () => {
    if (!selectedSection || !selectedSectionType) {
      return <ThemeSettings profile={profile} updateProfile={updateProfile} />
    }

    const c = selectedSection.content || {}
    const loc = profile.localized || {}

    switch (selectedSectionType) {
      case 'hero':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Profile Photo
              </label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={profile.avatarUrl || ''}
                  onChange={e => updateProfile((p: any) => ({ ...p, avatarUrl: e.target.value }))}
                  placeholder="Image URL"
                  className="flex-1"
                />
                <div className="relative overflow-hidden shrink-0">
                  <Button variant="secondary" className="h-9 px-3" disabled={uploadingAvatar}>
                    {uploadingAvatar ? '...' : 'Upload'}
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingAvatar(true)
                      try {
                        const result = await uploadToCloudinary(file)
                        updateProfile((p: any) => ({ ...p, avatarUrl: result.url }))
                      } catch (err) {
                        console.error(err)
                      } finally {
                        setUploadingAvatar(false)
                      }
                    }}
                  />
                </div>
              </div>
              {profile.avatarUrl && (
                <img src={profile.avatarUrl} alt="Avatar Preview" className="mt-2 w-12 h-12 rounded-full object-cover border border-[var(--color-border)]" />
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Display Name
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={loc.displayName?.en || profile.displayName || ''}
                    onChange={(e) => handleLocalizedChange('displayName', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                    placeholder="e.g. John Doe"
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={loc.displayName?.ar || ''}
                    onChange={(e) => handleLocalizedChange('displayName', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                    placeholder="مثال: محمد أحمد"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Tagline / Title
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={loc.professionalTitle?.en || ''}
                    onChange={(e) => handleLocalizedChange('professionalTitle', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                    placeholder="e.g. Creative Content Strategist"
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={loc.professionalTitle?.ar || ''}
                    onChange={(e) => handleLocalizedChange('professionalTitle', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                    placeholder="مثال: استشاري استراتيجيات المحتوى"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Subtitle
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={c.subtitle?.en || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'subtitle', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                    placeholder="e.g. Helping brands scale through powerful storytelling."
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={c.subtitle?.ar || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'subtitle', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                    placeholder="مثال: أساعد العلامات التجارية على النمو عبر صناعة المحتوى المؤثر."
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Bio Description
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <textarea
                    value={loc.bio?.en || ''}
                    onChange={(e) => handleLocalizedChange('bio', 'en', e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="A brief intro about who you are..."
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <textarea
                    value={loc.bio?.ar || ''}
                    onChange={(e) => handleLocalizedChange('bio', 'ar', e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-right text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="نبذة مختصرة عن هويتك وخبراتك..."
                  />
                </div>
              )}
            </div>
          </div>
        )

      case 'about':
        const aboutStats = c.stats || []
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Heading
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={c.title?.en || 'About Me'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={c.title?.ar || 'نبذة عني'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Detailed Biography
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <textarea
                    value={c.biography?.en || c.text?.en || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'biography', 'en', e.target.value)}
                    rows={5}
                    className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="Write your comprehensive biography, accomplishments, and career story..."
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <textarea
                    value={c.biography?.ar || c.text?.ar || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'biography', 'ar', e.target.value)}
                    rows={5}
                    className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="اكتب سيرتك المهنية، إنجازاتك وتجاربك بتفصيل..."
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Stat Cards
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const newStats = [...aboutStats, { icon: 'trophy', value: '0', label: 'New Stat' }]
                    updateSectionContentRaw(selectedSection.id, 'stats', newStats)
                  }}
                  className="h-7 px-2 text-[11px]"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
              <p className="text-[10px] text-[var(--color-text-muted)]">
                Stat cards shown in the About section grid.
              </p>
              <div className="space-y-3">
                {aboutStats.map((stat: any, idx: number) => (
                  <div key={idx} className="p-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[var(--color-text-muted)] font-medium w-8 shrink-0">Icon</span>
                      <div className="flex-1">
                        <IconPicker
                          value={stat.icon}
                          onChange={(val) => {
                            const newStats = [...aboutStats]
                            newStats[idx] = { ...newStats[idx], icon: val }
                            updateSectionContentRaw(selectedSection.id, 'stats', newStats)
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        value={stat.value}
                        onChange={(e) => {
                          const newStats = [...aboutStats]
                          newStats[idx] = { ...newStats[idx], value: e.target.value }
                          updateSectionContentRaw(selectedSection.id, 'stats', newStats)
                        }}
                        placeholder="Value"
                        className="w-20 text-[11px] h-7"
                      />
                      <Input
                        value={stat.label}
                        onChange={(e) => {
                          const newStats = [...aboutStats]
                          newStats[idx] = { ...newStats[idx], label: e.target.value }
                          updateSectionContentRaw(selectedSection.id, 'stats', newStats)
                        }}
                        placeholder="Label"
                        className="flex-1 text-[11px] h-7"
                      />
                      <button
                        onClick={() => {
                          const newStats = aboutStats.filter((_: any, i: number) => i !== idx)
                          updateSectionContentRaw(selectedSection.id, 'stats', newStats)
                        }}
                        className="text-[var(--color-danger)] hover:opacity-80 p-1 cursor-pointer shrink-0"
                        title="Remove stat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {aboutStats.length === 0 && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-3 border border-dashed rounded-lg border-[var(--color-border)]">
                    No stat cards yet. Click "Add" to create one.
                  </p>
                )}
              </div>
            </div>
          </div>
        )

      case 'skills':
        const skillGroups = c.groups || [
          { name: 'Technical Skills', skills: [{ name: 'HTML', percentage: 98 }, { name: 'CSS', percentage: 74 }] }
        ]
        const updateSkillGroups = (newGroups: any[]) => {
          updateSectionContentRaw(selectedSection.id, 'groups', newGroups)
        }
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Heading
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={c.heading?.en || c.title?.en || 'Skills & Expertise'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'heading', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={c.heading?.ar || c.title?.ar || 'المهارات والخبرات'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'heading', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Skill Groups
              </label>
              {skillGroups.map((group: any, gIdx: number) => (
                <div key={gIdx} className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      value={group.name}
                      onChange={(e) => {
                        const newGroups = [...skillGroups]
                        newGroups[gIdx] = { ...newGroups[gIdx], name: e.target.value }
                        updateSkillGroups(newGroups)
                      }}
                      placeholder="Group name"
                      className="flex-1 text-[11px] h-7 font-semibold"
                    />
                    <button
                      onClick={() => {
                        const newGroups = skillGroups.filter((_: any, i: number) => i !== gIdx)
                        updateSkillGroups(newGroups)
                      }}
                      className="text-[var(--color-danger)] hover:opacity-80 p-1 cursor-pointer"
                      title="Delete group"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5 pl-2">
                    {(group.skills || []).map((skill: any, sIdx: number) => (
                      <div key={sIdx} className="flex items-center gap-1.5">
                        <Input
                          value={skill.name}
                          onChange={(e) => {
                            const newGroups = [...skillGroups]
                            const newSkills = [...newGroups[gIdx].skills]
                            newSkills[sIdx] = { ...newSkills[sIdx], name: e.target.value }
                            newGroups[gIdx] = { ...newGroups[gIdx], skills: newSkills }
                            updateSkillGroups(newGroups)
                          }}
                          placeholder="Skill name"
                          className="flex-1 text-[11px] h-7"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={skill.percentage}
                          onChange={(e) => {
                            const newGroups = [...skillGroups]
                            const newSkills = [...newGroups[gIdx].skills]
                            newSkills[sIdx] = { ...newSkills[sIdx], percentage: Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) }
                            newGroups[gIdx] = { ...newGroups[gIdx], skills: newSkills }
                            updateSkillGroups(newGroups)
                          }}
                          className="w-14 text-[11px] h-7 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-center focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                        />
                        <span className="text-[10px] text-[var(--color-text-muted)]">%</span>
                        <button
                          onClick={() => {
                            const newGroups = [...skillGroups]
                            const newSkills = newGroups[gIdx].skills.filter((_: any, i: number) => i !== sIdx)
                            newGroups[gIdx] = { ...newGroups[gIdx], skills: newSkills }
                            updateSkillGroups(newGroups)
                          }}
                          className="text-[var(--color-danger)] hover:opacity-80 p-0.5 cursor-pointer"
                          title="Remove skill"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      const newGroups = [...skillGroups]
                      const newSkills = [...(newGroups[gIdx].skills || []), { name: '', percentage: 75 }]
                      newGroups[gIdx] = { ...newGroups[gIdx], skills: newSkills }
                      updateSkillGroups(newGroups)
                    }}
                    className="w-full flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Add Skill
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const newGroups = [...skillGroups, { name: 'New Group', skills: [] }]
                  updateSkillGroups(newGroups)
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] font-semibold text-[var(--color-primary)] border border-dashed border-[var(--color-primary)]/40 rounded-lg hover:bg-[var(--color-primary)]/5 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Group
              </button>
            </div>
          </div>
        )

      case 'projects':
        const displayMode = c.displayMode || 'grid'
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Display Mode
              </label>
              <div className="flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
                <button
                  type="button"
                  onClick={() => updateSectionContentRaw(selectedSection.id, 'displayMode', 'grid')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    displayMode === 'grid'
                      ? 'bg-white dark:bg-[#374151] text-[var(--color-primary)] shadow-sm'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => updateSectionContentRaw(selectedSection.id, 'displayMode', 'list')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                    displayMode === 'list'
                      ? 'bg-white dark:bg-[#374151] text-[var(--color-primary)] shadow-sm'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  List
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>
            <ProjectManager profile={profile} updateProfile={updateProfile} />
          </div>
        )

      case 'contact':
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Heading
              </label>
              {showEn && (
                <Input
                  value={c.heading?.en || 'Contact Me'}
                  onChange={(e) => updateSectionContent(selectedSection.id, 'heading', 'en', e.target.value)}
                  className="h-9 text-xs"
                />
              )}
              {showAr && (
                <div dir="rtl">
                  <Input
                    value={c.heading?.ar || 'تواصل معي'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'heading', 'ar', e.target.value)}
                    className="h-9 text-xs text-right"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Description
              </label>
              {showEn && (
                <textarea
                  value={c.description?.en || ''}
                  onChange={(e) => updateSectionContent(selectedSection.id, 'description', 'en', e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  placeholder="Interested in working together? Reach out and let's discuss your next project."
                />
              )}
              {showAr && (
                <div dir="rtl">
                  <textarea
                    value={c.description?.ar || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'description', 'ar', e.target.value)}
                    rows={3}
                    className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="مهتم بالعمل معاً؟ تواصل معي لنتحدث عن مشروعك القادم."
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Title (Tab)
              </label>
              {showEn && (
                <Input
                  value={c.title?.en || 'Get In Touch'}
                  onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'en', e.target.value)}
                  className="h-9 text-xs"
                />
              )}
              {showAr && (
                <div dir="rtl">
                  <Input
                    value={c.title?.ar || 'تواصل معي'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'ar', e.target.value)}
                    className="h-9 text-xs text-right"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Contact Channels
                </label>
                <Button variant="secondary" size="sm" onClick={handleAddSocial} className="h-7 px-2 text-[11px]">
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
              <div className="space-y-2.5">
                {(profile.contactLinks || []).map((link: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
                    <select
                      value={link.label}
                      onChange={(e) => handleSocialChange(idx, 'label', e.target.value)}
                      className="w-28 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-[11px] font-medium focus:outline-none"
                    >
                      <option value="LinkedIn">LinkedIn</option>
                      <option value="Twitter">Twitter / X</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Email">Email</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Website">Website</option>
                    </select>
                    <Input
                      value={link.url}
                      onChange={(e) => handleSocialChange(idx, 'url', e.target.value)}
                      placeholder="https://... or email"
                      className="flex-1 text-[11px] h-7"
                    />
                    <button
                      onClick={() => handleRemoveSocial(idx)}
                      className="text-[var(--color-danger)] hover:opacity-80 p-1 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {(!profile.contactLinks || profile.contactLinks.length === 0) && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-4 border border-dashed rounded-lg border-[var(--color-border)]">
                    No contact links added yet.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Social Media Icons
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const newSocials = [...(c.socials || []), { platform: 'linkedin', url: '' }]
                    updateSectionContentRaw(selectedSection.id, 'socials', newSocials)
                  }}
                  className="h-7 px-2 text-[11px]"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {(c.socials || []).map((social: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
                    <select
                      value={social.platform}
                      onChange={(e) => {
                        const newSocials = [...(c.socials || [])]
                        newSocials[idx] = { ...newSocials[idx], platform: e.target.value }
                        updateSectionContentRaw(selectedSection.id, 'socials', newSocials)
                      }}
                      className="w-28 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-[11px] font-medium focus:outline-none"
                    >
                      <option value="linkedin">LinkedIn</option>
                      <option value="facebook">Facebook</option>
                      <option value="instagram">Instagram</option>
                      <option value="twitter">Twitter / X</option>
                      <option value="github">GitHub</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="tiktok">TikTok</option>
                      <option value="youtube">YouTube</option>
                    </select>
                    <Input
                      value={social.url}
                      onChange={(e) => {
                        const newSocials = [...(c.socials || [])]
                        newSocials[idx] = { ...newSocials[idx], url: e.target.value }
                        updateSectionContentRaw(selectedSection.id, 'socials', newSocials)
                      }}
                      placeholder="https://..."
                      className="flex-1 text-[11px] h-7"
                    />
                    <button
                      onClick={() => {
                        const newSocials = (c.socials || []).filter((_: any, i: number) => i !== idx)
                        updateSectionContentRaw(selectedSection.id, 'socials', newSocials)
                      }}
                      className="text-[var(--color-danger)] hover:opacity-80 p-1 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {(!c.socials || c.socials.length === 0) && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-3 border border-dashed rounded-lg border-[var(--color-border)]">
                    No social icons added yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )

      case 'services':
        const services = c.services || []
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Icon
              </label>
              <IconPicker
                value={c.icon}
                onChange={(val) => updateSectionContentRaw(selectedSection.id, 'icon', val)}
              />
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Heading
              </label>
              {showEn && (
                <div>
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">English</span>
                  <Input
                    value={c.title?.en || 'Services'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'en', e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              )}
              {showAr && (
                <div dir="rtl" className="mt-2">
                  <span className="text-[10px] text-[var(--color-text-muted)] font-medium">العربية</span>
                  <Input
                    value={c.title?.ar || 'الخدمات'}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'title', 'ar', e.target.value)}
                    className="mt-1 h-9 text-xs text-right"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
              <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                Section Description
              </label>
              {showEn && (
                <textarea
                  value={c.description?.en || ''}
                  onChange={(e) => updateSectionContent(selectedSection.id, 'description', 'en', e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  placeholder="Brief description of your services..."
                />
              )}
              {showAr && (
                <div dir="rtl">
                  <textarea
                    value={c.description?.ar || ''}
                    onChange={(e) => updateSectionContent(selectedSection.id, 'description', 'ar', e.target.value)}
                    rows={2}
                    className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    placeholder="وصف مختصر لخدماتك..."
                  />
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">
                  Services
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const newServices = [...services, { icon: 'code', title: 'New Service', description: '', features: [] }]
                    updateSectionContentRaw(selectedSection.id, 'services', newServices)
                  }}
                  className="h-7 px-2 text-[11px]"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add
                </Button>
              </div>
              <div className="space-y-3">
                {services.map((service: any, idx: number) => (
                  <div key={idx} className="p-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[var(--color-text-muted)] font-medium w-8 shrink-0">Icon</span>
                      <div className="flex-1">
                        <IconPicker
                          value={service.icon}
                          onChange={(val) => {
                            const newServices = [...services]
                            newServices[idx] = { ...newServices[idx], icon: val }
                            updateSectionContentRaw(selectedSection.id, 'services', newServices)
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        value={service.title}
                        onChange={(e) => {
                          const newServices = [...services]
                          newServices[idx] = { ...newServices[idx], title: e.target.value }
                          updateSectionContentRaw(selectedSection.id, 'services', newServices)
                        }}
                        placeholder="Service title"
                        className="flex-1 text-[11px] h-7 font-semibold"
                      />
                      <button
                        onClick={() => {
                          const newServices = services.filter((_: any, i: number) => i !== idx)
                          updateSectionContentRaw(selectedSection.id, 'services', newServices)
                        }}
                        className="text-[var(--color-danger)] hover:opacity-80 p-1 cursor-pointer"
                        title="Remove service"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={service.description}
                      onChange={(e) => {
                        const newServices = [...services]
                        newServices[idx] = { ...newServices[idx], description: e.target.value }
                        updateSectionContentRaw(selectedSection.id, 'services', newServices)
                      }}
                      rows={2}
                      placeholder="Short description"
                      className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-[11px] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-[var(--color-text-muted)] font-medium">Features</span>
                        <button
                          onClick={() => {
                            const newServices = [...services]
                            const features = [...(newServices[idx].features || []), '']
                            newServices[idx] = { ...newServices[idx], features }
                            updateSectionContentRaw(selectedSection.id, 'services', newServices)
                          }}
                          className="text-[10px] text-[var(--color-primary)] hover:underline cursor-pointer font-medium"
                        >
                          + Add Feature
                        </button>
                      </div>
                      {(service.features || []).map((feature: string, fi: number) => (
                        <div key={fi} className="flex items-center gap-1.5">
                          <Input
                            value={feature}
                            onChange={(e) => {
                              const newServices = [...services]
                              const features = [...(newServices[idx].features || [])]
                              features[fi] = e.target.value
                              newServices[idx] = { ...newServices[idx], features }
                              updateSectionContentRaw(selectedSection.id, 'services', newServices)
                            }}
                            placeholder="Feature text"
                            className="flex-1 text-[10px] h-6"
                          />
                          <button
                            onClick={() => {
                              const newServices = [...services]
                              const features = (newServices[idx].features || []).filter((_: any, i: number) => i !== fi)
                              newServices[idx] = { ...newServices[idx], features }
                              updateSectionContentRaw(selectedSection.id, 'services', newServices)
                            }}
                            className="text-[var(--color-danger)] hover:opacity-80 p-0.5 cursor-pointer"
                            title="Remove feature"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {services.length === 0 && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-4 border border-dashed rounded-lg border-[var(--color-border)]">
                    No services added yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )

      default:
        return (
          <div className="text-xs text-[var(--color-text-muted)]">
            Select a section from the left panel to configure its specific fields.
          </div>
        )
    }
  }

  return (
    <div className={`flex h-screen w-full flex-col overflow-hidden bg-[var(--color-page)] select-none ${builderDarkMode ? 'dark' : ''}`}>
      {/* ─────────────────────────────────────────────────────────────
          1. TOP BAR (Height: 52px, border-b, bg white / dark card)
      ────────────────────────────────────────────────────────────── */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-white dark:bg-[#1f2937] px-3 sm:px-4 z-30">
        {/* Left: Back Link & Title */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setLeftDrawerOpen(true)}
            className="lg:hidden p-1.5 rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Workspaces</span>
          </Link>
          <div className="h-3.5 w-px bg-[var(--color-border)]" />
          <div className="flex items-center gap-1.5">
            <h1 className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] tracking-tight">
              Portfolio Builder
            </h1>
          </div>
        </div>

        {/* Center: Undo / Redo & Save Status */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
            <button
              type="button"
              title="Undo"
              className="p-1 rounded text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Redo"
              className="p-1 rounded text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface)] transition-colors cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {saveStatus === 'saving' && (
              <span className="inline-flex items-center gap-1 text-[var(--color-primary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span className="text-[11px] font-medium">Saving...</span>
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="inline-flex items-center gap-1 text-[var(--color-success)]">
                <CheckCircle className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium">Saved</span>
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="inline-flex items-center gap-1 text-[var(--color-danger)]">
                <AlertCircle className="h-3.5 w-3.5" />
                <span className="text-[11px] font-medium">Save failed</span>
              </span>
            )}
            {saveStatus === 'idle' && (
              <span className="inline-flex items-center gap-1 text-[var(--color-text-muted)]">
                <Check className="h-3.5 w-3.5" />
                <span className="text-[11px]">All changes saved</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Device Switcher & Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={() => setBuilderDarkMode(!builderDarkMode)}
            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-colors cursor-pointer"
            title={builderDarkMode ? 'Light Mode' : 'Dark Mode'}
          >
            {builderDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <div className="flex items-center gap-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
            <button
              onClick={() => setPreviewMode('desktop')}
              className={`rounded p-1.5 transition-colors cursor-pointer ${
                previewMode === 'desktop'
                  ? 'bg-white dark:bg-[#374151] text-[var(--color-primary)] shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
              title="Desktop View"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setPreviewMode('mobile')}
              className={`rounded p-1.5 transition-colors cursor-pointer ${
                previewMode === 'mobile'
                  ? 'bg-white dark:bg-[#374151] text-[var(--color-primary)] shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
              title="Mobile View"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          <a
            href={profile.username ? `/u/${profile.username}` : '#'}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View Live</span>
          </a>

          <Button
            variant="primary"
            size="sm"
            className="h-8 px-3 text-xs gap-1.5 font-medium"
            onClick={handlePublish}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Publish</span>
          </Button>

          <button
            onClick={() => setRightSheetOpen(true)}
            className="lg:hidden p-1.5 rounded-md border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
            aria-label="Open settings"
          >
            <Sliders className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          MAIN 3-PANEL BODY
      ────────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* ─────────────────────────────────────────────────────────────
            2. LEFT PANEL (~240px, pill tabs: Sections / Pages)
        ────────────────────────────────────────────────────────────── */}
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-[var(--color-border)] bg-[#F8F9FA] dark:bg-[#1a1f2e] overflow-hidden">
          {renderLeftPanelContent()}
        </aside>

        {/* Mobile slide-over drawer */}
        {leftDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setLeftDrawerOpen(false)} />
            <div className="relative w-72 max-w-[80vw] bg-[#F8F9FA] dark:bg-[#1a1f2e] shadow-2xl flex flex-col h-full z-10">
              <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">Navigation</span>
                <button onClick={() => setLeftDrawerOpen(false)} className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden flex flex-col">
                {renderLeftPanelContent()}
              </div>
            </div>
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            3. CENTER CANVAS (Canvas area bg #F1F3F5 / #0f1117)
        ────────────────────────────────────────────────────────────── */}
        <main className="flex-1 bg-[#F1F3F5] dark:bg-[#0f1117] relative overflow-hidden flex items-center justify-center p-3 lg:p-6">
          <div
            className={`transition-all duration-300 ease-in-out bg-white dark:bg-[#121212] overflow-hidden flex flex-col ${
              previewMode === 'mobile'
                ? 'w-[390px] h-[780px] max-h-full rounded-[36px] shadow-2xl border-[8px] border-[#1e293b] dark:border-[#334155] relative shrink-0'
                : 'w-full h-full rounded-[12px] shadow-md border border-black/5 dark:border-white/10'
            }`}
          >
            {previewMode === 'mobile' && (
              <div className="h-5 w-full bg-[#1e293b] dark:bg-[#334155] flex items-center justify-center shrink-0 z-20">
                <div className="h-3 w-20 bg-black/60 rounded-full" />
              </div>
            )}
            <div className="flex-1 w-full min-h-0 overflow-hidden relative">
              <LivePreview profile={profile} />
            </div>
          </div>
        </main>

        {/* ─────────────────────────────────────────────────────────────
            4. RIGHT PANEL (~280px, Edit | [Section Name], Save button)
        ────────────────────────────────────────────────────────────── */}
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex w-[280px] shrink-0 flex-col border-l border-[var(--color-border)] bg-white dark:bg-[#1f2937] overflow-hidden">
          {renderRightPanelWrapper()}
        </aside>

        {/* Mobile bottom sheet */}
        {rightSheetOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
            <div className="fixed inset-0 bg-black/50" onClick={() => setRightSheetOpen(false)} />
            <div className="relative w-full max-h-[85vh] bg-white dark:bg-[#1f2937] rounded-t-2xl shadow-2xl flex flex-col z-10 overflow-hidden">
              <div className="h-1.5 w-10 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto my-2 shrink-0" />
              <div className="flex-1 overflow-hidden flex flex-col">
                {renderRightPanelWrapper(() => setRightSheetOpen(false))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  // Sub-component rendering Left Panel contents
  function renderLeftPanelContent() {
    return (
      <div className="flex flex-col h-full overflow-hidden">
        {/* Pill Tabs at Top */}
        <div className="p-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex rounded-full bg-[var(--color-surface-secondary)] p-1 border border-[var(--color-border)]/60">
            <button
              onClick={() => setLeftTab('sections')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all text-center cursor-pointer ${
                leftTab === 'sections'
                  ? 'bg-white dark:bg-[#374151] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Sections
            </button>
            <button
              onClick={() => setLeftTab('pages')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all text-center cursor-pointer ${
                leftTab === 'pages'
                  ? 'bg-white dark:bg-[#374151] text-[var(--color-text-primary)] shadow-sm'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Pages
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
          {leftTab === 'sections' ? (
            <>
              <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Portfolio Sections
              </p>
              {sections.map((sec: any, idx: number) => {
                const isSelected = selectedSectionId === sec.id
                const isVisible = sec.settings?.isVisible !== false
                return (
                  <div
                    key={sec.id}
                    onClick={() => handleSelectSection(sec)}
                    className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-[#262f45] border-[var(--color-primary)] shadow-sm text-[var(--color-primary)] font-semibold'
                        : 'border-transparent bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 hover:border-[var(--color-border)] text-[var(--color-text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <GripVertical className="h-3.5 w-3.5 text-[var(--color-text-muted)] opacity-60 group-hover:opacity-100 shrink-0" />
                      <span className="text-xs capitalize truncate">{sec.sectionType}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Move up / down */}
                      <div className="hidden group-hover:flex items-center text-[10px] text-[var(--color-text-muted)] mr-1">
                        <button
                          onClick={(e) => moveSection(idx, -1, e)}
                          disabled={idx === 0}
                          className="disabled:opacity-20 hover:text-[var(--color-text-primary)] p-0.5"
                        >
                          ▲
                        </button>
                        <button
                          onClick={(e) => moveSection(idx, 1, e)}
                          disabled={idx === sections.length - 1}
                          className="disabled:opacity-20 hover:text-[var(--color-text-primary)] p-0.5"
                        >
                          ▼
                        </button>
                      </div>

                      {/* Eye visibility toggle */}
                      <button
                        onClick={(e) => toggleSectionVisibility(sec.id, e)}
                        className={`p-1 rounded hover:bg-[var(--color-surface-hover)] transition-colors ${
                          isVisible ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-muted)] opacity-50'
                        }`}
                        title={isVisible ? 'Hide Section' : 'Show Section'}
                      >
                        {isVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>

                      {/* Chevron */}
                      <ChevronRight
                        className={`h-3.5 w-3.5 text-[var(--color-text-muted)] transition-transform ${
                          isSelected ? 'rotate-90 text-[var(--color-primary)]' : ''
                        }`}
                      />
                    </div>
                  </div>
                )
              })}
            </>
          ) : (
            <div className="space-y-3 pt-1">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Site Pages
              </p>
              {/* Home Page Thumbnail Card */}
              <div className="rounded-xl border border-[var(--color-primary)] bg-white dark:bg-[#262f45] p-3 shadow-sm space-y-2 cursor-pointer">
                <div className="aspect-[16/9] w-full rounded-md border border-[var(--color-border)] bg-[#F1F3F5] dark:bg-[#111827] flex flex-col p-1.5 overflow-hidden">
                  <div className="h-1.5 w-full bg-[var(--color-border)] rounded-full mb-1" />
                  <div className="h-5 w-full rounded bg-gradient-to-r from-blue-400 to-indigo-500 mb-1 opacity-70" />
                  <div className="grid grid-cols-2 gap-1 flex-1">
                    <div className="bg-white/80 dark:bg-white/10 rounded" />
                    <div className="bg-white/80 dark:bg-white/10 rounded" />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-text-primary)]">Home</p>
                    <p className="text-[10px] text-[var(--color-text-muted)] font-mono">/</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Live
                  </span>
                </div>
              </div>

              {/* Placeholder for additional pages */}
              <div className="rounded-xl border border-dashed border-[var(--color-border)] p-4 text-center space-y-1">
                <FileText className="h-5 w-5 mx-auto text-[var(--color-text-muted)] opacity-60" />
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">Multi-page support</p>
                <p className="text-[10px] text-[var(--color-text-muted)]">Add Custom Pages coming soon</p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Theme & Global Styles shortcut */}
        <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] mt-auto">
          <button
            onClick={() => {
              setSelectedSectionId(null)
              setSelectedSectionType(null)
              if (window.innerWidth < 1024) setRightSheetOpen(true)
            }}
            className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              selectedSectionId === null
                ? 'bg-[var(--color-primary)] text-white shadow-sm'
                : 'bg-white dark:bg-[#2d3748] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-primary)]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Theme & Bio Settings</span>
          </button>
        </div>
      </div>
    )
  }

  // Sub-component wrapping Right Panel contents
  function renderRightPanelWrapper(onCloseMobile?: () => void) {
    const titleLabel = selectedSection
      ? selectedSection.sectionType.charAt(0).toUpperCase() + selectedSection.sectionType.slice(1)
      : 'Theme & Bio'

    return (
      <div className="flex flex-col h-full overflow-hidden bg-white dark:bg-[#1f2937]">
        {/* Panel Header: "Edit | [Section Name]" */}
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-[var(--color-border)] px-4 bg-[var(--color-surface)]">
          <div className="flex items-center gap-2 truncate">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Edit
            </span>
            <span className="text-xs text-[var(--color-text-muted)]">|</span>
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] truncate">
              {titleLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {selectedSectionId && (
              <button
                onClick={() => {
                  setSelectedSectionId(null)
                  setSelectedSectionType(null)
                }}
                className="text-[11px] font-medium text-[var(--color-primary)] hover:underline flex items-center gap-1 cursor-pointer mr-1"
                title="Back to Theme"
              >
                <Palette className="h-3 w-3" />
                <span className="hidden sm:inline">Theme</span>
              </button>
            )}
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="p-1 rounded text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Property Fields */}
        <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
          {renderRightPanelContent()}
        </div>

        {/* Fixed Bottom Save Button */}
        <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] shrink-0">
          <Button
            variant="primary"
            className="w-full h-10 gap-2 text-xs font-semibold shadow-sm cursor-pointer"
            onClick={handlePublish}
            disabled={saveStatus === 'saving'}
          >
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </Button>
        </div>
      </div>
    )
  }
}
