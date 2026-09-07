'use client'

import { useState } from 'react'
import {
  Plus,
  Trash2,
  Loader2,
  Check,
  Globe,
  Mail,
  Phone,
  MessageCircle,
  Share2,
  X,
  MapPin,
  Sparkles,
  DollarSign,
  Briefcase,
  GraduationCap,
  Users,
  BarChart3,
  Link2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

export interface PageSection {
  id: string
  sectionType: string
  sectionOrder: number
  content: Record<string, unknown>
  settings: Record<string, unknown> | null
}

interface SectionFormProps {
  section: PageSection
  onSave: (content: Record<string, unknown>) => Promise<void> | void
  onCancel: () => void
  onDelete?: () => void
}

const POPULAR_SKILLS = [
  'React',
  'Next.js',
  'TypeScript',
  'Tailwind CSS',
  'UI/UX Design',
  'Figma',
  'Node.js',
  'Python',
  'Content Strategy',
  'Copywriting',
  'SEO',
  'Brand Design',
  'Creative Direction',
  'Project Management',
]

const CONTACT_PLATFORMS = [
  { id: 'email', label: 'البريد الإلكتروني (Email)', icon: Mail, prefix: 'mailto:', placeholder: 'name@example.com' },
  { id: 'whatsapp', label: 'واتساب (WhatsApp)', icon: MessageCircle, prefix: 'https://wa.me/', placeholder: '201xxxxxxxxx' },
  { id: 'linkedin', label: 'لينكد إن (LinkedIn)', icon: Share2, prefix: 'https://linkedin.com/in/', placeholder: 'username' },
  { id: 'github', label: 'جيت هب (GitHub)', icon: Link2, prefix: 'https://github.com/', placeholder: 'username' },
  { id: 'twitter', label: 'منصة إكس (X / Twitter)', icon: Share2, prefix: 'https://x.com/', placeholder: 'handle' },
  { id: 'instagram', label: 'انستغرام (Instagram)', icon: Share2, prefix: 'https://instagram.com/', placeholder: 'username' },
  { id: 'phone', label: 'رقم الهاتف (Phone)', icon: Phone, prefix: 'tel:', placeholder: '+20 100 000 0000' },
  { id: 'website', label: 'موقع إلكتروني (Website)', icon: Globe, prefix: 'https://', placeholder: 'https://yourwebsite.com' },
]

export function SectionForm({ section, onSave, onCancel }: SectionFormProps) {
  const [content, setContent] = useState<Record<string, unknown>>(() => {
    return { ...(section.content || {}) }
  })
  const [saving, setSaving] = useState(false)

  // Sub-state for interactive adders
  const [newSkillInput, setNewSkillInput] = useState('')

  // Contact adder state
  const [selectedPlatform, setSelectedPlatform] = useState(CONTACT_PLATFORMS[0].id)
  const [contactLabelInput, setContactLabelInput] = useState(CONTACT_PLATFORMS[0].label.split(' ')[0])
  const [contactUrlInput, setContactUrlInput] = useState('')

  // Service adder state
  const [serviceTitle, setServiceTitle] = useState('')
  const [serviceDesc, setServiceDesc] = useState('')
  const [servicePrice, setServicePrice] = useState('')

  // Stat adder state
  const [statNumber, setStatNumber] = useState('')
  const [statLabel, setStatLabel] = useState('')

  // Team member adder state
  const [memberName, setMemberName] = useState('')
  const [memberRole, setMemberRole] = useState('')
  const [memberAvatar, setMemberAvatar] = useState('')
  const [memberBio, setMemberBio] = useState('')

  // Experience adder state
  const [expTitle, setExpTitle] = useState('')
  const [expCompany, setExpCompany] = useState('')
  const [expPeriod, setExpPeriod] = useState('')
  const [expLocation, setExpLocation] = useState('')
  const [expDesc, setExpDesc] = useState('')

  // Education adder state
  const [eduDegree, setEduDegree] = useState('')
  const [eduInstitution, setEduInstitution] = useState('')
  const [eduField, setEduField] = useState('')
  const [eduDesc, setEduDesc] = useState('')

  const updateField = (key: string, value: unknown) => {
    setContent((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(content)
    } finally {
      setSaving(false)
    }
  }

  // Skills helpers
  const skillsList: string[] = Array.isArray(content.skills) ? (content.skills as string[]) : []

  const addSkill = (skill: string) => {
    const trimmed = skill.trim()
    if (!trimmed || skillsList.includes(trimmed)) return
    updateField('skills', [...skillsList, trimmed])
    setNewSkillInput('')
  }

  const removeSkill = (skill: string) => {
    updateField('skills', skillsList.filter((s) => s !== skill))
  }

  // Contact helpers
  const contactLinks: Array<{ label?: string; url?: string }> = Array.isArray(content.contactLinks)
    ? (content.contactLinks as any[])
    : []

  const addContactLink = () => {
    if (!contactUrlInput.trim()) return
    let finalUrl = contactUrlInput.trim()
    const platform = CONTACT_PLATFORMS.find((p) => p.id === selectedPlatform)
    if (platform && !finalUrl.startsWith('http://') && !finalUrl.startsWith('https://') && !finalUrl.startsWith('mailto:') && !finalUrl.startsWith('tel:')) {
      if (platform.id === 'email') finalUrl = `mailto:${finalUrl}`
      else if (platform.id === 'phone') finalUrl = `tel:${finalUrl}`
      else if (platform.id === 'whatsapp') finalUrl = `https://wa.me/${finalUrl.replace(/[^0-9]/g, '')}`
      else finalUrl = `${platform.prefix}${finalUrl}`
    }
    const finalLabel = contactLabelInput.trim() || platform?.label.split(' ')[0] || 'رابط'
    updateField('contactLinks', [...contactLinks, { label: finalLabel, url: finalUrl }])
    setContactUrlInput('')
  }

  const removeContactLink = (index: number) => {
    updateField('contactLinks', contactLinks.filter((_, i) => i !== index))
  }

  // Services helpers
  const servicesList: Array<{ title: string; description?: string; price?: string }> = Array.isArray(content.services)
    ? (content.services as any[])
    : []

  const addService = () => {
    if (!serviceTitle.trim()) return
    updateField('services', [
      ...servicesList,
      {
        title: serviceTitle.trim(),
        description: serviceDesc.trim() || undefined,
        price: servicePrice.trim() || undefined,
      },
    ])
    setServiceTitle('')
    setServiceDesc('')
    setServicePrice('')
  }

  const removeService = (index: number) => {
    updateField('services', servicesList.filter((_, i) => i !== index))
  }

  // Stats helpers
  const statsList: Array<{ number: string; label: string }> = Array.isArray(content.stats)
    ? (content.stats as any[])
    : []

  const addStat = () => {
    if (!statNumber.trim() || !statLabel.trim()) return
    updateField('stats', [
      ...statsList,
      { number: statNumber.trim(), label: statLabel.trim() },
    ])
    setStatNumber('')
    setStatLabel('')
  }

  const removeStat = (index: number) => {
    updateField('stats', statsList.filter((_, i) => i !== index))
  }

  // Team helpers
  const teamList: Array<{ name: string; role: string; avatarUrl?: string; bio?: string }> = Array.isArray(content.members)
    ? (content.members as any[])
    : []

  const addTeamMember = () => {
    if (!memberName.trim()) return
    updateField('members', [
      ...teamList,
      {
        name: memberName.trim(),
        role: memberRole.trim() || 'عضو الفريق',
        avatarUrl: memberAvatar.trim() || undefined,
        bio: memberBio.trim() || undefined,
      },
    ])
    setMemberName('')
    setMemberRole('')
    setMemberAvatar('')
    setMemberBio('')
  }

  const removeTeamMember = (index: number) => {
    updateField('members', teamList.filter((_, i) => i !== index))
  }

  // Experience helpers
  const expList: Array<{ title: string; company: string; period?: string; location?: string; description?: string }> = Array.isArray(content.items)
    ? (content.items as any[])
    : []

  const addExperience = () => {
    if (!expTitle.trim() || !expCompany.trim()) return
    updateField('items', [
      ...expList,
      {
        title: expTitle.trim(),
        company: expCompany.trim(),
        period: expPeriod.trim() || undefined,
        location: expLocation.trim() || undefined,
        description: expDesc.trim() || undefined,
      },
    ])
    setExpTitle('')
    setExpCompany('')
    setExpPeriod('')
    setExpLocation('')
    setExpDesc('')
  }

  const removeExperience = (index: number) => {
    updateField('items', expList.filter((_, i) => i !== index))
  }

  // Education helpers
  const eduList: Array<{ degree: string; institution: string; fieldOfStudy?: string; description?: string }> = Array.isArray(content.items)
    ? (content.items as any[])
    : []

  const addEducation = () => {
    if (!eduDegree.trim() || !eduInstitution.trim()) return
    updateField('items', [
      ...eduList,
      {
        degree: eduDegree.trim(),
        institution: eduInstitution.trim(),
        fieldOfStudy: eduField.trim() || undefined,
        description: eduDesc.trim() || undefined,
      },
    ])
    setEduDegree('')
    setEduInstitution('')
    setEduField('')
    setEduDesc('')
  }

  const removeEducation = (index: number) => {
    updateField('items', eduList.filter((_, i) => i !== index))
  }

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/60 px-5 py-5 transition-all">
      <div className="space-y-5">
        {/* ────────── HERO SECTION ────────── */}
        {section.sectionType === 'hero' && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-lg font-bold text-[var(--color-text-primary)]">
                {typeof content.avatarUrl === 'string' && content.avatarUrl ? (
                  <img src={content.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <span>{(String(content.displayName || 'U')).charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-primary)]">رابط الصورة الشخصية (Avatar URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={(content.avatarUrl as string) ?? ''}
                    onChange={(e) => updateField('avatarUrl', e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
                  />
                  {(content.avatarUrl as string) && (
                    <button
                      type="button"
                      onClick={() => updateField('avatarUrl', '')}
                      className="rounded-[var(--radius-sm)] p-1.5 text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                label="الاسم الكامل"
                placeholder="أحمد محمد"
                value={(content.displayName as string) ?? ''}
                onChange={(v) => updateField('displayName', v)}
              />
              <FormInput
                label="المسمى الوظيفي الرئيسي"
                placeholder="مصمم واجهات ومطور برمجيات"
                value={(content.professionalTitle as string) ?? ''}
                onChange={(v) => updateField('professionalTitle', v)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                label="الموقع الجغرافي"
                placeholder="الرياض، المملكة العربية السعودية"
                icon={<MapPin className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />}
                value={(content.location as string) ?? ''}
                onChange={(v) => updateField('location', v)}
              />
            </div>

            <FormTextarea
              label="النبذة المختصرة (Bio)"
              placeholder="اكتب نبذة موجزة وملهمة تعبر عن شغفك، خبراتك وما تقدمه لعملائك أو فريقك..."
              rows={3}
              value={(content.bio as string) ?? ''}
              onChange={(v) => updateField('bio', v)}
              hint="يفضل أن تكون بين 20 إلى 50 كلمة للحصول على أفضل مظهر في شاشة البداية."
            />
          </div>
        )}

        {/* ────────── ABOUT SECTION ────────── */}
        {section.sectionType === 'about' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="نبذة عني"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />
            <FormTextarea
              label="محتوى التعريف الكامل"
              placeholder="اكتب بالتفصيل عن مسيرتك المهنية، رؤيتك، أسلوبك في العمل، وأهم المحطات التي تميزك..."
              rows={6}
              value={(content.content as string) ?? ''}
              onChange={(v) => updateField('content', v)}
            />
          </div>
        )}

        {/* ────────── SKILLS SECTION ────────── */}
        {section.sectionType === 'skills' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="المهارات والتخصصات"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]">
                المهارات الحالية ({skillsList.length})
              </label>
              <div className="flex min-h-[46px] flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5">
                {skillsList.length === 0 ? (
                  <span className="text-xs text-[var(--color-text-muted)]">لم تتم إضافة مهارات بعد. أضف مهاراتك من الحقل بالأسفل أو اختر من الاقتراحات السريعة.</span>
                ) : (
                  skillsList.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-medium text-[var(--color-primary)]"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="rounded-full p-0.5 hover:bg-[var(--color-primary)]/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Input to add skill */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="اكتب مهارة واضغط Enter أو زر الإضافة (مثال: Next.js)..."
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addSkill(newSkillInput)
                  }
                }}
                className="flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
              />
              <Button size="sm" type="button" onClick={() => addSkill(newSkillInput)} className="gap-1">
                <Plus className="h-3.5 w-3.5" />
                إضافة
              </Button>
            </div>

            {/* Quick suggestions */}
            <div>
              <p className="mb-2 flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-muted)]">
                <Sparkles className="h-3 w-3 text-[var(--color-warning)]" />
                اقتراحات شائعة (انقر للإضافة):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_SKILLS.filter((s) => !skillsList.includes(s)).map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => addSkill(skill)}
                    className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[11px] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ────────── CONTACT SECTION ────────── */}
        {section.sectionType === 'contact' && (
          <div className="space-y-4">
            <FormInput
              label="العنوان الترحيبي للتواصل"
              placeholder="هل لديك فكرة مشروع؟ دعنا نتحدث"
              value={(content.headline as string) ?? ''}
              onChange={(v) => updateField('headline', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                روابط التواصل المضافة ({contactLinks.length})
              </label>
              {contactLinks.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لا توجد روابط تواصل حالياً. أضف بريدك الإلكتروني، واتساب أو حسابات التواصل الاجتماعي بالأسفل.
                </div>
              ) : (
                <div className="space-y-2">
                  {contactLinks.map((c, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                          <Link2 className="h-4 w-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-medium text-[var(--color-text-primary)]">{c.label || 'رابط تواصل'}</p>
                          <p className="truncate text-[11px] text-[var(--color-text-muted)] dir-ltr text-right">{c.url}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeContactLink(i)}
                        className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Contact Link Box */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة وسيلة تواصل جديدة</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--color-text-muted)]">المنصة</label>
                  <select
                    value={selectedPlatform}
                    onChange={(e) => {
                      setSelectedPlatform(e.target.value)
                      const p = CONTACT_PLATFORMS.find((x) => x.id === e.target.value)
                      if (p) setContactLabelInput(p.label.split(' ')[0])
                    }}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none"
                  >
                    {CONTACT_PLATFORMS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--color-text-muted)]">تسمية الزر</label>
                  <input
                    type="text"
                    placeholder="واتساب، إيميل..."
                    value={contactLabelInput}
                    onChange={(e) => setContactLabelInput(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--color-text-muted)]">الرابط أو الرقم أو الإيميل</label>
                  <input
                    type="text"
                    placeholder={CONTACT_PLATFORMS.find((p) => p.id === selectedPlatform)?.placeholder || ''}
                    value={contactUrlInput}
                    onChange={(e) => setContactUrlInput(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addContactLink} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة وسيلة التواصل
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── SERVICES SECTION ────────── */}
        {section.sectionType === 'services' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="الخدمات المُقدمة"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                الخدمات الحالية ({servicesList.length})
              </label>
              {servicesList.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لم تتم إضافة خدمات بعد. أضف باقاتك أو خدماتك المعروضة بالأسفل.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {servicesList.map((srv, i) => (
                    <div
                      key={i}
                      className="relative flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{srv.title}</h4>
                          <button
                            type="button"
                            onClick={() => removeService(i)}
                            className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {srv.description && (
                          <p className="mt-1 text-xs text-[var(--color-text-muted)] line-clamp-3">{srv.description}</p>
                        )}
                      </div>
                      {srv.price && (
                        <div className="mt-3">
                          <span className="inline-block rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)]">
                            {srv.price}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Service Card */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة خدمة جديدة</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormInput
                  label="اسم الخدمة"
                  placeholder="مثال: تصميم الهوية البصرية المتكاملة"
                  value={serviceTitle}
                  onChange={setServiceTitle}
                />
                <FormInput
                  label="السعر أو التكلفة (اختياري)"
                  placeholder="مثال: يبدأ من $499 أو $50/ساعة"
                  value={servicePrice}
                  onChange={setServicePrice}
                />
              </div>
              <FormTextarea
                label="وصف الخدمة ومخرجاتها"
                placeholder="اشرح ما تتضمنه الخدمة، القيمة المضافة، والوقت المتوقع للتسليم..."
                rows={2}
                value={serviceDesc}
                onChange={setServiceDesc}
              />
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addService} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة الخدمة
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── STATS SECTION ────────── */}
        {section.sectionType === 'stats' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم (اختياري)"
              placeholder="إحصائيات وأرقام"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                الأرقام المضافة ({statsList.length})
              </label>
              {statsList.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لم تتم إضافة أرقام أو إحصائيات بعد. أضف مقاييس نجاحك (مثل: 50+ مشروع، 99% رضا العملاء).
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {statsList.map((st, i) => (
                    <div
                      key={i}
                      className="relative flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-center"
                    >
                      <button
                        type="button"
                        onClick={() => removeStat(i)}
                        className="absolute end-1.5 top-1.5 rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <p className="text-xl font-extrabold text-[var(--color-primary)]">{st.number}</p>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{st.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة إحصائية جديدة</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormInput
                  label="الرقم أو القيمة"
                  placeholder="مثال: +120 أو 98% أو $2M"
                  value={statNumber}
                  onChange={setStatNumber}
                />
                <FormInput
                  label="التسمية التوضيحية"
                  placeholder="مثال: مشروع منجز أو عميل سعيد"
                  value={statLabel}
                  onChange={setStatLabel}
                />
              </div>
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addStat} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة الإحصائية
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── TEAM SECTION ────────── */}
        {section.sectionType === 'team' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="فريق العمل"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                أعضاء الفريق ({teamList.length})
              </label>
              {teamList.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لم يُضف أي عضو حتى الآن. أضف الشركاء أو أعضاء فريقك بالأسفل.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {teamList.map((m, i) => (
                    <div
                      key={i}
                      className="relative flex flex-col items-center rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center"
                    >
                      <button
                        type="button"
                        onClick={() => removeTeamMember(i)}
                        className="absolute end-2 top-2 rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <div className="mb-2.5 h-12 w-12 overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
                        {m.avatarUrl ? (
                          <img src={m.avatarUrl} alt={m.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-bold text-[var(--color-primary)]">
                            {m.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-[var(--color-text-primary)]">{m.name}</h4>
                      <p className="text-[11px] text-[var(--color-primary)]">{m.role}</p>
                      {m.bio && <p className="mt-1 text-[11px] text-[var(--color-text-muted)] line-clamp-2">{m.bio}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة عضو فريق</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormInput label="الاسم" placeholder="سارة خالد" value={memberName} onChange={setMemberName} />
                <FormInput label="الدور / المنصب" placeholder="مديرة التسويق الرقمي" value={memberRole} onChange={setMemberRole} />
                <FormInput label="رابط الصورة (Avatar)" placeholder="https://..." value={memberAvatar} onChange={setMemberAvatar} />
              </div>
              <FormTextarea
                label="نبذة سريعة (اختياري)"
                placeholder="نبذة عن خبرة العضو أو مساهماته..."
                rows={2}
                value={memberBio}
                onChange={setMemberBio}
              />
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addTeamMember} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة العضو
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── EXPERIENCE SECTION ────────── */}
        {section.sectionType === 'experience' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="الخبرة المهنية"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                الخبرات المسجلة ({expList.length})
              </label>
              {expList.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لم تتم إضافة خبرات سابقة. أضف تجاربك الوظيفية أو أعمالك التعاقدية.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {expList.map((exp, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4 text-[var(--color-primary)]" />
                          <h4 className="text-xs font-bold text-[var(--color-text-primary)]">{exp.title}</h4>
                          <span className="text-[11px] text-[var(--color-text-muted)]">في</span>
                          <span className="text-xs font-medium text-[var(--color-primary)]">{exp.company}</span>
                        </div>
                        {(exp.period || exp.location) && (
                          <p className="text-[11px] text-[var(--color-text-muted)]">
                            {[exp.period, exp.location].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {exp.description && (
                          <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{exp.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeExperience(i)}
                        className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة خبرة وظيفية</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormInput label="المسمى الوظيفي" placeholder="Senior Product Designer" value={expTitle} onChange={setExpTitle} />
                <FormInput label="اسم الشركة أو الجهة" placeholder="Tech Studio" value={expCompany} onChange={setExpCompany} />
                <FormInput label="الفترة الزمنية" placeholder="2022 - حتى الآن" value={expPeriod} onChange={setExpPeriod} />
                <FormInput label="الموقع" placeholder="عن بُعد (Remote)" value={expLocation} onChange={setExpLocation} />
              </div>
              <FormTextarea
                label="أهم الإنجازات والمسؤوليات"
                placeholder="أبرز الإنجازات التي حققتها خلال هذه التجربة..."
                rows={2}
                value={expDesc}
                onChange={setExpDesc}
              />
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addExperience} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة الخبرة
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── EDUCATION SECTION ────────── */}
        {section.sectionType === 'education' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="التعليم والمؤهلات"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--color-text-secondary)]">
                المؤهلات المسجلة ({eduList.length})
              </label>
              {eduList.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-4 text-center text-xs text-[var(--color-text-muted)]">
                  لم تتم إضافة مؤهلات تعليمية بعد. أضف درجتك العلمية أو شهاداتك المهنية.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {eduList.map((edu, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
                          <h4 className="text-xs font-bold text-[var(--color-text-primary)]">{edu.degree}</h4>
                          <span className="text-[11px] text-[var(--color-text-muted)]">من</span>
                          <span className="text-xs font-medium text-[var(--color-primary)]">{edu.institution}</span>
                        </div>
                        {edu.fieldOfStudy && (
                          <p className="text-[11px] text-[var(--color-text-muted)]">تخصص: {edu.fieldOfStudy}</p>
                        )}
                        {edu.description && (
                          <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{edu.description}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEducation(i)}
                        className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">+ إضافة مؤهل تعليمي</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormInput label="الدرجة العلمية" placeholder="بكالوريوس، ماجستير..." value={eduDegree} onChange={setEduDegree} />
                <FormInput label="الجامعة أو المعهد" placeholder="جامعة الملك سعود" value={eduInstitution} onChange={setEduInstitution} />
                <FormInput label="مجال التخصص" placeholder="علوم الحاسب ونظم المعلومات" value={eduField} onChange={setEduField} />
              </div>
              <FormTextarea
                label="تفاصيل إضافية أو مرتبة الشرف (اختياري)"
                placeholder="تفاصيل عن أطروحة التخرج أو التكريمات..."
                rows={2}
                value={eduDesc}
                onChange={setEduDesc}
              />
              <div className="flex justify-end">
                <Button size="sm" type="button" onClick={addEducation} className="gap-1.5">
                  <Plus className="h-3.5 w-3.5" />
                  إضافة المؤهل
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ────────── PROJECTS GRID SECTION ────────── */}
        {section.sectionType === 'projects_grid' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان قسم المشاريع في الصفحة"
              placeholder="معرض الأعمال والمشاريع"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-4 text-xs text-[var(--color-text-secondary)]">
              <p className="font-semibold text-[var(--color-text-primary)] mb-1">💡 إدارة المشاريع:</p>
              <p>
                يتم عرض المشاريع المنشورة تلقائياً في هذه الشبكة. يمكنك إضافة المشاريع، رفع صور الغلاف، وتحديد الروابط من خلال تبويب{' '}
                <span className="font-semibold text-[var(--color-primary)]">"المشاريع"</span> في الشريط العلوي.
              </p>
            </div>
          </div>
        )}

        {/* ────────── CTA BANNER SECTION ────────── */}
        {section.sectionType === 'cta_banner' && (
          <div className="space-y-4">
            <FormInput
              label="العنوان الجذاب (Headline)"
              placeholder="جاهز لبدء مشروعك القادم؟"
              value={(content.headline as string) ?? ''}
              onChange={(v) => updateField('headline', v)}
            />
            <FormTextarea
              label="النص الفرعي"
              placeholder="احجز جلسة استشارية مجانية لمناقشة أهدافك وتحويل فكرتك إلى واقع ملموس."
              rows={2}
              value={(content.subtext as string) ?? ''}
              onChange={(v) => updateField('subtext', v)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                label="نص زر الإجراء (Button Label)"
                placeholder="تواصل معي الآن"
                value={(content.buttonText as string) ?? ''}
                onChange={(v) => updateField('buttonText', v)}
              />
              <FormInput
                label="رابط زر الإجراء (URL)"
                placeholder="https://wa.me/... أو #contact"
                value={(content.buttonUrl as string) ?? ''}
                onChange={(v) => updateField('buttonUrl', v)}
              />
            </div>
          </div>
        )}

        {/* ────────── CUSTOM SECTION ────────── */}
        {section.sectionType === 'custom' && (
          <div className="space-y-4">
            <FormInput
              label="عنوان القسم"
              placeholder="عنوان مميز"
              value={(content.title as string) ?? ''}
              onChange={(v) => updateField('title', v)}
            />
            <FormTextarea
              label="المحتوى"
              placeholder="اكتب المحتوى الذي ترغب في عرضه في هذا القسم المخصص..."
              rows={5}
              value={(content.content as string) ?? ''}
              onChange={(v) => updateField('content', v)}
            />
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--color-border)] pt-4">
        <Button variant="ghost" size="sm" type="button" onClick={onCancel}>
          إلغاء
        </Button>
        <Button size="sm" type="button" onClick={handleSave} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          حفظ التغييرات
        </Button>
      </div>
    </div>
  )
}

/* ────────── Reusable Clean Form Inputs ────────── */

function FormInput({
  label,
  placeholder,
  value,
  onChange,
  icon,
}: {
  label: string
  placeholder?: string
  value: string
  onChange: (v: string) => void
  icon?: React.ReactNode
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]">{label}</label>
      <div className="relative flex items-center">
        {icon && <div className="absolute start-3 pointer-events-none">{icon}</div>}
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all focus:border-[var(--color-primary)] focus:outline-none ${
            icon ? 'ps-9 pe-3' : 'px-3'
          }`}
        />
      </div>
    </div>
  )
}

function FormTextarea({
  label,
  placeholder,
  value,
  onChange,
  rows = 4,
  hint,
}: {
  label: string
  placeholder?: string
  value: string
  onChange: (v: string) => void
  rows?: number
  hint?: string
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-[var(--color-text-secondary)]">{label}</label>
      <textarea
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all focus:border-[var(--color-primary)] focus:outline-none"
      />
      {hint && <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{hint}</p>}
    </div>
  )
}
