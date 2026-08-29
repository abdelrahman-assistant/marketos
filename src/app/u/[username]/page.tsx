import { notFound } from 'next/navigation'
import { getProfileByUsername } from '@/lib/portfolio'
import { getSiteUrl } from '@/lib/urls'

export const dynamic = 'force-dynamic'

const THEME_BG: Record<string, string> = {
  minimal: '#ffffff',
  dark: '#0b0b0f',
  warm: '#fbf3ec',
  bold: '#1a1030',
  soft: '#f4f6fb',
  glass: '#0f172a',
}

export default async function PublicProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params
  const profile = await getProfileByUsername(username)
  if (!profile) notFound()

  const accent = profile.appearance?.accent || '#6d5efc'
  const theme = profile.appearance?.theme || 'minimal'
  const bg = THEME_BG[theme] || '#ffffff'
  const isDark = theme === 'dark' || theme === 'bold' || theme === 'glass'
  const textColor = isDark ? '#f5f5f7' : '#1a1a1f'
  const mutedColor = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.55)'

  return (
    <main
      dir="rtl"
      style={{ background: bg, color: textColor, minHeight: '100vh' }}
      className="font-sans"
    >
      <div className="mx-auto max-w-3xl px-6 py-12">
        <header className="flex items-center gap-4 border-b pb-6" style={{ borderColor: mutedColor }}>
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatarUrl} alt={profile.displayName || profile.username} className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold text-white" style={{ background: accent }}>
              {(profile.displayName || profile.username).charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{profile.displayName || profile.username}</h1>
            <p className="text-sm" style={{ color: mutedColor }}>@{profile.username}</p>
          </div>
        </header>

        {profile.bio && <p className="mt-6 leading-relaxed">{profile.bio}</p>}

        {profile.skills.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {profile.skills.map((s) => (
              <span key={s} className="rounded-full px-3 py-1 text-xs" style={{ background: `${accent}22`, color: accent }}>
                {s}
              </span>
            ))}
          </div>
        )}

        {profile.contactLinks.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-3">
            {profile.contactLinks.map((c, i) => (
              <a key={i} href={c.url} target="_blank" rel="noreferrer" className="text-sm underline" style={{ color: accent }}>
                {c.label}
              </a>
            ))}
          </div>
        )}

        {profile.portfolioItems.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">نماذج الأعمال</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {profile.portfolioItems.map((item) => (
                <div key={item.id} className="overflow-hidden rounded-xl border" style={{ borderColor: mutedColor }}>
                  {item.mediaUrls[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.mediaUrls[0]} alt={item.title} className="h-40 w-full object-cover" />
                  ) : null}
                  <div className="p-3">
                    <p className="text-xs" style={{ color: mutedColor }}>{item.platform}</p>
                    <h3 className="font-medium">{item.title}</h3>
                    <p className="mt-1 text-sm" style={{ color: mutedColor }}>{item.caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {profile.testimonials.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">التوصيات</h2>
            <div className="space-y-3">
              {profile.testimonials.map((t) => (
                <div key={t.id} className="rounded-xl border p-4" style={{ borderColor: mutedColor }}>
                  <p className="italic">"{t.body}"</p>
                  <p className="mt-2 text-sm font-medium">{t.author}</p>
                  {t.role && <p className="text-xs" style={{ color: mutedColor }}>{t.role}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {profile.services.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">الخدمات</h2>
            <div className="space-y-3">
              {profile.services.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border p-4" style={{ borderColor: mutedColor }}>
                  <div>
                    <h3 className="font-medium">{s.title}</h3>
                    {s.description && <p className="text-sm" style={{ color: mutedColor }}>{s.description}</p>}
                  </div>
                  {s.price && <span className="font-semibold" style={{ color: accent }}>{s.price}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-12 text-center text-xs" style={{ color: mutedColor }}>
          {profile.appearance?.hideBadge ? null : (
            <a href={getSiteUrl()} className="underline" style={{ color: accent }}>صُنع بـ PortfolioHub</a>
          )}
        </footer>
      </div>
    </main>
  )
}
