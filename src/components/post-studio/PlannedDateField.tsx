'use client'

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { getPublishSlots } from '@/lib/actions/slots'
import { nextFreeSlots } from '@/lib/slots-next'
import { CalendarDays, Clock, Sparkles, Check } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { formatPlannedDate } from '@/lib/calendar-utils'
import { useI18n } from '@/components/I18nProvider'
import { formatInZone, partsInZone, zoneShort, zonedToIso } from '@/lib/timezone'

interface PlannedDateFieldProps {
  value: string | null
  onChange: (iso: string | null) => void
  disabled: boolean
  proposed?: boolean
  /** Wall-clock times are read in this zone. */
  timezone?: string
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

export function PlannedDateField({ value, onChange, disabled, proposed, timezone }: PlannedDateFieldProps) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const popoverRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  // The popover lives in a portal and is clamped to the viewport: inside the
  // editor card an absolutely positioned panel was clipped by the card edge
  // (worst in RTL and on a phone), so it opened "half eaten".
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null)
  const pathname = usePathname()
  const wsId = /^\/workspace\/([^/]+)/.exec(pathname || '')?.[1] ?? null
  const [slotTimes, setSlotTimes] = useState<Date[]>([])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const clickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (popoverRef.current && !popoverRef.current.contains(target) && !triggerRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', handler)
    document.addEventListener('mousedown', clickOutside)
    return () => {
      window.removeEventListener('keydown', handler)
      document.removeEventListener('mousedown', clickOutside)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onMove = () => placePopover()
    window.addEventListener('resize', onMove)
    window.addEventListener('scroll', onMove, true)
    return () => {
      window.removeEventListener('resize', onMove)
      window.removeEventListener('scroll', onMove, true)
    }
  }, [open])

  const placePopover = () => {
    const r = triggerRef.current?.getBoundingClientRect()
    if (!r) return
    const vw = window.innerWidth
    const vh = window.innerHeight
    const margin = 8
    const width = Math.min(288, vw - margin * 2)
    const below = vh - r.bottom - margin
    const above = r.top - margin
    const up = below < 380 && above > below
    // Right-align to the trigger in RTL, left-align in LTR, then clamp inside.
    const rtl = getComputedStyle(document.documentElement).getPropertyValue('direction') === 'rtl'
    const wanted = rtl ? r.right - width : r.left
    const left = Math.min(Math.max(margin, wanted), vw - width - margin)
    if (up) {
      setOpenUp(true)
      setPos({ bottom: vh - r.top + margin, left, width, maxHeight: Math.max(200, above) })
    } else {
      setOpenUp(false)
      setPos({ top: r.bottom + margin, left, width, maxHeight: Math.max(200, below) })
    }
  }

  const openPopover = (e?: React.MouseEvent<HTMLElement>) => {
    if (disabled) return
    placePopover()
    if (value && timezone) {
      const p = partsInZone(value, timezone)
      setDate(p.date)
      setTime(p.time)
    } else {
      const seed = value ? new Date(value) : new Date()
      // Default to next hour if empty
      if (!value) seed.setHours(seed.getHours() + 1, 0, 0, 0)
      setDate(toDateInput(seed))
      setTime(toTimeInput(seed))
    }
    setOpen(true)
    if (wsId && wsId !== 'report') {
      getPublishSlots(wsId).then((r) => setSlotTimes(nextFreeSlots(r.slots, r.taken, 3))).catch(() => setSlotTimes([]))
    }
  }

  const apply = () => {
    if (!date) return
    const next = timezone ? zonedToIso(date, time || '09:00', timezone) : new Date(`${date}T${time || '09:00'}`).toISOString()
    if (!next) return
    onChange(next)
    setOpen(false)
  }

  const clear = () => {
    onChange(null)
    setOpen(false)
  }

  /** Today's calendar date in the chosen zone. */
  const wallToday = () => (timezone ? partsInZone(new Date().toISOString(), timezone).date : toDateInput(new Date()))
  const wallAdd = (days: number) => {
    const d = new Date(`${wallToday()}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }
  const at = (dateStr: string, hours: number, minutes: number) => {
    const hh = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
    if (timezone) return zonedToIso(dateStr, hh, timezone)
    return new Date(`${dateStr}T${hh}`).toISOString()
  }

  const applyPreset = (daysFromNow: number, hours: number, minutes: number = 0) => {
    const iso = at(wallAdd(daysFromNow), hours, minutes)
    if (iso) onChange(iso)
    setOpen(false)
  }

  const getNextMonday = () => {
    const base = wallAdd(0)
    const day = new Date(`${base}T12:00:00Z`).getUTCDay()
    const diff = ((8 - day) % 7) || 7
    const iso = at(wallAdd(diff), 10, 0)
    if (iso) onChange(iso)
    setOpen(false)
  }

  return (
    <div className="relative min-w-0">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          <CalendarDays className="h-3.5 w-3.5" />
          {proposed ? t('Proposed date & time') : t('Schedule Date')}
        </label>
        {value && !disabled && (
          <button
            type="button"
            onClick={clear}
            className="text-[11px] font-medium text-[var(--color-text-muted)] hover:text-red-500 cursor-pointer"
          >
            {t('Clear')}
          </button>
        )}
      </div>

      <div className="relative mt-1.5">
        <button
          type="button"
          onClick={(e) => openPopover(e)}
          disabled={disabled}
          className={`flex h-10 w-full items-center justify-between rounded-[10px] border px-3 text-left text-xs transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
            value
              ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary-light)]/20 text-[var(--color-text-primary)] font-medium ring-1 ring-[var(--color-primary)]/20'
              : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-border)]/80 hover:bg-[var(--color-surface-secondary)]'
          }`}
          ref={triggerRef}
          aria-label={t('Set planned date')}
        >
          <div className="flex items-center gap-2 truncate">
            <Clock className={`h-3.5 w-3.5 shrink-0 ${value ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`} />
            <span className="truncate">
              {value ? (timezone ? `${formatInZone(value, timezone, lang)} · ${zoneShort(timezone)}` : formatPlannedDate(value)) : t('Pick date & time…')}
            </span>
          </div>
          {value && (
            <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {t('Scheduled')}
            </span>
          )}
        </button>

        {open && pos && createPortal(
          <div
            ref={popoverRef}
            style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
            className="z-[80] overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl backdrop-blur-md"
          >
            {/* Quick Smart Presets */}
            <div className="mb-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Sparkles className="h-3 w-3 text-amber-500" />
                {t('Smart Presets')}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset(0, 18, 0)}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-2 py-1.5 text-left text-[11.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                >
                  ⚡ {t('Today 6:00 PM')}
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(1, 9, 0)}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-2 py-1.5 text-left text-[11.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                >
                  ☀️ {t('Tomorrow 9:00 AM')}
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(1, 17, 30)}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-2 py-1.5 text-left text-[11.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                >
                  🌆 {t('Tomorrow 5:30 PM')}
                </button>
                <button
                  type="button"
                  onClick={getNextMonday}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-2 py-1.5 text-left text-[11.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                >
                  📅 {t('Next Monday')}
                </button>
              </div>
            </div>

            {slotTimes.length > 0 && (
              <div className="mb-3.5" data-qa="slot-presets">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Next free slots')}</p>
                <div className="mt-2 grid grid-cols-1 gap-1.5">
                  {slotTimes.map((d) => (
                    <button
                      key={d.toISOString()}
                      type="button"
                      onClick={() => { onChange(d.toISOString()); setOpen(false) }}
                      className="rounded-lg border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/5 px-2 py-1.5 text-start text-[11.5px] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-primary)]/10 cursor-pointer"
                    >
                      {formatPlannedDate(d.toISOString())}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="h-px bg-[var(--color-border)] mb-3" />

            {/* Custom Date & Time Picker */}
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
              {t('Custom Schedule')}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Input
                label={t('Date')}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="[color-scheme:dark] text-xs h-9"
              />
              <Input
                label={t('Time')}
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="[color-scheme:dark] text-xs h-9"
              />
            </div>

            <div className="mt-4 flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 flex-1 text-xs"
                onClick={() => setOpen(false)}
              >
                {t('Cancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="h-8 flex-1 text-xs"
                onClick={apply}
              >
                <Check className="h-3.5 w-3.5" />
                {t('Confirm')}
              </Button>
            </div>
          </div>,
          document.body,
        )}
      </div>
    </div>
  )
}
