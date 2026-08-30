'use client'

import { useRef, useState } from 'react'
import { Upload, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

export interface ExtractedCV {
  displayName: string | null
  jobTitle: string | null
  bio: string | null
  skills: string[]
  contactLinks: { label: string; url: string }[]
}

interface ImportResult {
  extracted: { skills: string[]; contactLinks: { label: string; url: string }[] }
  fullText: string
  confidence: { email: boolean; phone: boolean; linkedin: boolean; instagram: boolean; skills: boolean }
}

export function CVImportButton({ onImport }: { onImport: (data: ExtractedCV) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const { toast } = useToast()

  const handleFile = async (file: File) => {
    if (!file) return
    setUploading(true)
    try {
      const body = new FormData()
      body.append('cv', file)
      const res = await fetch('/api/profile/import-cv', { method: 'POST', body })
      const data = await res.json()
      if (!res.ok) {
        toast('error', data?.error || 'فشل تحليل الـ CV، حاول مرة أخرى')
        return
      }
      setResult(data)
    } catch {
      toast('error', 'فشل تحليل الـ CV، حاول مرة أخرى')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const apply = () => {
    if (!result) return
    onImport({
      displayName: null,
      jobTitle: null,
      bio: null,
      skills: result.extracted.skills,
      contactLinks: result.extracted.contactLinks,
    })
    setResult(null)
  }

  const contactRows: { icon: string; label: string; found: boolean; value: string }[] = []
  if (result) {
    const links = result.extracted.contactLinks
    const findByLabel = (label: string) => links.find((c) => c.label === label)?.url ?? ''
    const email = findByLabel('email').replace(/^mailto:/, '')
    const phone = findByLabel('whatsapp').replace(/^https:\/\/wa\.me\//, '')
    const linkedin = findByLabel('linkedin')
    const instagram = findByLabel('instagram')
    contactRows.push(
      { icon: '📧', label: 'الإيميل', found: result.confidence.email, value: email },
      { icon: '📱', label: 'رقم الواتساب', found: result.confidence.phone, value: phone },
      { icon: '💼', label: 'LinkedIn', found: result.confidence.linkedin, value: linkedin },
      { icon: '📷', label: 'Instagram', found: result.confidence.instagram, value: instagram },
    )
  }
  const hasData = !!result && (result.extracted.skills.length > 0 || result.extracted.contactLinks.length > 0)

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".docx"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
        {uploading ? 'جاري تحليل الـ CV...' : '📄 استيراد من CV (.docx)'}
      </button>

      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">📄 نتيجة استيراد الـ CV</span>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="rounded-[var(--radius-md)] p-2 text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)]"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid max-h-[70vh] grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-2">
              {/* Left panel — extracted data */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-success)]">✅ تم استخراجه</p>
                <ul className="space-y-1.5">
                  {contactRows.map((row) => (
                    <Row key={row.label} icon={row.icon} label={row.label} found={row.found} value={row.value} />
                  ))}
                  <Row icon="🎯" label={result.confidence.skills ? `${result.extracted.skills.length} مهارات` : 'المهارات'} found={result.confidence.skills} value="" />
                </ul>

                <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-[var(--color-danger)]">❌ لم يُستخرج</p>
                <ul className="space-y-1 text-sm text-[var(--color-text-muted)]">
                  <li>• الاسم</li>
                  <li>• المسمى الوظيفي</li>
                  <li>• النبذة التعريفية</li>
                </ul>
              </div>

              {/* Right panel — full text */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">📋 النص الكامل</p>
                <textarea
                  readOnly
                  value={result.fullText}
                  className="h-64 w-full resize-none select-all overflow-y-auto rounded border border-gray-700 bg-gray-900 p-3 font-mono text-xs text-gray-200"
                  onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                />
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">انقر على النص لتحديده كله — انسخ منه الاسم والمسمى الوظيفي والنبذة</p>
                <p className="mt-2 text-xs text-[var(--color-text-muted)]">💡 انسخ منه الاسم، المسمى الوظيفي، والنبذة يدوياً في الحقول</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--color-border)] px-4 py-3">
              <Button variant="secondary" onClick={() => setResult(null)}>
                إلغاء
              </Button>
              <Button onClick={apply} disabled={!hasData}>
                تطبيق البيانات المستخرجة
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Row({ icon, label, found, value }: { icon: string; label: string; found: boolean; value: string }) {
  return (
    <li className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] px-3 py-1.5">
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-text-primary)]">{label}</span>
      {value && <span className="max-w-[45%] truncate text-xs text-[var(--color-text-muted)]" dir="ltr">{value}</span>}
      <span className={`shrink-0 text-xs font-bold ${found ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
        {found ? '✓' : '✗'}
      </span>
    </li>
  )
}