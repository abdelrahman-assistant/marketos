'use client'

import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import type { StatItem, ExperienceItem } from '@/lib/portfolio'

function getInitials(name?: string | null, username?: string): string {
  const text = (name || username || 'U').trim()
  const parts = text.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}.${parts[1].charAt(0)}`
  }
  return text.charAt(0).toUpperCase()
}

export function ProfilePreview({ state }: { state: ProfileFormState }) {
  const accentColor = state.appearance.accent || '#38bdf8'
  const displayName = state.displayName || state.username || 'اسم المستخدم'
  const initials = getInitials(state.displayName, state.username)

  const stats: StatItem[] = state.appearance?.stats && state.appearance.stats.length > 0
    ? state.appearance.stats
    : [
        { number: '5+', label: 'Years Experience' },
        { number: '10+', label: 'Clients Managed' },
        { number: '5+', label: 'Markets Covered' },
        { number: '100+', label: 'Campaigns Launched' },
      ]

  const experiences: ExperienceItem[] = state.appearance?.experiences && state.appearance.experiences.length > 0
    ? state.appearance.experiences
    : [
        {
          title: 'Content Creator & Media Buyer',
          company: 'Elite Marketing Agency',
          period: 'Mar 2025 – Present | Remote',
          description: 'Creating engaging content and managing media buying campaigns.',
        },
      ]

  return (
    <div dir="rtl" className="h-full overflow-y-auto bg-[#111827] text-[#e5e7eb] font-sans text-xs">
      {/* Header / Hero */}
      <div
        className="relative px-4 pt-8 pb-8 text-center text-white"
        style={{
          background: `linear-gradient(135deg, ${accentColor}, #60a5fa)`,
          clipPath: 'polygon(0 0, 100% 0, 100% 88%, 0 100%)',
        }}
      >
        {/* Avatar */}
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow-md">
          {state.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={state.avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-lg font-bold text-white" style={{ backgroundColor: accentColor }}>
              {initials}
            </div>
          )}
        </div>

        <h2 className="mb-1 text-base font-bold drop-shadow">{displayName}</h2>
        {state.bio && <p className="text-[11px] text-white/90 line-clamp-2">{state.bio}</p>}

        <div className="mt-3 flex justify-center gap-2">
          <span className="rounded-full px-3 py-1 text-[10px] font-semibold text-gray-900 shadow" style={{ backgroundColor: accentColor }}>
            شوف أعمالي
          </span>
          <span className="rounded-full border border-white px-3 py-1 text-[10px] font-semibold text-white">
            تواصل معي
          </span>
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* About Me & Stats Section (Matches Screenshots 2 & 3) */}
        <div>
          <h3 className="mb-2 text-center text-xs font-bold text-gray-200 uppercase tracking-wider">About Me / الإنجازات</h3>
          <div className="grid grid-cols-2 gap-2">
            {stats.map((st, idx) => (
              <div key={idx} className="rounded-xl border border-[#374151] bg-[#1f2937] p-2.5 text-center shadow">
                <p className="text-base font-extrabold" style={{ color: accentColor }}>{st.number}</p>
                <p className="text-[9px] text-gray-300 font-medium leading-tight">{st.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Skills Section */}
        {state.skills.length > 0 && (
          <div className="rounded-xl border border-[#374151] bg-[#1f2937] p-3 shadow">
            <h3 className="mb-2 text-[11px] font-bold" style={{ color: accentColor }}>
              ★ المهارات
            </h3>
            <div className="space-y-2">
              {state.skills.map((skill) => (
                <div key={skill} className="space-y-1">
                  <div className="flex justify-between text-[10px] text-gray-200">
                    <span>{skill}</span>
                    <span>—</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#374151]">
                    <div className="h-full rounded-full" style={{ width: '100%', background: `linear-gradient(90deg, ${accentColor}, #60a5fa)` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Professional Experience Section (Matches Screenshot 5) */}
        {experiences.length > 0 && (
          <div>
            <h3 className="mb-2 text-center text-xs font-bold text-gray-200">الخبرة المهنية</h3>
            <div className="space-y-2">
              {experiences.map((exp, i) => (
                <div key={i} className="rounded-xl border border-[#374151] bg-[#1f2937] p-3 shadow">
                  <h4 className="text-[11px] font-bold text-white">{exp.title}</h4>
                  <p className="text-[10px] font-semibold" style={{ color: accentColor }}>{exp.company}</p>
                  <p className="text-[9px] text-gray-400 mb-1">{exp.period}</p>
                  {exp.description && <p className="text-[9.5px] text-gray-300 leading-snug">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Testimonials */}
        {state.testimonials.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-center font-bold text-gray-300 text-xs">التوصيات</h3>
            {state.testimonials.map((t, i) => (
              <div key={i} className="rounded-xl border border-[#374151] bg-[#1f2937] p-2.5 shadow">
                <p className="text-[10px] italic text-gray-200">"{t.body}"</p>
                <p className="mt-1 text-[9px] font-bold text-gray-400">— {t.author} {t.role ? `(${t.role})` : ''}</p>
              </div>
            ))}
          </div>
        )}

        {/* Services */}
        {state.services.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-center font-bold text-gray-300 text-xs">الخدمات</h3>
            {state.services.map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-[#374151] bg-[#1f2937] p-2.5 shadow">
                <span className="font-semibold text-gray-100">{s.title}</span>
                {s.price && (
                  <span className="rounded-full px-2 py-0.5 text-[9px] font-bold text-gray-900" style={{ backgroundColor: accentColor }}>
                    {s.price}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 text-center text-[10px] text-gray-400 border-t border-gray-800">
          © {new Date().getFullYear()} {displayName}
        </div>
      </div>
    </div>
  )
}
