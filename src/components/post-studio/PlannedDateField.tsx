'use client'

import { useState, useEffect } from 'react'
import { CalendarDays, X } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { formatPlannedDate } from '@/lib/calendar-utils'
import { useI18n } from '@/components/I18nProvider'


interface PlannedDateFieldProps {
  value: string | null
  onChange: (iso: string | null) => void
  disabled: boolean
}

function toDateInput(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toTimeInput(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function PlannedDateField({ value, onChange, disabled }: PlannedDateFieldProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open])

  const openPopover = () => {
    const seed = value ? new Date(value) : new Date()
    setDate(toDateInput(seed))
    setTime(toTimeInput(seed))
    setOpen(true)
  }

  const apply = () => {
    if (!date) return
    const next = new Date(`${date}T${time || '09:00'}`)
    if (isNaN(next.getTime())) return
    onChange(next.toISOString())
    setOpen(false)
  }

  const clear = () => {
    onChange(null)
    setOpen(false)
  }

  return (
    <div className="min-w-0">
      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
        <CalendarDays className="hidden h-3.5 w-3.5 xl:block" />
        {t('Planned date')}
      </label>
      <div className="relative mt-1.5">
        <button
          type="button"
          onClick={openPopover}
          disabled={disabled}
          className="h-[38px] w-full truncate rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-left text-[13px] text-[var(--color-text-primary)] disabled:opacity-60 disabled:cursor-default hover:border-[var(--color-border)]/80 hover:bg-[var(--color-surface-secondary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] transition-colors cursor-pointer disabled:hover:bg-[var(--color-surface)]"
          aria-label={t('Set planned date')}
        >
          {value ? formatPlannedDate(value) : disabled ? t('No planned date') : t('Set planned date')}
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <div className="absolute right-0 z-40 mt-1.5 w-64 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-xl)]">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={t('Date')}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="[color-scheme:dark]"
                />
                <Input
                  label={t('Time')}
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="[color-scheme:dark]"
                />
              </div>
              <div className="mt-4 flex items-center gap-2">
                {value ? (
                  <Button variant="ghost" className="h-9 flex-1 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10" onClick={clear}>
                    <X className="h-3.5 w-3.5" />
                    {t('Clear')}
                  </Button>
                ) : (
                  <Button variant="ghost" className="h-9 flex-1" onClick={() => setOpen(false)}>
                    {t('Cancel')}
                  </Button>
                )}
                <Button variant="secondary" className="h-9 flex-1" onClick={apply}>
                  {t('Save')}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
