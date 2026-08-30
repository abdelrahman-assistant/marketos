'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Monitor, Smartphone, Eye, X, ArrowLeft, Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { ProfilePreview } from './ProfilePreview'
import { ProfileStepper, type StepDef } from './ProfileStepper'
import { HeroStep } from './steps/HeroStep'
import { AboutStep } from './steps/AboutStep'
import { ProjectsStep } from './steps/ProjectsStep'
import { SkillsStep } from './steps/SkillsStep'
import { ExperienceStep } from './steps/ExperienceStep'
import { EducationStep } from './steps/EducationStep'
import { ContactStep } from './steps/ContactStep'
import { profileToState, type ProfileFormState, type SaveStatus } from './types'
import type { ProfileView } from '@/lib/portfolio'

const STEPS: StepDef[] = [
  { key: 'hero', label: 'Hero', icon: <span /> },
  { key: 'about', label: 'About', icon: <span /> },
  { key: 'projects', label: 'المشاريع', icon: <span /> },
  { key: 'skills', label: 'المهارات', icon: <span /> },
  { key: 'experience', label: 'الخبرات', icon: <span /> },
  { key: 'education', label: 'التعليم', icon: <span /> },
  { key: 'contact', label: 'روابط التواصل', icon: <span /> },
]

export function ProfileBuilder({ profile, workspaceId }: { profile: ProfileView; workspaceId: string }) {
  const [state, setState] = useState<ProfileFormState>(() => profileToState(profile))
  const [current, setCurrent] = useState(0)
  const [completed, setCompleted] = useState<boolean[]>([false, false, false, false, false, false, false])
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('idle')

  const firstRun = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saving = useRef(false)
  const queued = useRef<ProfileFormState | null>(null)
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
          const res = await fetch('/api/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
          if (!res.ok) throw new Error('save failed')
          setStatus('saved')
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

  const last = STEPS.length - 1
  const percent = Math.round((completed.filter(Boolean).length / STEPS.length) * 100)
  const backHref = workspaceId ? `/workspace/${workspaceId}/dashboard` : '/workspace'

  const goTo = (idx: number) => {
    if (idx > current) setCompleted((c) => c.map((v, i) => (i === current ? true : v)))
    setCurrent(idx)
  }
  const next = () => goTo(Math.min(last, current + 1))
  const prev = () => setCurrent((c) => Math.max(0, c - 1))

  const saveNow = async () => {
    queued.current = state
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const ok = await persist()
    toast(ok ? 'success' : 'error', ok ? '✓ تم حفظ البروفايل' : 'تعذر حفظ البروفايل')
  }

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
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] lg:hidden"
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

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[40%_60%]">
        {/* Live preview (desktop) */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-page)] p-4 lg:block">
          <ProfilePreview state={state} device={device} />
        </aside>

        {/* Editor */}
        <section className="flex min-h-0 flex-col">
          <div className="border-b border-[var(--color-border)] px-4 py-3">
            <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
              <div className="h-full bg-[var(--color-primary)] transition-all duration-300" style={{ width: `${percent}%` }} />
            </div>
            <ProfileStepper steps={STEPS} current={current} completed={completed} onStepClick={goTo} />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {current === 0 && <HeroStep state={state} setState={setState} />}
            {current === 1 && <AboutStep state={state} setState={setState} />}
            {current === 2 && <ProjectsStep state={state} setState={setState} />}
            {current === 3 && <SkillsStep state={state} setState={setState} />}
            {current === 4 && <ExperienceStep state={state} setState={setState} />}
            {current === 5 && <EducationStep state={state} setState={setState} />}
            {current === 6 && <ContactStep state={state} setState={setState} />}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
            <Button variant="secondary" onClick={prev} disabled={current === 0}>
              <ArrowRight className="h-4 w-4 rotate-180" />
              السابق
            </Button>

            <SaveBadge status={status} />

            {current < last ? (
              <Button onClick={next}>
                التالي
                <ArrowLeft className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={saveNow}>
                <Check className="h-4 w-4" />
                حفظ البروفايل
              </Button>
            )}
          </div>
        </section>
      </div>

      {/* Mobile preview drawer */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/50 lg:hidden" onClick={() => setPreviewOpen(false)}>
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
            <ProfilePreview state={state} device={device} />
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
