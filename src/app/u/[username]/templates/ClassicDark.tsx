'use client'

import { Fragment, useState, type ReactNode, type CSSProperties } from 'react'
import type { TemplateProps } from './types'
import { normalizeContactUrl } from '@/lib/contact'
import { pick, pickArr, type Lang, type Theme, type LStringLike } from './i18n'
import { resolvePalette, paletteCss } from './theme'

function pickLocalArr(lang: Lang, localized: Record<string, LStringLike | string | null | undefined>, key: string, legacy: unknown): string[] {
  const v = localized[key] as { ar?: string[]; en?: string[] } | string[] | undefined
  const arr = pickArr(lang, v)
  if (arr.length) return arr
  if (Array.isArray(legacy)) return legacy.map(String)
  return []
}

function getInitials(name?: string | null, username?: string): string {
  const text = (name || username || 'U').trim()
  const parts = text.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}.${parts[1].charAt(0)}`
  }
  return text.charAt(0).toUpperCase()
}

function getPlatformIconClass(platform?: string): string {
  const p = (platform || '').toLowerCase()
  if (p.includes('youtube')) return 'fab fa-youtube'
  if (p.includes('instagram')) return 'fab fa-instagram'
  if (p.includes('facebook')) return 'fab fa-facebook'
  if (p.includes('twitter') || p.includes('x')) return 'fab fa-x-twitter'
  if (p.includes('linkedin')) return 'fab fa-linkedin'
  if (p.includes('tiktok')) return 'fab fa-tiktok'
  if (p.includes('github')) return 'fab fa-github'
  return 'fas fa-globe'
}

function getContactIconClass(label?: string): string {
  const l = (label || '').toLowerCase()
  if (l.includes('whatsapp') || l.includes('واتساب')) return 'fab fa-whatsapp'
  if (l.includes('email') || l.includes('بريد') || l.includes('gmail')) return 'fas fa-envelope'
  if (l.includes('instagram') || l.includes('انستغرام')) return 'fab fa-instagram'
  if (l.includes('linkedin') || l.includes('لينكد')) return 'fab fa-linkedin'
  if (l.includes('facebook') || l.includes('فيسبوك')) return 'fab fa-facebook'
  if (l.includes('tiktok') || l.includes('تيك')) return 'fab fa-tiktok'
  if (l.includes('twitter') || l.includes('تويتر') || l.includes('x')) return 'fab fa-x-twitter'
  if (l.includes('phone') || l.includes('هاتف') || l.includes('جوال')) return 'fas fa-phone'
  return 'fas fa-link'
}

interface PageSectionData {
  id: string
  sectionType: string
  sectionOrder: number
  content: Record<string, unknown>
  settings: Record<string, unknown> | null
}

interface PageData {
  id: string
  title: string
  slug: string
  pageOrder: number
  isPublished: boolean
  sections: PageSectionData[]
}

interface ClassicDarkExtraProps {
  pages?: PageData[]
  currentPage?: PageData | null
}

export default function ClassicDarkTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
  lang: langProp,
  theme: themeProp,
  pages: pagesProp,
  currentPage: currentPageProp,
}: TemplateProps & ClassicDarkExtraProps) {
  const [lang, setLang] = useState<Lang>(langProp || 'ar')
  const [theme, setTheme] = useState<Theme>(themeProp || 'dark')

  const palette = resolvePalette(appearance, theme)
  const accentFg = palette.primaryForeground
  const dark = theme === 'dark'
  const initials = getInitials(profile.displayName, profile.username)
  const hideBadge = appearance.hideBadge === true && isPro

  const loc = (profile.localized && typeof profile.localized === 'object' ? profile.localized : {}) as Record<string, LStringLike | string | null | undefined>
  const displayName = pick(lang, loc.displayName) || profile.displayName || profile.username
  const professionalTitle = pick(lang, loc.professionalTitle) || profile.professionalTitle || null
  const bio = pick(lang, loc.bio) || profile.bio || null
  const location = pick(lang, loc.location) || profile.location || null
  const skills = pickLocalArr(lang, loc, 'skills', profile.skills)

  const contactLinks = (Array.isArray(profile.contactLinks)
    ? (profile.contactLinks as Array<{ label?: string; url?: string }>)
    : []
  ).filter((c) => c && typeof c === 'object')
  const safeContacts = contactLinks
    .map((c) => ({ label: c.label ?? '', url: normalizeContactUrl(c) }))
    .filter((c) => c.url)
  const hasContact = safeContacts.length > 0
  const contactEmail = (safeContacts.find((c) => (c.label || '').toLowerCase().includes('email'))?.url || '')
    .replace(/^mailto:/i, '')
    .trim()

  const portfolioItems = (Array.isArray(profile.portfolioItems) ? profile.portfolioItems : []) as Array<{ id?: string; content?: { title?: string; caption?: string; mediaUrls?: string[]; platform?: string } }>

  const realProjects = (Array.isArray(profile.projects) ? profile.projects : [])
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
      const raw = p as Record<string, LStringLike | string | null | undefined>
      return {
        id: String(raw.id ?? ''),
        title: pick(lang, raw.title),
        imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
        description: pick(lang, raw.description),
        projectLink: String(raw.projectLink ?? ''),
        tags: Array.isArray(raw.tags) ? (raw.tags as unknown[]).map((t) => String(t)) : [],
      }
    })

  const testimonials = (Array.isArray(profile.testimonials) ? profile.testimonials : []) as Array<{ id?: string; author?: string; role?: string; body?: string }>
  const services = (Array.isArray(profile.services) ? profile.services : []) as Array<{ id?: string; title?: string; description?: string; price?: string }>

  const hasBio = Boolean(bio)
  const hasSkills = skills.some((s) => s.trim())
  const hasProjects = realProjects.length > 0 || portfolioItems.length > 0

  const rawExperience = Array.isArray(profile.experience)
    ? (profile.experience as unknown[]).filter((e) => e && typeof e === 'object') as Record<string, LStringLike | string | null | undefined>[]
    : []
  const rawEducation = Array.isArray(profile.education)
    ? (profile.education as unknown[]).filter((e) => e && typeof e === 'object') as Record<string, LStringLike | string | null | undefined>[]
    : []

  const experiences = rawExperience.map((e) => ({
    title: pick(lang, e.jobTitle) || pick(lang, e.title),
    company: pick(lang, e.company),
    location: pick(lang, e.location),
    period: [e.startDate, e.current ? (lang === 'ar' ? 'حالياً' : 'Present') : e.endDate].filter(Boolean).join(' - '),
    description: pick(lang, e.description),
  }))

  const realEducation = rawEducation.map((e) => ({
    degree: pick(lang, e.degree),
    institution: pick(lang, e.institution),
    fieldOfStudy: pick(lang, e.fieldOfStudy),
    location: pick(lang, e.location),
    startDate: String(e.startDate ?? ''),
    endDate: String(e.endDate ?? ''),
    current: Boolean(e.current ?? false),
    description: pick(lang, e.description),
  }))

  const switcherBg = dark ? 'rgba(18,21,28,0.85)' : 'rgba(255,255,255,0.85)'
  const switcherBorder = dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)'
  const switcherText = dark ? '#d1d5db' : '#374151'

  const sectionLabel = (key: string): string => {
    const labels: Record<string, Record<string, string>> = {
      about: { ar: 'نبذة', en: 'About' },
      skills: { ar: 'المهارات', en: 'Skills' },
      experience: { ar: 'الخبرة', en: 'Experience' },
      education: { ar: 'التعليم', en: 'Education' },
      projects: { ar: 'الأعمال', en: 'Projects' },
      services: { ar: 'الخدمات', en: 'Services' },
      testimonials: { ar: 'التوصيات', en: 'Reviews' },
      contact: { ar: 'التواصل', en: 'Contact' },
    }
    return labels[key]?.[lang] ?? key
  }

  const sectionHeader = (title: string) => (
    <div style={{ textAlign: 'center', marginBottom: '48px' }}>
      <h2 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.3rem)', color: 'var(--portfolio-text)', marginBottom: '14px', fontWeight: 700, letterSpacing: '-0.02em' }}>
        {title}
      </h2>
      <div style={{ width: '54px', height: '4px', background: 'var(--portfolio-primary)', margin: '0 auto', borderRadius: '999px' }} />
    </div>
  )

  const cardStyle = {
    background: 'var(--portfolio-card)',
    border: `1px solid var(--portfolio-border)`,
    borderRadius: '20px',
    boxShadow: dark ? '0 1px 0 rgba(255,255,255,0.03), 0 18px 44px rgba(0,0,0,0.35)' : '0 1px 2px rgba(15,23,42,0.04), 0 16px 40px rgba(15,23,42,0.06)',
  } as const

  const renderSection = (key: string): ReactNode => {
    switch (key) {
      case 'hero':
        return (
          <header id="about" style={{ position: 'relative', overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: dark
                  ? `radial-gradient(900px 480px at 50% -12%, var(--portfolio-primary-glow), transparent 65%), linear-gradient(180deg, var(--portfolio-surface), var(--portfolio-background))`
                  : `radial-gradient(900px 480px at 50% -12%, var(--portfolio-primary-glow), transparent 65%), linear-gradient(180deg, var(--portfolio-surface), var(--portfolio-background))`,
              }}
            />
            <div className="container" style={{ position: 'relative', padding: '150px 20px 96px', textAlign: 'center' }}>
              <div
                style={{
                  width: 150,
                  height: 150,
                  borderRadius: '50%',
                  margin: '0 auto 30px',
                  padding: '5px',
                  display: 'inline-block',
                  background: `conic-gradient(from 180deg, var(--portfolio-primary), transparent 45%, var(--portfolio-primary))`,
                  boxShadow: `0 0 0 1px var(--portfolio-border), 0 24px 60px -14px var(--portfolio-primary-glow)`,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: `4px solid var(--portfolio-background)`,
                    background: 'var(--portfolio-primary)',
                    color: accentFg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3rem',
                    fontWeight: 700,
                  }}
                >
                  {profile.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profile.avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    initials
                  )}
                </div>
              </div>
              <h1 style={{ fontSize: 'clamp(2.2rem, 5.5vw, 3.4rem)', fontWeight: 800, color: 'var(--portfolio-text)', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '14px' }}>
                {displayName}
              </h1>
              {professionalTitle && (
                <p style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--portfolio-primary)', marginBottom: '16px' }}>
                  {professionalTitle}
                </p>
              )}
              {location && (
                <p style={{ margin: '0 0 16px', color: 'var(--portfolio-muted)' }}>
                  <i className="fas fa-map-marker-alt" style={{ marginInlineEnd: '6px', color: 'var(--portfolio-primary)' }} />
                  {location}
                </p>
              )}
              {bio && (
                <p style={{ color: 'var(--portfolio-muted)', maxWidth: 680, margin: '0 auto 34px', lineHeight: 1.9, fontSize: '1.05rem' }}>{bio}</p>
              )}
              <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {hasProjects && (
                  <a
                    href="#projects"
                    style={{
                      background: 'var(--portfolio-primary)',
                      color: accentFg,
                      padding: '13px 30px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      boxShadow: `0 12px 28px -10px var(--portfolio-primary-glow)`,
                      transition: 'transform 0.18s, box-shadow 0.18s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                    onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                  >
                    {lang === 'ar' ? 'شوف أعمالي' : 'View My Work'}
                  </a>
                )}
                {contactEmail && (
                  <a
                    href={`mailto:${contactEmail}`}
                    style={{
                      background: 'var(--portfolio-card)',
                      border: `1.5px solid var(--portfolio-border)`,
                      color: 'var(--portfolio-text)',
                      padding: '13px 30px',
                      borderRadius: '12px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      transition: 'border-color 0.18s, color 0.18s',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--portfolio-primary)'; e.currentTarget.style.color = 'var(--portfolio-primary)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--portfolio-border)'; e.currentTarget.style.color = 'var(--portfolio-text)' }}
                  >
                    {lang === 'ar' ? 'تواصل معي' : 'Contact Me'}
                  </a>
                )}
              </div>
            </div>
          </header>
        )

      case 'about':
        return hasBio && (
          <section className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'نبذة عني' : 'About Me')}
              <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.9, fontSize: '1.06rem', maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
                {bio}
              </p>
            </div>
          </section>
        )

      case 'experience':
        return experiences.length > 0 && (
          <section id="experience" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'الخبرة المهنية' : 'Professional Experience')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {experiences.map((exp, idx) => (
                  <div key={idx} style={cardStyle as CSSProperties}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: 'var(--portfolio-primary)',
                          color: accentFg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fas fa-briefcase" style={{ fontSize: '0.9rem' }}></i>
                      </span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{exp.title}</h3>
                    </div>
                    <p style={{ color: 'var(--portfolio-primary)', fontWeight: 700, marginBottom: '4px' }}>{exp.company}</p>
                    {(exp.location || exp.period) && (
                      <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem', marginBottom: '12px' }}>
                        {[exp.location, exp.period].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {exp.description && (
                      <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>{exp.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'education':
        return realEducation.length > 0 && (
          <section id="education" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'التعليم' : 'Education')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {realEducation.map((edu, idx) => (
                  <div key={idx} style={cardStyle as CSSProperties}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <span
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: 'var(--portfolio-primary)',
                          color: accentFg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <i className="fas fa-graduation-cap" style={{ fontSize: '0.9rem' }}></i>
                      </span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{edu.degree}</h3>
                    </div>
                    <p style={{ color: 'var(--portfolio-primary)', fontWeight: 700, marginBottom: '4px' }}>
                      {edu.institution}
                      {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                    </p>
                    {edu.location && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem', marginBottom: '4px' }}>{edu.location}</p>}
                    {(edu.startDate || edu.endDate || edu.current) && (
                      <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem', marginBottom: '12px' }}>
                        {[edu.startDate, edu.current ? (lang === 'ar' ? 'حالياً' : 'Present') : edu.endDate].filter(Boolean).join(' - ')}
                      </p>
                    )}
                    {edu.description && (
                      <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>{edu.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'skills':
        return hasSkills && (
          <section id="skills" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'المهارات والتخصصات' : 'Skills & Expertise')}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', maxWidth: 900, margin: '0 auto' }}>
                {skills
                  .filter((skill) => skill.trim())
                  .map((skill, index) => (
                    <span
                      key={index}
                      style={{
                        background: 'var(--portfolio-card)',
                        border: `1px solid var(--portfolio-border)`,
                        padding: '10px 20px',
                        borderRadius: '999px',
                        color: 'var(--portfolio-text)',
                        fontWeight: 600,
                        fontSize: '0.92rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'border-color 0.18s, color 0.18s, transform 0.18s',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--portfolio-primary)'; e.currentTarget.style.color = 'var(--portfolio-primary)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--portfolio-border)'; e.currentTarget.style.color = 'var(--portfolio-text)' }}
                    >
                      <i className="fas fa-circle" style={{ fontSize: '0.4rem', color: 'var(--portfolio-primary)' }} />
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          </section>
        )

      case 'projects':
        return hasProjects && (
          <section id="projects" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'معرض الأعمال' : 'Portfolio')}

              {realProjects.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '28px' }}>
                  {realProjects.map((p) => (
                    <a
                      key={p.id}
                      href={p.projectLink || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        ...cardStyle,
                        overflow: 'hidden',
                        textDecoration: 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                    >
                      <div style={{ height: '200px', overflow: 'hidden', background: 'var(--portfolio-surface)' }}>
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              background: 'var(--portfolio-primary)',
                              color: accentFg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '2rem',
                            }}
                          >
                            <i className="fas fa-folder-open"></i>
                          </div>
                        )}
                      </div>
                      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{p.title}</h3>
                        {p.description && (
                          <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.92rem', lineHeight: 1.7 }}>{p.description}</p>
                        )}
                        {p.tags.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                            {p.tags.map((tag) => (
                              <span
                                key={tag}
                                style={{
                                  padding: '5px 13px',
                                  borderRadius: '999px',
                                  background: 'var(--portfolio-surface)',
                                  border: `1px solid var(--portfolio-border)`,
                                  color: 'var(--portfolio-muted)',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <span style={{ color: 'var(--portfolio-primary)', fontWeight: 700, fontSize: '0.88rem', marginTop: 'auto', paddingTop: '10px' }}>
                          {lang === 'ar' ? 'عرض المشروع ←' : 'View project →'}
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '28px' }}>
                  {portfolioItems.map((item, idx: number) => {
                    const content = item?.content
                    const mediaUrl = content?.mediaUrls?.[0]
                    const platformIcon = getPlatformIconClass(content?.platform)

                    return (
                      <div key={item?.id ?? idx} style={{ ...cardStyle, overflow: 'hidden' }}>
                        <div style={{ height: '200px', overflow: 'hidden', background: 'var(--portfolio-surface)' }}>
                          {mediaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={mediaUrl} alt={content?.title || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', background: 'var(--portfolio-primary)', color: accentFg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                              <i className={platformIcon}></i>
                            </div>
                          )}
                        </div>
                        <div style={{ padding: '24px' }}>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)', marginBottom: '8px' }}>
                            <i className={platformIcon} style={{ color: 'var(--portfolio-primary)', marginInlineEnd: '8px' }}></i>
                            {content?.title}
                          </h3>
                          {content?.caption && (
                            <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.92rem', lineHeight: 1.7 }}>{content.caption}</p>
                          )}
                          {content?.platform && (
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: '12px',
                                padding: '5px 13px',
                                borderRadius: '999px',
                                background: 'var(--portfolio-surface)',
                                border: `1px solid var(--portfolio-border)`,
                                color: 'var(--portfolio-muted)',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                              }}
                            >
                              {content.platform}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        )

      case 'testimonials':
        return testimonials.length > 0 && (
          <section id="testimonials" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'آراء العملاء والتوصيات' : 'Testimonials')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {testimonials.map((t, idx: number) => (
                  <div key={t?.id ?? idx} style={{ ...cardStyle, padding: '30px' }}>
                    <i className="fas fa-quote-left" style={{ color: 'var(--portfolio-primary)', fontSize: '1.4rem', marginBottom: '14px' }}></i>
                    <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontStyle: 'italic', marginBottom: '18px' }}>
                      {'"' + (t?.body ?? '') + '"'}
                    </p>
                    <div>
                      <h4 style={{ fontWeight: 700, color: 'var(--portfolio-text)' }}>{t?.author}</h4>
                      {t?.role && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem' }}>{t.role}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'services':
        return services.length > 0 && (
          <section id="services" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'الخدمات المُقدمة' : 'Services')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {services.map((s, idx: number) => (
                  <div key={s?.id ?? idx} style={{ ...cardStyle, padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--portfolio-text)', marginBottom: '12px' }}>
                        {s?.title}
                      </h3>
                      {s?.description && (
                        <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>
                          {s.description}
                        </p>
                      )}
                    </div>
                    {s?.price && (
                      <span
                        style={{
                          display: 'inline-block',
                          background: 'var(--portfolio-primary)',
                          color: accentFg,
                          padding: '8px 18px',
                          borderRadius: '999px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          alignSelf: 'flex-start',
                        }}
                      >
                        {s.price}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'contact':
        return (
          <footer id="footer" style={{ borderTop: `1px solid var(--portfolio-border)`, background: 'var(--portfolio-surface)', padding: '80px 0 36px' }}>
            <div className="container">
              <div style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: 'var(--portfolio-primary)',
                    marginBottom: '12px',
                  }}
                >
                  {lang === 'ar' ? 'تواصل' : 'Contact'}
                </span>
                <h2 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', color: 'var(--portfolio-text)', marginBottom: '12px', fontWeight: 800 }}>
                  {lang === 'ar' ? 'هل لديك مشروع؟' : 'Have a project?'}
                </h2>
                <p style={{ color: 'var(--portfolio-muted)', marginBottom: '34px', lineHeight: 1.8 }}>
                  {lang === 'ar' ? 'دعنا نعمل معاً على فكرتك القادمة.' : "Let's work together on your next idea."}
                </p>

                {hasContact && (
                  <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    {safeContacts.map((link: { label: string; url: string }, idx: number) => {
                      const iconClass = getContactIconClass(link.label)
                      const isMailto = link.url.startsWith('mailto:')
                      return (
                        <a
                          key={idx}
                          href={link.url}
                          title={link.label}
                          {...(isMailto ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                          style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '50%',
                            border: `1px solid var(--portfolio-border)`,
                            background: 'var(--portfolio-card)',
                            color: 'var(--portfolio-text)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textDecoration: 'none',
                            fontSize: '1.1rem',
                            transition: 'all 0.2s',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--portfolio-primary)'; e.currentTarget.style.color = accentFg; e.currentTarget.style.borderColor = 'var(--portfolio-primary)' }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--portfolio-card)'; e.currentTarget.style.color = 'var(--portfolio-text)'; e.currentTarget.style.borderColor = 'var(--portfolio-border)' }}
                        >
                          <i className={iconClass}></i>
                        </a>
                      )
                    })}
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'center', borderTop: `1px solid var(--portfolio-border)`, paddingTop: '26px', marginTop: '48px' }}>
                <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem', marginBottom: '6px' }}>
                  © {new Date().getFullYear()} {displayName}. {lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'All Rights Reserved.'}
                </p>
                {!hideBadge && (
                  <a
                    href="https://portholiohub.pages.dev/"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--portfolio-muted)', fontSize: '0.8rem', textDecoration: 'none', opacity: 0.8 }}
                  >
                    Made with PortfolioHub
                  </a>
                )}
              </div>
            </div>
          </footer>
        )

      default:
        return null
    }
  }

  const navKeys = visibleSections.filter((k) => k !== 'hero' && k !== 'contact')

  // Multi-page support: if pages are provided, render page sections
  const pages = pagesProp ?? []
  const currentPage = currentPageProp ?? null
  const hasNewPages = pages.length > 0 && currentPage && currentPage.sections.length > 0

  const renderPageSection = (section: PageSectionData): ReactNode => {
    const c = (section.content ?? {}) as Record<string, unknown>
    switch (section.sectionType) {
      case 'hero':
        return (
          <header id="about" style={{ position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: dark ? `radial-gradient(900px 480px at 50% -12%, var(--portfolio-primary-glow), transparent 65%), linear-gradient(180deg, var(--portfolio-surface), var(--portfolio-background))` : `radial-gradient(900px 480px at 50% -12%, var(--portfolio-primary-glow), transparent 65%), linear-gradient(180deg, var(--portfolio-surface), var(--portfolio-background))` }} />
            <div className="container" style={{ position: 'relative', padding: '150px 20px 96px', textAlign: 'center' }}>
              <div style={{ width: 150, height: 150, borderRadius: '50%', margin: '0 auto 30px', padding: '5px', display: 'inline-block', background: `conic-gradient(from 180deg, var(--portfolio-primary), transparent 45%, var(--portfolio-primary))`, boxShadow: `0 0 0 1px var(--portfolio-border), 0 24px 60px -14px var(--portfolio-primary-glow)` }}>
                <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', border: `4px solid var(--portfolio-background)`, background: 'var(--portfolio-primary)', color: accentFg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', fontWeight: 700 }}>
                  {profile.avatarUrl ? <img src={profile.avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials}
                </div>
              </div>
              <h1 style={{ fontSize: 'clamp(2.2rem, 5.5vw, 3.4rem)', fontWeight: 800, color: 'var(--portfolio-text)', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '14px' }}>
                {String(c.displayName) || displayName}
              </h1>
              {String(c.professionalTitle || professionalTitle || '') && (
                <p style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--portfolio-primary)', marginBottom: '16px' }}>
                  {String(c.professionalTitle || professionalTitle)}
                </p>
              )}
              {location && (
                <p style={{ margin: '0 0 16px', color: 'var(--portfolio-muted)' }}>
                  <i className="fas fa-map-marker-alt" style={{ marginInlineEnd: '6px', color: 'var(--portfolio-primary)' }} />
                  {location}
                </p>
              )}
              {String(c.bio || bio || '') && (
                <p style={{ color: 'var(--portfolio-muted)', maxWidth: 680, margin: '0 auto 34px', lineHeight: 1.9, fontSize: '1.05rem' }}>{String(c.bio || bio)}</p>
              )}
            </div>
          </header>
        )
      case 'about':
        return (
          <section className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'نبذة عني' : 'About Me')}
              <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.9, fontSize: '1.06rem', maxWidth: 760, margin: '0 auto', textAlign: 'center' }}>
                {String(c.content || bio || '')}
              </p>
            </div>
          </section>
        )
      case 'skills': {
        const displaySkills = (Array.isArray(c.skills) && c.skills.length > 0 ? (c.skills as string[]) : skills).filter(Boolean)
        return (
          <section id="skills" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(String(c.title || (lang === 'ar' ? 'المهارات والتخصصات' : 'Skills & Expertise')))}
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', maxWidth: 900, margin: '0 auto' }}>
                {displaySkills.map((skill, index) => (
                  <span key={index} style={{ background: 'var(--portfolio-card)', border: `1px solid var(--portfolio-border)`, padding: '10px 20px', borderRadius: '999px', color: 'var(--portfolio-text)', fontWeight: 600, fontSize: '0.92rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-circle" style={{ fontSize: '0.4rem', color: 'var(--portfolio-primary)' }} />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )
      }
      case 'experience': {
        const displayExp: Array<any> = Array.isArray(c.items) && c.items.length > 0
          ? (c.items as any[])
          : Array.isArray(c.experiences) && c.experiences.length > 0
          ? (c.experiences as any[])
          : experiences
        return displayExp.length > 0 ? (
          <section id="experience" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(String(c.title || (lang === 'ar' ? 'الخبرة المهنية' : 'Professional Experience')))}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {displayExp.map((exp, idx) => (
                  <div key={idx} style={cardStyle as CSSProperties}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <span style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--portfolio-primary)', color: accentFg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <i className="fas fa-briefcase" style={{ fontSize: '0.9rem' }}></i>
                      </span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{exp.title}</h3>
                    </div>
                    <p style={{ color: 'var(--portfolio-primary)', fontWeight: 700, marginBottom: '4px' }}>{exp.company}</p>
                    {(exp.location || exp.period) && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem', marginBottom: '12px' }}>{[exp.location, exp.period].filter(Boolean).join(' · ')}</p>}
                    {exp.description && <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null
      }
      case 'education': {
        const displayEdu: Array<any> = Array.isArray(c.items) && c.items.length > 0
          ? (c.items as any[])
          : Array.isArray(c.education) && c.education.length > 0
          ? (c.education as any[])
          : realEducation
        return displayEdu.length > 0 ? (
          <section id="education" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(String(c.title || (lang === 'ar' ? 'التعليم' : 'Education')))}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {displayEdu.map((edu, idx) => (
                  <div key={idx} style={cardStyle as CSSProperties}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <span style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--portfolio-primary)', color: accentFg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <i className="fas fa-graduation-cap" style={{ fontSize: '0.9rem' }}></i>
                      </span>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{edu.degree}</h3>
                    </div>
                    <p style={{ color: 'var(--portfolio-primary)', fontWeight: 700, marginBottom: '4px' }}>{edu.institution}{edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}</p>
                    {edu.description && <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>{edu.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null
      }
      case 'projects_grid':
        return (
          <section id="projects" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(String(c.title) || (lang === 'ar' ? 'معرض الأعمال' : 'Portfolio'))}
              {realProjects.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '28px' }}>
                  {realProjects.map((p) => (
                    <a key={p.id} href={p.projectLink || '#'} target="_blank" rel="noopener noreferrer" style={{ ...cardStyle, overflow: 'hidden', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
                      <div style={{ height: '200px', overflow: 'hidden', background: 'var(--portfolio-surface)' }}>
                        {p.imageUrl ? <img src={p.imageUrl} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', background: 'var(--portfolio-primary)', color: accentFg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}><i className="fas fa-folder-open"></i></div>}
                      </div>
                      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--portfolio-text)' }}>{p.title}</h3>
                        {p.description && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.92rem', lineHeight: 1.7 }}>{p.description}</p>}
                      </div>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        )
      case 'contact': {
        const displayContacts: Array<{ label?: string; url?: string }> = Array.isArray(c.contactLinks) && c.contactLinks.length > 0
          ? (c.contactLinks as any[])
          : safeContacts
        return (
          <footer id="footer" style={{ borderTop: `1px solid var(--portfolio-border)`, background: 'var(--portfolio-surface)', padding: '80px 0 36px' }}>
            <div className="container">
              <div style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
                <span style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--portfolio-primary)', marginBottom: '12px' }}>
                  {lang === 'ar' ? 'تواصل' : 'Contact'}
                </span>
                <h2 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', color: 'var(--portfolio-text)', marginBottom: '12px', fontWeight: 800 }}>
                  {String(c.headline || (lang === 'ar' ? 'هل لديك مشروع؟' : 'Have a project?'))}
                </h2>
                {displayContacts.length > 0 && (
                  <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '34px' }}>
                    {displayContacts.map((link: any, idx: number) => {
                      const iconClass = getContactIconClass(link.label)
                      return (
                        <a key={idx} href={link.url} title={link.label} {...(link.url?.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })} style={{ width: '52px', height: '52px', borderRadius: '50%', border: `1px solid var(--portfolio-border)`, background: 'var(--portfolio-card)', color: 'var(--portfolio-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: '1.1rem' }}>
                          <i className={iconClass}></i>
                        </a>
                      )
                    })}
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'center', borderTop: `1px solid var(--portfolio-border)`, paddingTop: '26px', marginTop: '48px' }}>
                <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem' }}>© {new Date().getFullYear()} {displayName}. {lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'All Rights Reserved.'}</p>
                {!hideBadge && <a href="https://portholiohub.pages.dev/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--portfolio-muted)', fontSize: '0.8rem', textDecoration: 'none', opacity: 0.8 }}>Made with PortfolioHub</a>}
              </div>
            </div>
          </footer>
        )
      }
      case 'services':
        return (Array.isArray(c.services) ? c.services : services).length > 0 ? (
          <section id="services" className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'الخدمات المُقدمة' : 'Services')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {(Array.isArray(c.services) ? c.services : services).map((s: any, idx: number) => (
                  <div key={idx} style={{ ...cardStyle, padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--portfolio-text)', marginBottom: '12px' }}>{s.title}</h3>
                      {s.description && <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontSize: '0.95rem' }}>{s.description}</p>}
                    </div>
                    {s.price && <span style={{ display: 'inline-block', background: 'var(--portfolio-primary)', color: accentFg, padding: '8px 18px', borderRadius: '999px', fontWeight: 700, fontSize: '0.85rem', alignSelf: 'flex-start' }}>{s.price}</span>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null
      case 'stats':
        return (
          <section className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '24px', textAlign: 'center' }}>
                {(Array.isArray(c.stats) ? c.stats : []).map((st: any, idx: number) => (
                  <div key={idx} style={{ ...cardStyle, padding: '32px 20px' }}>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--portfolio-primary)', marginBottom: '8px' }}>{st.number}</div>
                    <div style={{ color: 'var(--portfolio-muted)', fontSize: '0.9rem' }}>{st.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )
      case 'testimonials':
        return testimonials.length > 0 ? (
          <section id="testimonials" className="section" style={{ background: 'var(--portfolio-surface)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'آراء العملاء' : 'Testimonials')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                {testimonials.map((t, idx) => (
                  <div key={t?.id ?? idx} style={{ ...cardStyle, padding: '30px' }}>
                    <i className="fas fa-quote-left" style={{ color: 'var(--portfolio-primary)', fontSize: '1.4rem', marginBottom: '14px' }}></i>
                    <p style={{ color: 'var(--portfolio-muted)', lineHeight: 1.8, fontStyle: 'italic', marginBottom: '18px' }}>{'"' + (t?.body ?? '') + '"'}</p>
                    <div>
                      <h4 style={{ fontWeight: 700, color: 'var(--portfolio-text)' }}>{t?.author}</h4>
                      {t?.role && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.85rem' }}>{t.role}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null
      case 'team':
        return (
          <section className="section" style={{ background: 'var(--portfolio-background)' }}>
            <div className="container">
              {sectionHeader(lang === 'ar' ? 'الفريق' : 'Team')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px' }}>
                {(Array.isArray(c.members) ? c.members : []).map((m: any, idx: number) => (
                  <div key={idx} style={{ ...cardStyle, padding: '32px', textAlign: 'center' }}>
                    {m.avatarUrl && <img src={m.avatarUrl} alt={m.name} style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 16px' }} />}
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--portfolio-text)', marginBottom: '4px' }}>{m.name}</h3>
                    {m.role && <p style={{ color: 'var(--portfolio-primary)', fontSize: '0.9rem', marginBottom: '8px' }}>{m.role}</p>}
                    {m.bio && <p style={{ color: 'var(--portfolio-muted)', fontSize: '0.88rem', lineHeight: 1.7 }}>{m.bio}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )
      case 'cta_banner':
        return (
          <section className="section" style={{ background: 'var(--portfolio-primary)', color: accentFg, textAlign: 'center' }}>
            <div className="container">
              {typeof c.headline === 'string' && c.headline && <h2 style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)', fontWeight: 800, marginBottom: '14px' }}>{c.headline}</h2>}
              {typeof c.subtext === 'string' && c.subtext && <p style={{ fontSize: '1.1rem', opacity: 0.9, marginBottom: '30px' }}>{c.subtext}</p>}
              {typeof c.buttonText === 'string' && c.buttonText && typeof c.buttonUrl === 'string' && c.buttonUrl && (
                <a href={c.buttonUrl} style={{ display: 'inline-block', background: accentFg, color: 'var(--portfolio-primary)', padding: '14px 36px', borderRadius: '12px', fontWeight: 700, textDecoration: 'none', fontSize: '1rem' }}>
                  {c.buttonText}
                </a>
              )}
            </div>
          </section>
        )
      default:
        return null
    }
  }

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang === 'ar' ? 'ar' : 'en'}
      data-theme={theme}
      className="min-h-screen font-sans antialiased"
      style={{ backgroundColor: 'var(--portfolio-background)', color: 'var(--portfolio-text)' }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Cairo:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
      />

      <style>{`
        :root, [data-theme] {
          color-scheme: ${theme};
          ${paletteCss(palette, theme)}
        }
        html {
          scroll-behavior: smooth;
          font-family: 'Cairo', 'Poppins', sans-serif;
        }
        body {
          margin: 0;
          line-height: 1.6;
          color: var(--portfolio-text);
          background-color: var(--portfolio-background);
        }
        * { box-sizing: border-box; }
        ::selection { background: var(--portfolio-primary); color: var(--portfolio-primary-foreground); }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
        .section { padding: 90px 0; }
        @media (max-width: 768px) {
          .section { padding: 60px 0; }
          .nav-links { display: none; }
        }
      `}</style>

      <div
        style={{
          position: 'fixed',
          top: '16px',
          insetInlineEnd: '16px',
          zIndex: 9999,
          display: 'flex',
          gap: '6px',
          alignItems: 'center',
          background: switcherBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: `1px solid ${switcherBorder}`,
          borderRadius: '9999px',
          padding: '6px 8px',
          boxShadow: dark ? '0 8px 24px rgba(0,0,0,0.4)' : '0 8px 24px rgba(15,23,42,0.12)',
        }}
      >
        {(['ar', 'en'] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            style={{
              padding: '4px 10px',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 700,
              transition: 'all 0.2s',
              background: lang === l ? 'var(--portfolio-primary)' : 'transparent',
              color: lang === l ? accentFg : switcherText,
            }}
          >
            {l.toUpperCase()}
          </button>
        ))}
        <div style={{ width: '1px', height: '20px', background: switcherBorder, margin: '0 2px' }} />
        {(['dark', 'light'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTheme(t)}
            style={{
              padding: '4px 10px',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              transition: 'all 0.2s',
              background: theme === t ? 'var(--portfolio-primary)' : 'transparent',
              color: theme === t ? accentFg : switcherText,
            }}
          >
            {t === 'dark' ? '☾' : '☀'}
          </button>
        ))}
      </div>

      <nav
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          background: dark ? 'rgba(11,13,18,0.82)' : 'rgba(255,255,255,0.82)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: `1px solid var(--portfolio-border)`,
          zIndex: 1000,
          padding: '0.95rem 0',
        }}
      >
        <div className="container nav-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <a href="#about" style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--portfolio-text)', textDecoration: 'none', letterSpacing: '-0.02em' }}>
            <span style={{ color: 'var(--portfolio-primary)' }}>{initials.slice(0, 1)}</span>
            {initials.slice(1)}
          </a>
          <ul className="nav-links" style={{ display: 'flex', gap: '1.75rem', listStyle: 'none', margin: 0 }}>
            {hasNewPages && pages.length > 1
              ? pages.filter((p) => p.isPublished && p.slug !== 'home').map((p) => (
                  <li key={p.id}>
                    <a
                      href={`/u/${profile.username}/${p.slug}`}
                      style={{
                        color: currentPage?.slug === p.slug ? 'var(--portfolio-primary)' : 'var(--portfolio-muted)',
                        textDecoration: 'none',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        transition: 'color 0.2s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--portfolio-primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = currentPage?.slug === p.slug ? 'var(--portfolio-primary)' : 'var(--portfolio-muted)')}
                    >
                      {p.title}
                    </a>
                  </li>
                ))
              : navKeys.map((k) => (
                  <li key={k}>
                    <a
                      href={`#${k === 'hero' ? 'about' : k}`}
                      style={{
                        color: 'var(--portfolio-muted)',
                        textDecoration: 'none',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        transition: 'color 0.2s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--portfolio-primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--portfolio-muted)')}
                    >
                      {sectionLabel(k)}
                    </a>
                  </li>
                ))
            }
          </ul>
        </div>
      </nav>

      {hasNewPages
        ? currentPage!.sections.map((section) => <Fragment key={section.id}>{renderPageSection(section)}</Fragment>)
        : visibleSections.map((key) => <Fragment key={key}>{renderSection(key)}</Fragment>)
      }

      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
              anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                  target.scrollIntoView({ behavior: 'smooth' });
                }
              });
            });
          `,
        }}
      />
    </div>
  )
}
