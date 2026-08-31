'use client'

import { Fragment, useState, type ReactNode } from 'react'
import type { TemplateProps } from './types'
import { pick, pickArr, type Lang, type Theme, type LStringLike } from './i18n'

interface ProjectLike {
  id: string
  title: string
  imageUrl: string | null
  description: string
  projectLink: string
  tags: string[]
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

function sectionLabel(key: string, lang: Lang): string {
  const labels: Record<string, Record<string, string>> = {
    about: { ar: 'نبذة عني', en: 'About' },
    skills: { ar: 'المهارات', en: 'Skills' },
    experience: { ar: 'الخبرات', en: 'Experience' },
    education: { ar: 'التعليم', en: 'Education' },
    projects: { ar: 'الأعمال', en: 'Projects' },
    services: { ar: 'الخدمات', en: 'Services' },
    testimonials: { ar: 'التوصيات', en: 'Reviews' },
    contact: { ar: 'تواصل معي', en: 'Contact' },
  }
  return labels[key]?.[lang] ?? key
}

export default function ArabicProTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
  lang: langProp,
  theme: themeProp,
}: TemplateProps) {
  const [lang, setLang] = useState<Lang>(langProp || 'ar')
  const [theme, setTheme] = useState<Theme>(themeProp || 'light')

  const accent = appearance.accentColor || '#522f95'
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

  const contactLinks = Array.isArray(profile.contactLinks)
    ? (profile.contactLinks as Array<{ label?: string; url?: string }>)
    : []
  const safeContacts = contactLinks
    .filter((c) => c && typeof c === 'object' && c.url)
    .map((c) => ({ label: c.label ?? '', url: c.url as string }))

  const rawExp = (Array.isArray(profile.experience) ? profile.experience : []) as unknown[]
  const rawEdu = (Array.isArray(profile.education) ? profile.education : []) as unknown[]
  const rawProjects = (Array.isArray(profile.projects) ? profile.projects : []) as unknown[]
  const testimonials = Array.isArray(profile.testimonials) ? profile.testimonials : []
  const services = Array.isArray(profile.services) ? profile.services : []
  const portfolioItems = Array.isArray(profile.portfolioItems) ? profile.portfolioItems : []

  const experiences = rawExp
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const r = e as Record<string, LStringLike | string | null | undefined>
      return {
        title: pick(lang, r.jobTitle) || pick(lang, r.title),
        company: pick(lang, r.company),
        period: [r.startDate, r.current ? (lang === 'ar' ? 'حالياً' : 'Present') : r.endDate].filter(Boolean).join(' - '),
        description: pick(lang, r.description),
      }
    })

  const education = rawEdu
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const r = e as Record<string, LStringLike | string | null | undefined>
      return {
        degree: pick(lang, r.degree),
        institution: pick(lang, r.institution),
        fieldOfStudy: pick(lang, r.fieldOfStudy),
        period: [r.startDate, r.current ? (lang === 'ar' ? 'حالياً' : 'Present') : r.endDate].filter(Boolean).join(' – '),
        description: pick(lang, r.description),
      }
    })

  const projects: ProjectLike[] = rawProjects
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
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

  const pageBg = theme === 'dark' ? '#111827' : '#fff'
  const pageText = theme === 'dark' ? '#e5e7eb' : '#333'
  const secondaryText = theme === 'dark' ? '#9ca3af' : '#6b7280'
  const mutedText = theme === 'dark' ? '#d1d5db' : '#4b5563'
  const cardBg = theme === 'dark' ? '#1f2937' : '#ffffff'
  const altBg = theme === 'dark' ? '#1f2937' : '#f8f6fc'
  const switcherBg = theme === 'dark' ? 'rgba(31,41,55,0.85)' : 'rgba(255,255,255,0.85)'
  const switcherBorder = theme === 'dark' ? 'rgba(75,85,99,0.4)' : 'rgba(209,213,219,0.6)'
  const switcherText = theme === 'dark' ? '#d1d5db' : '#374151'

  const sectionHeader = (title: string) => (
    <div style={{ textAlign: 'center', marginBottom: '48px' }}>
      <h2 style={{ fontSize: '2rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937', marginBottom: '12px' }}>{title}</h2>
      <div style={{ width: '60px', height: '4px', background: accent, margin: '0 auto', borderRadius: '2px' }} />
    </div>
  )

  const render = (key: string): ReactNode => {
    switch (key) {
      case 'hero':
        return (
          <header
            id="about"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '40px 10%',
              borderBottom: `3px solid ${accent}`,
              flexWrap: 'wrap',
              gap: '32px',
              background: theme === 'dark'
                ? 'linear-gradient(135deg, #1f2937, #111827)'
                : 'linear-gradient(135deg, #ffffff, #f4f1fa)',
            }}
          >
            <div style={{ flex: '1 1 320px', textAlign: 'center' }}>
              <div
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: '18px',
                  margin: '0 auto 20px',
                  background: accent,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '3rem',
                  fontWeight: 700,
                  overflow: 'hidden',
                  boxShadow: `0 12px 28px ${accent}40`,
                }}
              >
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatarUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>
              <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: theme === 'dark' ? '#e5e7eb' : '#111827', marginBottom: '8px' }}>{displayName}</h1>
              {professionalTitle && (
                <p style={{ fontSize: '1.15rem', fontWeight: 600, color: accent, marginBottom: '12px' }}>
                  {professionalTitle}
                </p>
              )}
              {locationVal && (
                <p style={{ color: secondaryText, marginBottom: '20px' }}>
                  <i className="fas fa-map-marker-alt" style={{ marginLeft: '6px' }} />
                  {locationVal}
                </p>
              )}
              {safeContacts.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                  {safeContacts.map((c, idx) => {
                    const isMailto = c.url.startsWith('mailto:')
                    return (
                      <a
                        key={idx}
                        href={c.url}
                        title={c.label}
                        {...(isMailto ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: accent,
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textDecoration: 'none',
                          transition: 'transform 0.2s',
                        }}
                      >
                        <i className={contactIcon(c.label)}></i>
                      </a>
                    )
                  })}
                </div>
              )}
            </div>
            <div style={{ flex: '1 1 320px' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: accent, marginBottom: '12px' }}>{lang === 'ar' ? 'نبذة مختصرة' : 'Brief Summary'}</h3>
              {bio ? (
                <p style={{ color: mutedText, lineHeight: 2, fontSize: '1.05rem' }}>{bio}</p>
              ) : (
                <p style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af' }}>{lang === 'ar' ? 'لم تتم إضافة نبذة بعد.' : 'No bio added yet.'}</p>
              )}
            </div>
          </header>
        )

      case 'skills':
        return hasSkills && (
          <section id="skills" style={{ padding: '80px 10%', background: theme === 'dark' ? '#111827' : '#ffffff' }}>
            {sectionHeader(lang === 'ar' ? 'المهارات والتخصصات' : 'Skills & Expertise')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              {skills.filter((s) => s.trim()).map((skill, idx) => (
                <div key={idx} style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600, color: theme === 'dark' ? '#d1d5db' : '#374151' }}>{skill}</span>
                    <span style={{ color: accent, fontWeight: 600 }}>{90 - (idx * 7) % 40}%</span>
                  </div>
                  <div style={{ height: '8px', background: theme === 'dark' ? '#374151' : '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${90 - (idx * 7) % 40}%`,
                        borderRadius: '4px',
                        background: `linear-gradient(90deg, ${accent}, ${accent}cc)`,
                        animation: 'fillSkill 1s ease-out',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )

      case 'experience':
        return experiences.length > 0 && (
          <section id="experience" style={{ padding: '80px 10%', background: altBg }}>
            {sectionHeader(lang === 'ar' ? 'الخبرات المهنية' : 'Professional Experience')}
            <div style={{ borderRight: `3px solid ${accent}`, paddingRight: '28px', position: 'relative' }}>
              {experiences.map((exp, idx) => (
                <div key={idx} style={{ position: 'relative', paddingBottom: '36px' }}>
                  <div
                    style={{
                      position: 'absolute',
                      right: '-36px',
                      top: '6px',
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: accent,
                      border: `3px solid ${theme === 'dark' ? '#111827' : '#fff'}`,
                      boxShadow: `0 0 0 2px ${accent}`,
                    }}
                  />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937', marginBottom: '4px' }}>{exp.title}</h3>
                  <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>{exp.company}</p>
                  {exp.period && <p style={{ color: secondaryText, fontSize: '0.9rem', marginBottom: '8px' }}>{exp.period}</p>}
                  {exp.description && <p style={{ color: mutedText, lineHeight: 1.8 }}>{exp.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )

      case 'education':
        return education.length > 0 && (
          <section id="education" style={{ padding: '80px 10%', background: theme === 'dark' ? '#111827' : '#ffffff' }}>
            {sectionHeader(lang === 'ar' ? 'التعليم' : 'Education')}
            <div style={{ borderRight: `3px solid ${accent}`, paddingRight: '28px', position: 'relative' }}>
              {education.map((edu, idx) => (
                <div key={idx} style={{ position: 'relative', paddingBottom: '32px' }}>
                  <div
                    style={{
                      position: 'absolute',
                      right: '-36px',
                      top: '6px',
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: accent,
                      border: `3px solid ${theme === 'dark' ? '#111827' : '#fff'}`,
                      boxShadow: `0 0 0 2px ${accent}`,
                    }}
                  />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937', marginBottom: '4px' }}>{edu.degree}</h3>
                  <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>
                    {edu.institution}
                    {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                  </p>
                  {edu.period && <p style={{ color: secondaryText, fontSize: '0.9rem' }}>{edu.period}</p>}
                  {edu.description && <p style={{ color: mutedText, lineHeight: 1.8 }}>{edu.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )

      case 'about':
        return hasBio && (
          <section id="about-section" style={{ padding: '80px 10%', background: altBg }}>
            {sectionHeader(lang === 'ar' ? 'نبذة عني' : 'About Me')}
            <p style={{ color: mutedText, lineHeight: 2, fontSize: '1.05rem', maxWidth: 800, margin: '0 auto' }}>
              {bio}
            </p>
          </section>
        )

      case 'projects':
        return hasProjects && (
          <section id="projects" style={{ padding: '80px 10%', background: theme === 'dark' ? '#111827' : '#ffffff' }}>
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
                        background: altBg,
                        borderRadius: '16px',
                        overflow: 'hidden',
                        border: `1px solid ${accent}22`,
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
                            background: accent,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#fff',
                            fontSize: '2rem',
                          }}
                        >
                          <i className="fas fa-briefcase"></i>
                        </div>
                      )}
                      <div style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937', marginBottom: '8px' }}>{p.title}</h3>
                        {p.description && <p style={{ color: secondaryText, fontSize: '0.9rem', lineHeight: 1.6 }}>{p.description}</p>}
                        {p.tags.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                            {p.tags.map((tag) => (
                              <span key={tag} style={{ padding: '4px 12px', borderRadius: '16px', background: accent, color: '#fff', fontSize: '0.8rem' }}>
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
                        style={{ background: altBg, borderRadius: '16px', overflow: 'hidden', border: `1px solid ${accent}22` }}
                      >
                        {mediaUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl} alt={content?.title || ''} style={{ width: '100%', height: '180px', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '180px', background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '2rem' }}>
                            <i className="fas fa-briefcase"></i>
                          </div>
                        )}
                        <div style={{ padding: '20px' }}>
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937', marginBottom: '8px' }}>{content?.title}</h3>
                          {content?.caption && <p style={{ color: secondaryText, fontSize: '0.9rem', lineHeight: 1.6 }}>{content.caption}</p>}
                        </div>
                      </div>
                    )
                  })}
            </div>
          </section>
        )

      case 'services':
        return services.length > 0 && (
          <section id="services" style={{ padding: '80px 10%', background: altBg }}>
            {sectionHeader(lang === 'ar' ? 'الخدمات المُقدمة' : 'Services')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
              {services.map((s: any, idx: number) => (
                <div
                  key={s?.id ?? idx}
                  style={{
                    background: cardBg,
                    borderRadius: '16px',
                    padding: '32px',
                    border: `1px solid ${accent}22`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: accent, marginBottom: '12px' }}>{s?.title}</h3>
                    {s?.description && <p style={{ color: secondaryText, lineHeight: 1.8, marginBottom: '20px' }}>{s.description}</p>}
                  </div>
                  {s?.price && (
                    <span style={{ padding: '8px 18px', borderRadius: '10px', background: accent, color: '#fff', fontWeight: 600, alignSelf: 'flex-start' }}>
                      {s.price}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )

      case 'testimonials':
        return testimonials.length > 0 && (
          <section id="testimonials" style={{ padding: '80px 10%', background: theme === 'dark' ? '#111827' : '#ffffff' }}>
            {sectionHeader(lang === 'ar' ? 'آراء العملاء' : 'Testimonials')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
              {testimonials.map((t: any, idx: number) => (
                <div key={t?.id ?? idx} style={{ background: altBg, borderRadius: '16px', padding: '32px', border: `1px solid ${accent}22` }}>
                  <i className="fas fa-quote-right" style={{ color: accent, fontSize: '1.5rem', marginBottom: '12px' }} />
                  <p style={{ color: mutedText, fontStyle: 'italic', marginBottom: '16px' }}>"{t?.body}"</p>
                  <div>
                    <p style={{ fontWeight: 700, color: theme === 'dark' ? '#e5e7eb' : '#1f2937' }}>{t?.author}</p>
                    {t?.role && <p style={{ color: secondaryText, fontSize: '0.85rem' }}>{t.role}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )

      case 'contact':
        return (
          <footer id="contact" style={{ background: accent, color: '#fff', textAlign: 'center', padding: '48px 10%' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>{lang === 'ar' ? 'تواصل معي' : 'Contact Me'}</h2>
            {safeContacts.length > 0 && (
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '24px' }}>
                {safeContacts.map((c, idx) => {
                  const isMailto = c.url.startsWith('mailto:')
                  return (
                    <a
                      key={idx}
                      href={c.url}
                      title={c.label}
                      {...(isMailto ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                      style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                    >
                      <i className={contactIcon(c.label)}></i>
                    </a>
                  )
                })}
              </div>
            )}
            <p style={{ marginBottom: '6px' }}>© {new Date().getFullYear()} {displayName} — {lang === 'ar' ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'}</p>
            {!hideBadge && (
              <a href="/" style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', textDecoration: 'none' }}>
                Made with PortfolioHub
              </a>
            )}
          </footer>
        )

      default:
        return null
    }
  }

  const navKeys = visibleSections.filter((k) => k !== 'hero' && k !== 'contact')

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang === 'ar' ? 'ar' : 'en'}
      data-theme={theme}
      style={{ fontFamily: "'Cairo', sans-serif", background: pageBg, color: pageText }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700&display=swap"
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
        body { background: ${pageBg}; font-family: 'Cairo', sans-serif; }
        @keyframes fillSkill { from { width: 0; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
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
          display: 'flex',
          justifyContent: 'center',
          flexWrap: 'wrap',
          background: accent,
          padding: '15px',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        }}
      >
        {navKeys.map((key) => (
          <button
            key={key}
            onClick={() => document.getElementById(key)?.scrollIntoView({ behavior: 'smooth' })}
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              fontSize: '18px',
              margin: '5px 15px',
              cursor: 'pointer',
              padding: '10px 20px',
              borderRadius: '8px',
            }}
          >
            {sectionLabel(key, lang)}
          </button>
        ))}
      </nav>

      {visibleSections.map((key) => <Fragment key={key}>{render(key)}</Fragment>)}
    </div>
  )
}
