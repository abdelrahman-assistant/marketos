'use client'

import { useState } from 'react'
import { ChevronUp, ChevronDown, Plus, Trash2, Pencil, ImageOff } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Drawer } from '@/components/ui/Drawer'
import { TextArea, SectionCard, inputClass, TagInput } from '../controls'
import { SafeImage } from '../SafeImage'
import type { Lang } from '../i18n'
import type { ProfileFormState, ProjectItem } from '../types'

interface ProjectForm {
  id: string
  title: { ar: string; en: string }
  imageUrl: string
  description: { ar: string; en: string }
  projectLink: string
  tags: string[]
}

function emptyForm(): ProjectForm {
  return { id: crypto.randomUUID(), title: { ar: '', en: '' }, imageUrl: '', description: { ar: '', en: '' }, projectLink: '', tags: [] }
}

export function ProjectsStep({
  state,
  setState,
  lang = 'ar',
}: {
  state: ProfileFormState
  setState: React.Dispatch<React.SetStateAction<ProfileFormState>>
  lang?: Lang
}) {
  const isEn = lang === 'en'
  const projects = state.projects ?? []

  const setProjects = (next: ProjectItem[]) => setState((s) => ({ ...s, projects: next }))

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [form, setForm] = useState<ProjectForm>(emptyForm())

  function openAdd() {
    setEditingIdx(null)
    setForm(emptyForm())
    setDrawerOpen(true)
  }

  function openEdit(idx: number) {
    const p = projects[idx]
    setEditingIdx(idx)
    setForm({
      id: p.id,
      title: { ar: p.title?.ar ?? '', en: p.title?.en ?? '' },
      imageUrl: p.imageUrl ?? '',
      description: { ar: p.description?.ar ?? '', en: p.description?.en ?? '' },
      projectLink: p.projectLink,
      tags: p.tags,
    })
    setDrawerOpen(true)
  }

  function save() {
    const payload: ProjectItem = {
      id: form.id,
      title: { ar: form.title.ar.trim(), en: form.title.en.trim() },
      imageUrl: form.imageUrl.trim() || null,
      description: { ar: form.description.ar.trim(), en: form.description.en.trim() },
      projectLink: form.projectLink.trim(),
      tags: form.tags.map((t) => t.trim()).filter(Boolean),
    }
    if (editingIdx === null) {
      setProjects([...projects, payload])
    } else {
      setProjects(projects.map((p, i) => (i === editingIdx ? payload : p)))
    }
    setDrawerOpen(false)
  }

  const remove = (idx: number) => setProjects(projects.filter((_, i) => i !== idx))

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= projects.length) return
    const next = [...projects]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setProjects(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{isEn ? 'Projects' : 'المشاريع (Projects)'}</h4>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {isEn ? 'Add project' : 'إضافة مشروع'}
        </button>
      </div>

      {projects.length === 0 && (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-muted)]">
          {isEn ? 'No projects yet. Add your first project to show in the portfolio.' : 'لا توجد مشاريع بعد. أضف مشروعك الأول ليعرض في معرض الأعمال.'}
        </p>
      )}

      <div className="space-y-3">
        {projects.map((p, idx) => (
          <SectionCard key={p.id}>
            <div className="flex items-start gap-3">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]">
                <SafeImage
                  src={p.imageUrl}
                  alt={p.title?.[lang] ?? ''}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full items-center justify-center text-[var(--color-text-muted)]">
                      <ImageOff className="h-5 w-5" />
                    </div>
                  }
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">{p.title?.[lang] || (isEn ? 'Untitled project' : 'مشروع بدون عنوان')}</p>
                {p.tags.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {p.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] text-[var(--color-text-secondary)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأعلى"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === projects.length - 1}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)] disabled:opacity-30"
                  aria-label="تحريك لأسفل"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(idx)}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-primary)]"
                  aria-label="تعديل"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  aria-label="حذف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </SectionCard>
        ))}
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingIdx === null ? (isEn ? 'New project' : 'مشروع جديد') : (isEn ? 'Edit project' : 'تعديل المشروع')}
        wide
      >
        <div className="flex flex-col gap-4 p-6">
          <Input
            label={isEn ? 'Project title' : 'عنوان المشروع'}
            value={form.title[lang]}
            onChange={(e) => setForm((f) => ({ ...f, title: { ...f.title, [lang]: e.target.value } }))}
            placeholder={isEn ? 'e.g. Product Launch Campaign' : 'مثال: حملة إطلاق منتج'}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">{isEn ? 'Project image (URL)' : 'صورة المشروع (رابط URL)'}</label>
            <input
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="https://..."
              className={inputClass}
            />
            {form.imageUrl && (
              <SafeImage
                src={form.imageUrl}
                alt={isEn ? 'Preview' : 'معاينة'}
                className="mt-2 h-32 w-full rounded-[var(--radius-md)] object-cover"
                fallback={
                  <div className="mt-2 flex h-32 w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
                    <ImageOff className="h-6 w-6" />
                  </div>
                }
              />
            )}
          </div>

          <TextArea
            label={isEn ? 'Project description' : 'وصف المشروع'}
            value={form.description[lang]}
            onChange={(e) => setForm((f) => ({ ...f, description: { ...f.description, [lang]: e.target.value } }))}
            placeholder={isEn ? 'A summary of the project and its achievements...' : 'نبذة عن المشروع وإنجازاته...'}
          />

          <Input
            label={isEn ? 'Project link' : 'رابط المشروع'}
            value={form.projectLink}
            onChange={(e) => setForm((f) => ({ ...f, projectLink: e.target.value }))}
            placeholder="https://..."
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">{isEn ? 'Skills / Tags' : 'المهارات / الوسوم (Tags)'}</label>
            <TagInput value={form.tags} onChange={(tags) => setForm((f) => ({ ...f, tags }))} placeholder={isEn ? 'Type a tag and press Enter' : 'اكتب وسمًا واضغط Enter'} />
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)]"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {isEn ? 'Save' : 'حفظ'}
            </button>
          </div>
        </div>
      </Drawer>
    </div>
  )
}
