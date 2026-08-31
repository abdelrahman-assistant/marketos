'use client'

import { useCallback, useEffect, useRef, useState, type DragEvent, type MouseEvent as ReactMouseEvent } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Monitor,
  Smartphone,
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
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [reloadKey, setReloadKey] = useState(Date.now())
  const [addOpen, setAddOpen] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [leftWidth, setLeftWidth] = useState(420)
  const [rightWidth, setRightWidth] = useState(180)
  const [copied, setCopied] = useState(false)

  const firstRun = useRef(true)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const resize = useRef<{ which: 'left' | 'right'; startX: number; startW: number } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saving = useRef(false)
  const queued = useRef<ProfileFormState | null>(null)
  const stepsRef = useRef<StepDef[]>(steps)
  const { toast } = useToast()

  const persist = useCallback(async (): Promise<boolean> => {
    while (saving.current) {
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    saving.current = true
    let ok = true
    try {
      while (queued.current) {
        const payload = queued.current
        queued.current = null
        setStatus('saving')
        try {
          const sectionsPayload = [
            ...stepsRef.current.map((st) => ({ key: st.key, visible: true })),
            ...ALL_SECTIONS.filter((s) => !stepsRef.current.some((st) => st.key === s.key)).map((s) => ({
              key: s.key,
              visible: false,
            })),
          ]
          const patchBody = {
            ...payload,
            appearance: {
              ...(payload.appearance ?? {}),
              sections: sectionsPayload,
            },
          }
          const res = await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patchBody),
          })
          if (!res.ok) throw new Error('save failed')
          setStatus('saved')
          setReloadKey(Date.now())
        } catch {
          setStatus('error')
          ok = false
        }
      }
    } finally {
      saving.current = false
    }
    return ok
  }, [])

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    queued.current = state
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      void persist()
    }, 700)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [state, persist])

  useEffect(() => {
    const onMove = (e: globalThis.MouseEvent) => {
      const r = resize.current
      if (!r) return
      const dx = e.clientX - r.startX
      if (r.which === 'left') {
        setLeftWidth(Math.min(520, Math.max(280, r.startW + dx)))
      } else {
        setRightWidth(Math.min(300, Math.max(160, r.startW - dx)))
      }
    }
    const onUp = () => {
      resize.current = null
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
  }, [])

  const startResize = (which: 'left' | 'right') => (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault()
    resize.current = { which, startX: e.clientX, startW: which === 'left' ? leftWidth : rightWidth }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  const copyLink = async () => {
    if (!state.username?.trim()) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${state.username}`)
      setCopied(true)
      if (copiedTimer.current) clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      /* ignore */
    }
  }

  const backHref = workspaceId ? `/workspace/${workspaceId}/dashboard` : '/workspace'

  const appearancePublic = state.appearance as { isPublic?: boolean; passwordHash?: string } | null | undefined
  const canIframe =
    !!state.username?.trim() && appearancePublic?.isPublic !== false && !appearancePublic?.passwordHash
  if (typeof window !== 'undefined') console.log('[ProfileBuilder] canIframe =', canIframe)

  const isCompleted = (key: string) => completedMap[key] ?? false
  const isRequired = (key: string) => ALL_SECTIONS.find((s) => s.key === key)?.required ?? false

  const goTo = (idx: number) => {
    if (idx > current && steps[current]) {
      setCompletedMap((prev) => ({ ...prev, [steps[current].key]: true }))
    }
    setCurrent(idx)
  }

  const saveNow = async () => {
    queued.current = state
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const ok = await persist()
    toast(ok ? 'success' : 'error', ok ? '✓ تم حفظ البروفايل' : 'تعذر حفظ البروفايل')
  }

  const stepsFirstRun = useRef(true)

  useEffect(() => {
    stepsRef.current = steps
    if (stepsFirstRun.current) {
      stepsFirstRun.current = false
      return
    }
    saveNow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps])

  const handleCVImport = (data: ExtractedCV) => {
    setState((prev) => ({
      ...prev,
      ...(data.displayName ? { displayName: data.displayName } : {}),
      ...(data.jobTitle ? { professionalTitle: data.jobTitle } : {}),
      ...(data.bio ? { bio: data.bio } : {}),
      ...(data.skills.length > 0 ? { skills: data.skills } : {}),
      ...(data.contactLinks.length > 0 ? { contactLinks: data.contactLinks } : {}),
    }))
  }

  const addSection = (key: string) => {
    const def = ALL_SECTIONS.find((s) => s.key === key)
    if (!def) return
    const contactIdx = steps.findIndex((s) => s.key === 'contact')
    const insertAt = contactIdx === -1 ? steps.length : contactIdx
    const next = [...steps]
    next.splice(insertAt, 0, def)
    setSteps(next)
    if (insertAt <= current) setCurrent((c) => c + 1)
    setAddOpen(false)
  }

  const removeSection = (i: number) => {
    const next = steps.filter((_, idx) => idx !== i)
    setSteps(next)
    setCurrent((c) => {
      if (c >= next.length) return Math.max(0, next.length - 1)
      if (c > i) return c - 1
      return c
    })
  }

  const onDragStart = (i: number) => setDragIndex(i)
  const onDragOver = (e: DragEvent, i: number) => {
    e.preventDefault()
    if (dragOverIndex !== i) setDragOverIndex(i)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const from = dragIndex
    const to = dragOverIndex
    setDragIndex(null)
    setDragOverIndex(null)
    if (from === null || to === null || from === to) return
    const next = [...steps]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setSteps(next)
    setCurrent((c) => {
      if (c === from) return to
      if (from < to && c > from && c <= to) return c - 1
      if (from > to && c < from && c >= to) return c + 1
      return c
    })
  }
  const onDragEnd = () => {
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const renderActiveStep = () => {
    switch (steps[current]?.key) {
      case 'hero':
        return <HeroStep state={state} setState={setState} />
      case 'about':
        return <AboutStep state={state} setState={setState} />
      case 'projects':
        return <ProjectsStep state={state} setState={setState} />
      case 'skills':
        return <SkillsStep state={state} setState={setState} />
      case 'experience':
        return <ExperienceStep state={state} setState={setState} />
      case 'education':
        return <EducationStep state={state} setState={setState} />
      case 'contact':
        return <ContactStep state={state} setState={setState} />
      case 'appearance':
        return <AppearanceStep state={state} setState={setState} isPro={isPro} />
      default:
        return null
    }
  }

  const availableSections = ALL_SECTIONS.filter((s) => !steps.some((x) => x.key === s.key))

  const saveFooter = (
    <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
      <SaveBadge status={status} />
      <Button onClick={saveNow}>
        <Check className="h-4 w-4" />
        حفظ البروفايل
      </Button>
    </div>
  )

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowRight className="h-4 w-4" />
          العودة إلى لوحة التحكم
        </Link>

        <div className="flex items-center gap-2">
          <CVImportButton onImport={handleCVImport} />
          <button
            type="button"
            onClick={copyLink}
            disabled={!state.username?.trim()}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-green-500" />
                تم نسخ الرابط
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                نسخ الرابط
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.open(`/u/${state.username}`, '_blank', 'noopener')}
            disabled={!state.username?.trim()}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            فتح البروفايل
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] md:hidden"
          >
            <Eye className="h-3.5 w-3.5" />
            المعاينة
          </button>
          <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium transition-colors ${
                device === 'desktop' ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-muted)]'
              }`}
              aria-label="معاينة سطح المكتب"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium transition-colors ${
                device === 'mobile' ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-muted)]'
              }`}
              aria-label="معاينة الجوال"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile (< md): tabs + form below */}
      <div className="flex min-h-0 flex-1 flex-col md:hidden">
        <div className="border-b border-[var(--color-border)] px-4 py-3">
          <ProfileStepper
            steps={steps}
            current={current}
            completed={steps.map((s) => isCompleted(s.key))}
            onStepClick={goTo}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{renderActiveStep()}</div>
        {saveFooter}
      </div>

      {/* Desktop (md+): 3 columns */}
      <div
        className="hidden min-h-0 flex-1 md:grid"
        style={{ gridTemplateColumns: `${rightWidth}px 4px minmax(0, 1fr) 4px ${leftWidth}px` }}
      >
        {/* Left sidebar */}
        <aside className="flex min-h-0 flex-col bg-[var(--color-page)]">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-3 py-2.5">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">الأقسام</span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setAddOpen((v) => !v)}
                disabled={availableSections.length === 0}
                className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                إضافة قسم
              </button>
              {addOpen && (
                <div className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl">
                  {availableSections.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-[var(--color-text-muted)]">كل الأقسام مضافة بالفعل</p>
                  ) : (
                    <ul>
                      {availableSections.map((s) => (
                        <li key={s.key}>
                          <button
                            type="button"
                            onClick={() => addSection(s.key)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)]"
                          >
                            {s.icon}
                            {s.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto p-2">
            {steps.map((step, i) => {
              const active = i === current
              const dragOver = i === dragOverIndex && dragIndex !== null && dragIndex !== i
              const done = isCompleted(step.key)
              const required = isRequired(step.key)
              return (
                <li
                  key={step.key}
                  draggable
                  onDragStart={() => onDragStart(i)}
                  onDragOver={(e) => onDragOver(e, i)}
                  onDrop={onDrop}
                  onDragEnd={onDragEnd}
                  onClick={() => goTo(i)}
                  className={`group flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-l-2 border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                      : dragOver
                        ? 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] opacity-70'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <GripVertical className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] opacity-40 transition-opacity group-hover:opacity-100" />
                  {step.icon}
                  <span className="min-w-0 flex-1 truncate">{step.label}</span>
                  {done && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />}
                  {!required && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        removeSection(i)
                      }}
                      className="rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                      aria-label={'حذف ' + step.label}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </aside>

        {/* Resize handle: sections sidebar / center */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={startResize('right')}
          className="w-1 shrink-0 cursor-col-resize bg-gray-700 transition-colors hover:bg-blue-500"
        />

        {/* Center: preview */}
        <section className="min-h-0 overflow-y-auto bg-[var(--color-page)] p-4">
          {canIframe ? (
            <PublicPreview username={state.username} device={device} reloadKey={reloadKey} />
          ) : (
            <ProfilePreview state={state} device={device} />
          )}
        </section>

        {/* Resize handle: center / form panel */}
        <div
          role="separator"
          aria-orientation="vertical"
          onMouseDown={startResize('left')}
          className="w-1 shrink-0 cursor-col-resize bg-gray-700 transition-colors hover:bg-blue-500"
        />

        {/* Right: form panel */}
        <aside className="flex min-h-0 flex-col bg-[var(--color-surface)]">
          <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-4 py-2.5">
            <span className="text-[var(--color-text-muted)]">{steps[current]?.icon}</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">
              {steps[current]?.label ?? '—'}
            </span>
          </div>
<div className="min-h-0 flex-1 overflow-y-auto p-5">{renderActiveStep()}</div>
          {saveFooter}
        </aside>
      </div>

      {/* Mobile preview drawer */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/50 md:hidden" onClick={() => setPreviewOpen(false)}>
          <div className="flex items-center justify-between bg-[var(--color-surface)] px-4 py-3" onClick={(e) => e.stopPropagation()}>
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">معاينة البروفايل</span>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-[var(--radius-md)] p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
              aria-label="إغلاق المعاينة"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--color-page)] p-4" onClick={(e) => e.stopPropagation()}>
            {canIframe ? (
              <PublicPreview username={state.username} device={device} reloadKey={reloadKey} />
            ) : (
              <ProfilePreview state={state} device={device} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SaveBadge({ status }: { status: SaveStatus }) {
  if (status === 'saving')
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)]">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        جارٍ الحفظ...
      </span>
    )
  if (status === 'saved')
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-success)]">
        <Check className="h-3.5 w-3.5" />
        تم حفظ التغييرات تلقائياً
      </span>
    )
  if (status === 'error')
    return <span className="text-xs font-medium text-[var(--color-danger)]">تعذر الحفظ، حاول مرة أخرى</span>
  return <span className="text-xs text-[var(--color-text-muted)]">يتم الحفظ تلقائياً</span>
}