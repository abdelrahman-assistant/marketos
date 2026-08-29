'use client'

import { useEffect, useState } from 'react'
import type { ProfileFormState } from '@/components/profile/ProfileEditor'

const THEME_BG: Record<string, string> = {
  minimal: '#ffffff',
  dark: '#0b0b0f',
  warm: '#fbf3ec',
  bold: '#1a1030',
  soft: '#f4f6fb',
  glass: '#0f172a',
}

export function ProfilePreview({ state }: { state: ProfileFormState }) {
  const accent = state.appearance.accent || '#6d5efc'
  const theme = state.appearance.theme || 'minimal'
  const bg = THEME_BG[theme] || '#ffffff'
  const isDark = theme === 'dark' || theme === 'bold' || theme === 'glass'
  const textColor = isDark ? '#f5f5f7' : '#1a1a1f'
  const muted = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)'

  const selected = state.portfolioItemIds

  return (
    <div dir="rtl" className="h-full overflow-y-auto p-4" style={{ background: bg, color: textColor }}>
      <div className="flex items-center gap-3 border-b pb-3" style={{ borderColor: muted }}>
        {state.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={state.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full text-white" style={{ background: accent }}>
            {(state.displayName || state.username).charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h3 className="text-sm font-bold">{state.displayName || state.username}</h3>
          <p className="text-xs" style={{ color: muted }}>@{state.username}</p>
        </div>
      </div>

      {state.bio && <p className="mt-3 text-xs leading-relaxed">{state.bio}</p>}

      {state.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {state.skills.map((s) => (
            <span key={s} className="rounded-full px-2 py-0.5 text-[10px]" style={{ background: `${accent}22`, color: accent }}>{s}</span>
          ))}
        </div>
      )}

      {selected.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {selected.slice(0, 4).map((id) => (
            <div key={id} className="h-16 rounded bg-black/5" style={{ border: `1px solid ${muted}` }} />
          ))}
        </div>
      )}

      {state.testimonials.length > 0 && (
        <div className="mt-4 space-y-1">
          {state.testimonials.slice(0, 2).map((t, i) => (
            <p key={i} className="text-[10px] italic" style={{ color: muted }}>"{t.body.slice(0, 40)}"</p>
          ))}
        </div>
      )}

      {state.services.length > 0 && (
        <div className="mt-3 space-y-1">
          {state.services.slice(0, 2).map((s, i) => (
            <div key={i} className="flex justify-between text-[10px]">
              <span>{s.title}</span>
              <span style={{ color: accent }}>{s.price}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
