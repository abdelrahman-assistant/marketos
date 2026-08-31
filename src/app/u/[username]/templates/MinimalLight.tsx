'use client'

import { Fragment, useState, type ReactNode } from 'react'
import type { TemplateProps } from './types'
import { pick, pickArr, type Lang, type Theme, type LStringLike } from './i18n'

interface Contact {
  label: string
  url: string
}
interface RawMsg {
  body?: string
  author?: string
  role?: string
}

function getInitials(name?: string | null, username?: string): string {
  const text = (name || username || 'U').trim()
  const parts = text.split(/\s+/)
  if (parts.length >= 2) return `${parts[0].charAt(0)}.${parts[1].charAt(0)}`
  return text.charAt(0).toUpperCase()
}

function contactIcon(label?: string): string {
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

export default function MinimalLightTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
  lang: langProp,
  theme: themeProp,
}: TemplateProps) {
  const [lang, setLang] = useState<Lang>(langProp || 'ar')
  const [theme, setTheme] = useState<Theme>(themeProp || 'light')

  const accent = appearance.accentColor || '#6366f1'
  const initials = getInitials(profile.displayName, profile.username)
  const hideBadge = appearance.hideBadge === true && isPro

  const loc = (profile.localized && typeof profile.localized === 'object' ? profile.localized : {}) as Record<string, LStringLike | string | null | undefined>
  const displayName = pick(lang, loc.displayName) || profile.displayName || profile.username
  const professionalTitle = pick(lang, loc.professionalTitle) || profile.professionalTitle || null
  const bio = pick(lang, loc.bio) || profile.bio || null
  const locationVal = pick(lang, loc.location) || profile.location || null
  const skills = (() => {
    const arr = pickArr(lang, loc.skills as { ar?: string[]; en?: string[] } | string[] | undefined)
    if (arr.length) return arr
    if (Array.isArray(profile.skills)) return profile.skills.map(String)
    return []
  })()

  const contactLinks = (Array.isArray(profile.contactLinks) ? profile.contactLinks : []) as Contact[]
  const safeContacts = contactLinks
    .map((c) => ({ ...c }))
    .filter((c) => c && c.url)

  const rawExp = Array.isArray(profile.experience)
    ? (profile.experience as unknown[]).filter((e) => e && typeof e === 'object')
    : []
  const rawEdu = Array.isArray(profile.education)
    ? (profile.education as unknown[]).filter((e) => e && typeof e === 'object')
    : []
  const rawProjects = Array.isArray(profile.projects)
    ? (profile.projects as unknown[]).filter((p) => p && typeof p === 'object')
    : ([] as unknown[])
  const testimonials = (Array.isArray(profile.testimonials) ? profile.testimonials : []) as RawMsg[]
  const services = Array.isArray(profile.services) ? profile.services : []
  const portfolioItems = Array.isArray(profile.portfolioItems) ? profile.portfolioItems : []

  const experiences = rawExp.map((e) => {
    const r = e as Record<string, LStringLike | string | null | undefined>
    return {
      title: pick(lang, r.jobTitle) || pick(lang, r.title),
      company: pick(lang, r.company),
      location: pick(lang, r.location),
      period: [r.startDate, r.current ? (lang === 'ar' ? 'حالياً' : 'Present') : r.endDate].filter(Boolean).join(' - '),
      description: pick(lang, r.description),
    }
  })

  const education = rawEdu.map((e) => {
    const r = e as Record<string, LStringLike | string | null | undefined>
    return {
      degree: pick(lang, r.degree),
      institution: pick(lang, r.institution),
      fieldOfStudy: pick(lang, r.fieldOfStudy),
      location: pick(lang, r.location),
      period: [r.startDate, r.current ? (lang === 'ar' ? 'حالياً' : 'Present') : r.endDate].filter(Boolean).join(' – '),
      description: pick(lang, r.description),
    }
  })

  const projects = rawProjects.map((p) => {
    const r = p as Record<string, LStringLike | string | null | undefined>
    return {
      id: String(r.id ?? ''),
      title: pick(lang, r.title),
      imageUrl: r.imageUrl ? String(r.imageUrl) : null,
      description: pick(lang, r.description),
      projectLink: String(r.projectLink ?? ''),
      tags: Array.isArray(r.tags) ? (r.tags as unknown[]).map((t) => String(t)) : [],
    }
  })

  const hasBio = Boolean(bio)
  const hasSkills = skills.some((s) => s.trim())
  const hasProjects = projects.length > 0 || portfolioItems.length > 0

  const sectionLabel = (key: string): string => {
    const labels: Record<string, Record<string, string>> = {
      hero: { ar: 'الرئيسية', en: 'Home' },
      about: { ar: 'نبذة عني', en: 'About' },
      skills: { ar: 'المهارات', en: 'Skills' },
      experience: { ar: 'الخبرات', en: 'Experience' },
      education: { ar: 'التعليم', en: 'Education' },
      projects: { ar: 'الأعمال', en: 'Projects' },
      services: { ar: 'الخدمات', en: 'Services' },
      testimonials: { ar: 'التوصيات', en: 'Reviews' },
      contact: { ar: 'التواصل', en: 'Contact' },
    }
    return labels[key]?.[lang] ?? key
  }

  const pageBg = theme === 'dark' ? '#111827' : '#ffffff'
  const pageText = theme === 'dark' ? '#e5e7eb' : '#1f2937'
  const secondaryText = theme === 'dark' ? '#9ca3af' : '#6b7280'
  const mutedText = theme === 'dark' ? '#d1d5db' : '#4b5563'
  const switcherBg = theme === 'dark' ? 'rgba(31,41,55,0.85)' : 'rgba(255,255,255,0.85)'
  const switcherBorder = theme === 'dark' ? 'rgba(75,85,99,0.4)' : 'rgba(209,213,219,0.6)'
  const switcherText = theme === 'dark' ? '#d1d5db' : '#374151'

  const sectionHeader = (title: string) => (
    <div style={{ marginBottom: '32px' }}>
      <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '8px' }}>{title}</h2>
      <div style={{ width: '48px', height: '3px', background: accent, borderRadius: '2px' }} />
    </div>
  )

  const render = (key: string): ReactNode => {
    switch (key) {
      case 'hero':
        return (
          <header
            style={{
              paddingTop: '120px',
              paddingBottom: '80px',
              textAlign: 'center',
              background: theme === 'dark'
                ? 'linear-gradient(180deg, #1f2937, #111827)'
                : 'linear-gradient(180deg, #f8fafc, #ffffff)',
            }}
          >
            <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 24px' }}>
              <div
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: '50%',
                  margin: '0 auto 24px',
                  border: `4px solid ${accent}`,
                  overflow: 'hidden',
                  background: accent,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.5rem',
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
              <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '12px' }}>
                {displayName}
              </h1>
              {professionalTitle && (
                <p style={{ fontSize: '1.15rem', fontWeight: 600, color: accent, marginBottom: '16px' }}>
                  {professionalTitle}
                </p>
              )}
              {locationVal && (
                <p style={{ color: secondaryText, marginBottom: '16px' }}>
                  <i className="fas fa-map-marker-alt" style={{ marginRight: '6px' }} />
                  {locationVal}
                </p>
              )}
              {bio && (
                <p style={{ color: mutedText, lineHeight: 1.8, marginBottom: '32px' }}>{bio}</p>
              )}
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
                {hasProjects && (
                  <a
                    href="#projects"
                    style={{
                      background: accent,
                      color: '#fff',
                      padding: '12px 28px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      textDecoration: 'none',
                      transition: 'opacity 0.2s',
                    }}
                  >
                    {lang === 'ar' ? 'شوف أعمالي' : 'View My Work'}
                  </a>
                )}
                <a
                  href="#contact"
                  style={{
                    border: `2px solid ${accent}`,
                    color: accent,
                    padding: '12px 28px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  {lang === 'ar' ? 'تواصل معي' : 'Contact Me'}
                </a>
              </div>
            </div>
          </header>
        )

      case 'about':
        return hasBio && (
          <section id="about" style={{ padding: '72px 0' }}>
            <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'نبذة عني' : 'About Me')}
              <p style={{ color: mutedText, lineHeight: 1.9, fontSize: '1.05rem' }}>{bio}</p>
            </div>
          </section>
        )

      case 'skills':
        return hasSkills && (
          <section id="skills" style={{ padding: '72px 0', background: theme === 'dark' ? '#1f2937' : '#f8fafc' }}>
            <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'المهارات' : 'Skills')}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {skills
                  .filter((s) => s.trim())
                  .map((skill, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: '8px 18px',
                        borderRadius: '20px',
                        border: `1px solid ${accent}`,
                        color: accent,
                        background: theme === 'dark' ? '#374151' : '#ffffff',
                        fontSize: '0.9rem',
                        fontWeight: 500,
                      }}
                    >
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          </section>
        )

      case 'experience':
        return experiences.length > 0 && (
          <section id="experience" style={{ padding: '72px 0' }}>
            <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'الخبرات' : 'Experience')}
              <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: '28px', position: 'relative' }}>
                {experiences.map((exp, idx) => (
                  <div key={idx} style={{ position: 'relative', paddingBottom: '36px' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: '-36px',
                        top: '6px',
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        background: accent,
                        border: `3px solid ${theme === 'dark' ? '#111827' : '#fff'}`,
                        boxShadow: `0 0 0 2px ${accent}`,
                      }}
                    />
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '4px' }}>
                      {exp.title}
                    </h3>
                    <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>{exp.company}</p>
                    {(exp.location || exp.period) && (
                      <p style={{ color: secondaryText, fontSize: '0.9rem', marginBottom: '8px' }}>
                        {[exp.location, exp.period].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {exp.description && (
                      <p style={{ color: mutedText, lineHeight: 1.7 }}>{exp.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'education':
        return education.length > 0 && (
          <section id="education" style={{ padding: '72px 0', background: theme === 'dark' ? '#1f2937' : '#f8fafc' }}>
            <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'التعليم' : 'Education')}
              <div style={{ borderLeft: `3px solid ${accent}`, paddingLeft: '28px', position: 'relative' }}>
                {education.map((edu, idx) => (
                  <div key={idx} style={{ position: 'relative', paddingBottom: '32px' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: '-36px',
                        top: '6px',
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        background: accent,
                        border: `3px solid ${theme === 'dark' ? '#111827' : '#fff'}`,
                        boxShadow: `0 0 0 2px ${accent}`,
                      }}
                    />
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '4px' }}>
                      {edu.degree}
                    </h3>
                    <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>
                      {edu.institution}
                      {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                    </p>
                    {edu.period && <p style={{ color: secondaryText, fontSize: '0.9rem' }}>{edu.period}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'projects':
        return hasProjects && (
          <section id="projects" style={{ padding: '72px 0' }}>
            <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'معرض الأعمال' : 'Portfolio')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                {projects.length > 0
                  ? projects.map((p) => (
                      <a
                        key={p.id}
                        href={p.projectLink || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: theme === 'dark' ? '#374151' : '#ffffff',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 4px 14px rgba(0,0,0,0.05)',
                          textDecoration: 'none',
                          transition: 'transform 0.2s',
                        }}
                      >
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.title} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '180px',
                              background: theme === 'dark' ? '#4b5563' : '#f1f5f9',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: accent,
                              fontSize: '2rem',
                            }}
                          >
                            <i className="fas fa-folder-open"></i>
                          </div>
                        )}
                        <div style={{ padding: '20px' }}>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '8px' }}>
                            {p.title}
                          </h3>
                          {p.description && (
                            <p style={{ color: secondaryText, fontSize: '0.9rem', lineHeight: 1.6 }}>{p.description}</p>
                          )}
                          {p.tags.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                              {p.tags.map((tag) => (
                                <span
                                  key={tag}
                                  style={{
                                    padding: '4px 12px',
                                    borderRadius: '16px',
                                    background: theme === 'dark' ? '#4b5563' : '#f1f5f9',
                                    color: theme === 'dark' ? '#d1d5db' : '#475569',
                                    fontSize: '0.8rem',
                                  }}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </a>
                    ))
                  : portfolioItems.map((item: any, idx: number) => {
                      const content = item?.content
                      const mediaUrl = content?.mediaUrls?.[0]
                      return (
                        <div
                          key={item?.id ?? idx}
                          style={{
                            background: theme === 'dark' ? '#374151' : '#ffffff',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 4px 14px rgba(0,0,0,0.05)',
                          }}
                        >
                          {mediaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={mediaUrl} alt={content?.title || ''} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                          ) : (
                            <div
                              style={{
                                width: '100%',
                                height: '180px',
                                background: theme === 'dark' ? '#4b5563' : '#f1f5f9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: accent,
                                fontSize: '2rem',
                              }}
                            >
                              <i className="fab fa-instagram"></i>
                            </div>
                          )}
                          <div style={{ padding: '20px' }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '8px' }}>
                              {content?.title}
                            </h3>
                            {content?.caption && (
                              <p style={{ color: secondaryText, fontSize: '0.9rem', lineHeight: 1.6 }}>{content.caption}</p>
                            )}
                          </div>
                        </div>
                      )
                    })}
              </div>
            </div>
          </section>
        )

      case 'testimonials':
        return testimonials.length > 0 && (
          <section id="testimonials" style={{ padding: '72px 0', background: theme === 'dark' ? '#1f2937' : '#f8fafc' }}>
            <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'آراء العملاء' : 'Testimonials')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                {testimonials.map((t, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: theme === 'dark' ? '#374151' : '#ffffff',
                      borderRadius: '12px',
                      padding: '28px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    }}
                  >
                    <i className="fas fa-quote-left" style={{ color: accent, fontSize: '1.25rem', marginBottom: '12px' }} />
                    <p style={{ color: mutedText, fontStyle: 'italic', marginBottom: '16px' }}>"{t.body}"</p>
                    <div>
                      <p style={{ fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#111827' }}>{t.author}</p>
                      {t.role && <p style={{ color: secondaryText, fontSize: '0.85rem' }}>{t.role}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'services':
        return services.length > 0 && (
          <section id="services" style={{ padding: '72px 0' }}>
            <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'الخدمات المُقدمة' : 'Services')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                {services.map((s: any, idx: number) => (
                  <div
                    key={s?.id ?? idx}
                    style={{
                      background: theme === 'dark' ? '#374151' : '#ffffff',
                      borderRadius: '12px',
                      padding: '28px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                    }}
                  >
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: accent, marginBottom: '10px' }}>
                      {s?.title}
                    </h3>
                    {s?.description && <p style={{ color: secondaryText, lineHeight: 1.6, marginBottom: '16px' }}>{s.description}</p>}
                    {s?.price && (
                      <span
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          background: accent,
                          color: '#fff',
                          fontWeight: 600,
                          fontSize: '0.85rem',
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
          <footer id="contact" style={{ background: theme === 'dark' ? '#1f2937' : '#f8fafc', padding: '72px 0 32px' }}>
            <div style={{ maxWidth: 960, margin: '0 auto', padding: '0 24px' }}>
              {sectionHeader(lang === 'ar' ? 'تواصل معي' : 'Contact Me')}
              {safeContacts.length > 0 && (
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '40px' }}>
                  {safeContacts.map((link, idx) => {
                    const isMailto = link.url.startsWith('mailto:')
                    return (
                      <a
                        key={idx}
                        href={link.url}
                        title={link.label}
                        {...(isMailto ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          border: `1px solid ${accent}`,
                          color: accent,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textDecoration: 'none',
                          transition: 'all 0.2s',
                        }}
                      >
                        <i className={contactIcon(link.label)}></i>
                      </a>
                    )
                  })}
                </div>
              )}
              <div style={{ textAlign: 'center', borderTop: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`, paddingTop: '20px' }}>
                <p style={{ color: secondaryText, marginBottom: '6px' }}>
                  © {new Date().getFullYear()} {displayName}. {lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'All Rights Reserved.'}
                </p>
                {!hideBadge && (
                  <a href="/" style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af', fontSize: '0.8rem', textDecoration: 'none' }}>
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

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang === 'ar' ? 'ar' : 'en'}
      data-theme={theme}
      style={{ fontFamily: "'Poppins', 'Cairo', sans-serif", background: pageBg, color: pageText }}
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
        :root { --accent: ${accent}; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body { background: ${pageBg}; font-family: 'Poppins', 'Cairo', sans-serif; }
      `}</style>

      <div
        style={{
          position: 'fixed',
          top: '16px',
          right: '16px',
          zIndex: 9999,
          display: 'flex',
          gap: '6px',
          alignItems: 'center',
          background: switcherBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border: `1px solid ${switcherBorder}`,
          borderRadius: '9999px',
          padding: '6px 10px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}
      >
        <button
          onClick={() => setLang('ar')}
          style={{
            padding: '4px 10px',
            borderRadius: '9999px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
            transition: 'all 0.2s',
            background: lang === 'ar' ? accent : 'transparent',
            color: lang === 'ar' ? '#ffffff' : switcherText,
          }}
        >
          AR
        </button>
        <button
          onClick={() => setLang('en')}
          style={{
            padding: '4px 10px',
            borderRadius: '9999px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
            transition: 'all 0.2s',
            background: lang === 'en' ? accent : 'transparent',
            color: lang === 'en' ? '#ffffff' : switcherText,
          }}
        >
          EN
        </button>
        <div style={{ width: '1px', height: '20px', background: switcherBorder, margin: '0 2px' }} />
        <button
          onClick={() => setTheme('dark')}
          style={{
            padding: '4px 10px',
            borderRadius: '9999px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '12px',
            transition: 'all 0.2s',
            background: theme === 'dark' ? accent : 'transparent',
            color: theme === 'dark' ? '#ffffff' : switcherText,
          }}
        >
          ☾
        </button>
        <button
          onClick={() => setTheme('light')}
          style={{
            padding: '4px 10px',
            borderRadius: '9999px',
            border: 'none',
            cursor: 'pointer',
            fontSize: '12px',
            transition: 'all 0.2s',
            background: theme === 'light' ? accent : 'transparent',
            color: theme === 'light' ? '#ffffff' : switcherText,
          }}
        >
          ☀
        </button>
      </div>

      <nav
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          background: theme === 'dark' ? 'rgba(17,24,39,0.95)' : 'rgba(255,255,255,0.95)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`,
          zIndex: 1000,
          padding: '1rem 0',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <a href="#about" style={{ fontSize: '1.5rem', fontWeight: 700, color: accent, textDecoration: 'none' }}>
            {initials}
          </a>
          <ul style={{ display: 'flex', gap: '1.5rem', listStyle: 'none' }}>
            {(visibleSections as string[]).map((k) => (
              <li key={k}>
                <a
                  href={`#${k === 'hero' ? 'about' : k}`}
                  style={{ color: theme === 'dark' ? '#9ca3af' : '#4b5563', textDecoration: 'none', fontWeight: 500, transition: 'color 0.2s' }}
                >
                  {sectionLabel(k)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {visibleSections.map((key) => <Fragment key={key}>{render(key)}</Fragment>)}

      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
              anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) target.scrollIntoView({ behavior: 'smooth' });
              });
            });
          `,
        }}
      />
    </div>
  )
}
