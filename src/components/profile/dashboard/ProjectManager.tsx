'use client'

import { useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Loader2,
  X,
  Check,
  Tag,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'

export interface ProjectPage {
  id: string
  title: string
  slug: string
  description: string | null
  coverImage: string | null
  projectUrl?: string | null
  tags: string[]
  isPublished: boolean
  sortOrder: number
}

interface ProjectManagerProps {
  projects: ProjectPage[]
  setProjects: React.Dispatch<React.SetStateAction<ProjectPage[]>>
  profileId: string
}

interface ProjectFormState {
  id?: string
  title: string
  slug: string
  description: string
  coverImage: string
  projectUrl: string
  tags: string[]
  isPublished: boolean
}

const DEFAULT_FORM: ProjectFormState = {
  title: '',
  slug: '',
  description: '',
  coverImage: '',
  projectUrl: '',
  tags: [],
  isPublished: true,
}

export function ProjectManager({ projects, setProjects }: ProjectManagerProps) {
  const { toast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<ProjectFormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [tagInput, setTagInput] = useState('')

  // Delete state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const publishedCount = projects.filter((p) => p.isPublished).length

  const openCreateModal = () => {
    setEditingProject({ ...DEFAULT_FORM })
    setTagInput('')
    setModalOpen(true)
  }

  const openEditModal = (project: ProjectPage) => {
    setEditingProject({
      id: project.id,
      title: project.title,
      slug: project.slug,
      description: project.description || '',
      coverImage: project.coverImage || '',
      projectUrl: project.projectUrl || '',
      tags: project.tags || [],
      isPublished: project.isPublished,
    })
    setTagInput('')
    setModalOpen(true)
  }

  const handleSaveProject = async () => {
    if (!editingProject || !editingProject.title.trim()) {
      toast('error', 'يرجى إدخال عنوان المشروع')
      return
    }

    setSaving(true)
    try {
      if (editingProject.id) {
        // Edit existing project
        const res = await fetch(`/api/profile/projects/${editingProject.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: editingProject.title.trim(),
            description: editingProject.description.trim() || null,
            coverImage: editingProject.coverImage.trim() || null,
            projectUrl: editingProject.projectUrl.trim() || null,
            tags: editingProject.tags,
            isPublished: editingProject.isPublished,
          }),
        })
        if (res.ok) {
          const { project } = await res.json()
          setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)))
          toast('success', 'تم تحديث المشروع بنجاح')
          setModalOpen(false)
        } else {
          toast('error', 'فشل تحديث المشروع')
        }
      } else {
        // Create new project
        const res = await fetch('/api/profile/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: editingProject.title.trim(),
            description: editingProject.description.trim() || null,
            coverImage: editingProject.coverImage.trim() || null,
            projectUrl: editingProject.projectUrl.trim() || null,
            tags: editingProject.tags,
            isPublished: editingProject.isPublished,
          }),
        })
        if (res.ok) {
          const { project } = await res.json()
          setProjects((prev) => [...prev, project])
          toast('success', 'تم إضافة المشروع بنجاح')
          setModalOpen(false)
        } else {
          toast('error', 'فشل إضافة المشروع')
        }
      }
    } catch {
      toast('error', 'حدث خطأ أثناء حفظ المشروع')
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePublish = async (id: string, current: boolean) => {
    // Optimistic update
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, isPublished: !current } : p)))
    try {
      const res = await fetch(`/api/profile/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: !current }),
      })
      if (!res.ok) {
        // Revert on failure
        setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, isPublished: current } : p)))
        toast('error', 'تعذر تحديث حالة المشروع')
      } else {
        toast('success', !current ? 'تم نشر المشروع في المعرض' : 'تم إخفاء المشروع')
      }
    } catch {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, isPublished: current } : p)))
      toast('error', 'تعذر تحديث حالة المشروع')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/profile/projects/${deleteTargetId}`, { method: 'DELETE' })
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== deleteTargetId))
        toast('success', 'تم حذف المشروع بنجاح')
      } else {
        toast('error', 'فشل حذف المشروع')
      }
    } catch {
      toast('error', 'حدث خطأ أثناء حذف المشروع')
    } finally {
      setDeleting(false)
      setDeleteTargetId(null)
    }
  }

  // Tag helpers inside modal
  const addTag = (tag: string) => {
    const trimmed = tag.trim()
    if (!trimmed || !editingProject || editingProject.tags.includes(trimmed)) return
    setEditingProject({ ...editingProject, tags: [...editingProject.tags, trimmed] })
    setTagInput('')
  }

  const removeTag = (tagToRemove: string) => {
    if (!editingProject) return
    setEditingProject({
      ...editingProject,
      tags: editingProject.tags.filter((t) => t !== tagToRemove),
    })
  }

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Header & Stats Bar */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[var(--color-border)] pb-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text-primary)]">معرض المشاريع والأعمال</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            أدر المشاريع التي تظهر في صفحتك العامة وفي شبكة الأعمال ({publishedCount} من {projects.length} منشور)
          </p>
        </div>
        <Button size="sm" onClick={openCreateModal} className="gap-1.5 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          إضافة مشروع جديد
        </Button>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <FolderKanban className="h-7 w-7" />
          </div>
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">لا توجد مشاريع مضافة حتى الآن</h3>
          <p className="mt-1 max-w-sm text-xs text-[var(--color-text-muted)]">
            أضف أبرز أعمالك ومشاريعك السابقة مع صور الغلاف وتفاصيل المشروع لعرضها للزوار والعملاء.
          </p>
          <Button size="sm" onClick={openCreateModal} className="mt-5 gap-1.5">
            <Plus className="h-4 w-4" />
            إضافة أول مشروع
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs transition-all duration-200 hover:border-[var(--color-primary)]/30 hover:shadow-md"
            >
              {/* Cover Image Area */}
              <div className="relative h-44 w-full overflow-hidden bg-[var(--color-surface-secondary)]">
                {project.coverImage ? (
                  <img
                    src={project.coverImage}
                    alt={project.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--color-text-muted)]">
                    <ImageIcon className="h-8 w-8 opacity-40" />
                    <span className="text-[11px]">بدون صورة غلاف</span>
                  </div>
                )}

                {/* Status Badge */}
                <div className="absolute start-3 top-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${
                      project.isPublished
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                        : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        project.isPublished ? 'bg-emerald-500' : 'bg-zinc-400'
                      }`}
                    />
                    {project.isPublished ? 'منشور' : 'مسودة'}
                  </span>
                </div>
              </div>

              {/* Content Info */}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                      {project.title}
                    </h3>
                    {project.projectUrl && (
                      <a
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="زيارة رابط المشروع"
                        className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {project.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                      {project.description}
                    </p>
                  )}

                  {/* Tags */}
                  {project.tags && project.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-medium text-[var(--color-primary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Action Strip */}
                <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(project.id, project.isPublished)}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1 text-xs text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
                  >
                    {project.isPublished ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 text-[var(--color-success)]" />
                        <span>نشر</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="تعديل المشروع"
                      onClick={() => openEditModal(project)}
                      className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="حذف المشروع"
                      onClick={() => setDeleteTargetId(project.id)}
                      className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Quick Add Card */}
          <button
            type="button"
            onClick={openCreateModal}
            className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/40 p-6 text-center transition-all duration-200 hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--color-text-primary)]">إضافة مشروع جديد</p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">انقر لفتح نموذج الإضافة</p>
            </div>
          </button>
        </div>
      )}

      {/* ────────── Project Create / Edit Modal ────────── */}
      {modalOpen && editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-lg rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            {/* Modal Header */}
            <div className="mb-5 flex items-center justify-between border-b border-[var(--color-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                {editingProject.id ? 'تعديل بيانات المشروع' : 'إضافة مشروع جديد'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form Fields */}
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">عنوان المشروع *</label>
                <input
                  type="text"
                  placeholder="مثال: تطبيق توصيل الطلبات السريع"
                  value={editingProject.title}
                  onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">وصف المشروع</label>
                <textarea
                  placeholder="اكتب نبذة مختصرة عن فكرة المشروع، التحديات، والتقنيات المستخدمة..."
                  rows={3}
                  value={editingProject.description}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>

              {/* Cover Image URL with preview */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">رابط صورة الغلاف (Cover Image)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={editingProject.coverImage}
                    onChange={(e) => setEditingProject({ ...editingProject, coverImage: e.target.value })}
                    className="flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                  />
                  {editingProject.coverImage && (
                    <div className="h-8 w-12 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)]">
                      <img src={editingProject.coverImage} alt="Preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">رابط المشروع الحي (Live Link)</label>
                <input
                  type="url"
                  placeholder="https://myproject.com"
                  value={editingProject.projectUrl}
                  onChange={(e) => setEditingProject({ ...editingProject, projectUrl: e.target.value })}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>

              {/* Tags Input */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">الوسوم والتقنيات (Tags)</label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {editingProject.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs text-[var(--color-primary)] font-medium"
                    >
                      <Tag className="h-2.5 w-2.5" />
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="اكتب وسماً ثم اضغط Enter (مثال: Figma, React)..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addTag(tagInput)
                      }
                    }}
                    className="flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                  />
                  <Button size="sm" type="button" variant="secondary" onClick={() => addTag(tagInput)}>
                    إضافة وسم
                  </Button>
                </div>
              </div>

              {/* Publish Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="project-publish-check"
                  checked={editingProject.isPublished}
                  onChange={(e) => setEditingProject({ ...editingProject, isPublished: e.target.checked })}
                  className="h-4 w-4 rounded-[var(--radius-sm)] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <label htmlFor="project-publish-check" className="text-xs text-[var(--color-text-primary)] font-medium cursor-pointer">
                  نشر هذا المشروع فوراً في الصفحة العامة
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-6 flex justify-end gap-2 border-t border-[var(--color-border)] pt-4">
              <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                إلغاء
              </Button>
              <Button size="sm" onClick={handleSaveProject} disabled={saving} className="gap-1.5">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {editingProject.id ? 'حفظ التعديلات' : 'إنشاء المشروع'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="حذف المشروع"
        message="هل أنت متأكد من رغبتك في حذف هذا المشروع؟ سيتم حذفه نهائياً من ملفك التعريفي."
        confirmLabel="حذف المشروع"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
