'use client'

import { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { CalendarEvent } from '@/lib/calendar/types'
import { fmtDate } from '@/lib/format-localized'
import { useI18n } from '@/components/I18nProvider'

interface MiniMonthNavigatorProps {
  currentDate: Date
  onSelectDate: (date: Date) => void
  events?: CalendarEvent[]
}

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function MiniMonthNavigator({
  currentDate,
  onSelectDate,
  events = [],
}: MiniMonthNavigatorProps) {
  const { t, lang } = useI18n()
  const [navDate, setNavDate] = useState<Date>(() => new Date(currentDate.getFullYear(), currentDate.getMonth(), 1))

  // Sync internal display month when center date changes to a different month
   
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth()
  useEffect(() => {
    // Sync nav month when the center date prop changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNavDate(new Date(currentYear, currentMonth, 1))
  }, [currentYear, currentMonth])

  const eventDateSet = useMemo(() => {
    const set = new Set<string>()
    for (const e of events) {
      if (!e.startDate) continue
      const d = new Date(e.startDate)
      if (!Number.isNaN(d.getTime())) {
        set.add(toDateKey(d))
      }
    }
    return set
  }, [events])

  const prevMonth = () => {
    setNavDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setNavDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
  }

  const today = useMemo(() => new Date(), [])

  // Build 42-day calendar matrix (6 weeks)
  const days = useMemo(() => {
    const year = navDate.getFullYear()
    const month = navDate.getMonth()

    const firstDayIndex = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const daysInPrevMonth = new Date(year, month, 0).getDate()

    const result: Array<{ date: Date; isCurrentMonth: boolean }> = []

    // Previous month days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      result.push({
        date: new Date(year, month - 1, daysInPrevMonth - i),
        isCurrentMonth: false,
      })
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      result.push({
        date: new Date(year, month, i),
        isCurrentMonth: true,
      })
    }

    // Next month days to fill 35 or 42 cells
    const remaining = result.length <= 35 ? 35 - result.length : 42 - result.length
    for (let i = 1; i <= remaining; i++) {
      result.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
      })
    }

    return result
  }, [navDate])

  const monthTitle = fmtDate(navDate, { month: 'long', year: 'numeric' })

  const weekdays = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en', { weekday: lang === 'ar' ? 'short' : 'narrow' }).format(new Date(2023, 0, 1 + i)).replace(/^ال/, '').slice(0, lang === 'ar' ? 2 : 2))

  return (
    <div className="w-full select-none">
      {/* Header with Month/Year and navigation */}
      <div className="flex items-center justify-between px-1 mb-2">
        <span className="text-xs font-semibold text-[var(--color-text-primary)]">
          {monthTitle}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={prevMonth}
            aria-label={t('Previous month')}
            className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            aria-label={t('Next month')}
            className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Weekday column labels */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {weekdays.map((w, idx) => (
          <span
            key={idx}
            className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider"
          >
            {w}
          </span>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map(({ date, isCurrentMonth }, i) => {
          const isSelected = isSameDay(date, currentDate)
          const isTodayDate = isSameDay(date, today)
          const hasEvent = eventDateSet.has(toDateKey(date))

          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelectDate(date)}
              className={`relative flex h-7 w-7 mx-auto items-center justify-center rounded-full text-xs transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[var(--color-primary)] text-white font-bold shadow-sm'
                  : isTodayDate
                  ? 'border border-[var(--color-primary)] text-[var(--color-primary)] font-semibold hover:bg-[var(--color-primary)]/10'
                  : isCurrentMonth
                  ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] font-medium'
                  : 'text-[var(--color-text-muted)] opacity-40 hover:opacity-80'
              }`}
            >
              <span>{date.getDate()}</span>
              {hasEvent && !isSelected && (
                <span
                  aria-hidden
                  className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                    isTodayDate ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-primary)]/70'
                  }`}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
