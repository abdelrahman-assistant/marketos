'use client'

import { useId } from 'react'
import { useI18n } from '@/components/I18nProvider'

interface SeriesPoint {
  date: string
  value: number
}

function buildPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')
}

export function LineChart({
  data,
  height = 180,
  stroke = 'var(--color-primary)',
  label = 'Trend chart',
}: {
  data: SeriesPoint[]
  height?: number
  stroke?: string
  label?: string
}) {
  const { t } = useI18n()
  const gradientId = useId()
  const titleId = useId()
  const width = 600
  const pad = 8
  const max = Math.max(1, ...data.map((d) => d.value))
  const innerW = width - pad * 2
  const innerH = height - pad * 2

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[180px] w-full items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-4 text-xs text-[var(--color-text-muted)]">
        {t('No data available')}
      </div>
    )
  }

  const points = data.map((d, i) => ({
    x: pad + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
    y: pad + innerH - (d.value / max) * innerH,
  }))

  const line = buildPath(points)
  const area = points.length
    ? `${line} L ${points[points.length - 1].x.toFixed(1)} ${(height - pad).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - pad).toFixed(1)} Z`
    : ''

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full overflow-visible"
      preserveAspectRatio="none"
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{label}</title>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area && <path d={area} fill={`url(#${gradientId})`} />}
      {line && (
        <path
          d={line}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export function BarChart({
  data,
  height = 180,
  color = 'var(--color-primary)',
  label = 'Bar chart',
}: {
  data: SeriesPoint[]
  height?: number
  color?: string
  label?: string
}) {
  const { t } = useI18n()
  const titleId = useId()
  const width = 600
  const pad = 8
  const max = Math.max(1, ...data.map((d) => d.value))
  const innerH = height - pad * 2
  const slot = data.length > 0 ? (width - pad * 2) / data.length : width
  const barW = Math.max(1, slot * 0.7)

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[180px] w-full items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-4 text-xs text-[var(--color-text-muted)]">
        {t('No data available')}
      </div>
    )
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full overflow-visible"
      preserveAspectRatio="none"
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{label}</title>
      {data.map((d, i) => {
        const h = (d.value / max) * innerH
        const x = pad + i * slot + (slot - barW) / 2
        const y = pad + innerH - h
        return (
          <rect
            key={d.date}
            x={x}
            y={y}
            width={barW}
            height={Math.max(0, h)}
            rx={2}
            fill={color}
            opacity={0.85}
          >
            <title>{`${d.date}: ${d.value}`}</title>
          </rect>
        )
      })}
    </svg>
  )
}
