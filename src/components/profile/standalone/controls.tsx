'use client'

import { forwardRef, useState } from 'react'
import { X } from 'lucide-react'

const baseControl =
  'w-full rounded-[14px] bg-[var(--color-surface)] border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent'

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }
>(({ label, className = '', id, ...props }, ref) => {
  const areaId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={areaId} className="text-sm font-medium text-[var(--color-text-secondary)]">
          {label}
        </label>
      )}
      <textarea ref={ref} id={areaId} className={`${baseControl} py-3 min-h-[96px] resize-y ${className}`} {...props} />
    </div>
  )
})
TextArea.displayName = 'TextArea'

export function SectionCard({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
      {title && <h4 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{title}</h4>}
      {children}
    </div>
  )
}

export const inputClass = baseControl + ' h-12'

export function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')

  function commit() {
    const v = draft.trim()
    if (v && !value.includes(v)) onChange([...value, v])
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-secondary)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)]"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-danger)]"
              aria-label={`حذف ${tag}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            commit()
          } else if (e.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
        onBlur={commit}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  )
}
