'use client'

import { Fragment, type ReactNode } from 'react'
import type { TemplateProps } from './types'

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

function sectionLabel(key: string): string {
  const labels: Record<string, string> = {
    about: 'نبذة عني',
    skills: 'المهارات',
    experience: 'الخبرات',
    education: 'التعليم',
    projects: 'الأعمال',
    services: 'الخدمات',
    testimonials: 'التوصيات',
    contact: 'تواصل معي',
  }
  return labels[key] ?? key
}

export default function ArabicProTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
}: TemplateProps) {
  const accent = appearance.accentColor || '#522f95'
  const displayName = profile.displayName || profile.username
  const initials = getInitials(profile.displayName, profile.username)
  const hideBadge = appearance.hideBadge === true && isPro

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
      const r = e as Record<string, unknown>
      return {
        title: String(r.title ?? r.jobTitle ?? ''),
        company: String(r.company ?? ''),
        period: String(r.period ?? ''),
        description: String(r.description ?? ''),
      }
    })

  const education = rawEdu
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const r = e as Record<string, unknown>
      return {
        degree: String(r.degree ?? ''),
        institution: String(r.institution ?? ''),
        fieldOfStudy: String(r.fieldOfStudy ?? ''),
        period: [r.startDate, r.endDate].filter(Boolean).join(' – '),
        description: String(r.description ?? ''),
      }
    })

  const projects: ProjectLike[] = rawProjects
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
      const r = p as Record<string, unknown>
      return {
        id: String(r.id ?? ''),
        title: String(r.title ?? ''),
        imageUrl: r.imageUrl ? String(r.imageUrl) : null,
        description: String(r.description ?? ''),
        projectLink: String(r.projectLink ?? ''),
        tags: Array.isArray(r.tags) ? (r.tags as unknown[]).map((t) => String(t)) : [],
      }
    })

  const hasBio = Boolean(profile.bio)
  const hasSkills = (profile.skills ?? []).some((s: string) => String(s ?? '').trim())
  const hasProjects = projects.length > 0 || portfolioItems.length > 0

  const sectionHeader = (title: string) => (
    <div style={{ textAlign: 'center', marginBottom: '48px' }}>
      <h2 style={{ fontSize: '2rem', fontWeight: 700, color: '#1f2937', marginBottom: '12px' }}>{title}</h2>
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
              background: 'linear-gradient(135deg, #ffffff, #f4f1fa)',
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
              <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: '#111827', marginBottom: '8px' }}>{displayName}</h1>
              {profile.professionalTitle && (
                <p style={{ fontSize: '1.15rem', fontWeight: 600, color: accent, marginBottom: '12px' }}>
                  {profile.professionalTitle}
                </p>
              )}
              {profile.location && (
                <p style={{ color: '#6b7280', marginBottom: '20px' }}>
                  <i className="fas fa-map-marker-alt" style={{ marginLeft: '6px' }} />
                  {profile.location}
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
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: accent, marginBottom: '12px' }}>نبذة مختصرة</h3>
              {profile.bio ? (
                <p style={{ color: '#4b5563', lineHeight: 2, fontSize: '1.05rem' }}>{profile.bio}</p>
              ) : (
                <p style={{ color: '#9ca3af' }}>لم تتم إضافة نبذة بعد.</p>
              )}
            </div>
          </header>
        )

      case 'skills':
        return hasSkills && (
          <section id="skills" style={{ padding: '80px 10%', background: '#ffffff' }}>
            {sectionHeader('المهارات والتخصصات')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
              {(profile.skills ?? []).filter((s: string) => String(s ?? '').trim()).map((skill: string, idx: number) => (
                <div key={idx} style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 600, color: '#374151' }}>{skill}</span>
                    <span style={{ color: accent, fontWeight: 600 }}>{90 - (idx * 7) % 40}%</span>
                  </div>
                  <div style={{ height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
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
          <section id="experience" style={{ padding: '80px 10%', background: '#f8f6fc' }}>
            {sectionHeader('الخبرات المهنية')}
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
                      border: '3px solid #fff',
                      boxShadow: `0 0 0 2px ${accent}`,
                    }}
                  />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1f2937', marginBottom: '4px' }}>{exp.title}</h3>
                  <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>{exp.company}</p>
                  {exp.period && <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '8px' }}>{exp.period}</p>}
                  {exp.description && <p style={{ color: '#4b5563', lineHeight: 1.8 }}>{exp.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )

      case 'education':
        return education.length > 0 && (
          <section id="education" style={{ padding: '80px 10%', background: '#ffffff' }}>
            {sectionHeader('التعليم')}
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
                      border: '3px solid #fff',
                      boxShadow: `0 0 0 2px ${accent}`,
                    }}
                  />
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1f2937', marginBottom: '4px' }}>{edu.degree}</h3>
                  <p style={{ color: accent, fontWeight: 600, marginBottom: '4px' }}>
                    {edu.institution}
                    {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                  </p>
                  {edu.period && <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>{edu.period}</p>}
                  {edu.description && <p style={{ color: '#4b5563', lineHeight: 1.8 }}>{edu.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )

      case 'about':
        return hasBio && (
          <section id="about-section" style={{ padding: '80px 10%', background: '#f8f6fc' }}>
            {sectionHeader('نبذة عني')}
            <p style={{ color: '#4b5563', lineHeight: 2, fontSize: '1.05rem', maxWidth: 800, margin: '0 auto' }}>
              {profile.bio}
            </p>
          </section>
        )

      case 'projects':
        return hasProjects && (
          <section id="projects" style={{ padding: '80px 10%', background: '#ffffff' }}>
            {sectionHeader('معرض الأعمال')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
              {projects.length > 0
                ? projects.map((p) => (
                    <a
                      key={p.id}
                      href={p.projectLink || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        background: '#f8f6fc',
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
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1f2937', marginBottom: '8px' }}>{p.title}</h3>
                        {p.description && <p style={{ color: '#6b7280', fontSize: '0.9rem', lineHeight: 1.6 }}>{p.description}</p>}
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
                        style={{ background: '#f8f6fc', borderRadius: '16px', overflow: 'hidden', border: `1px solid ${accent}22` }}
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
                          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#1f2937', marginBottom: '8px' }}>{content?.title}</h3>
                          {content?.caption && <p style={{ color: '#6b7280', fontSize: '0.9rem', lineHeight: 1.6 }}>{content.caption}</p>}
                        </div>
                      </div>
                    )
                  })}
            </div>
          </section>
        )

      case 'services':
        return services.length > 0 && (
          <section id="services" style={{ padding: '80px 10%', background: '#f8f6fc' }}>
            {sectionHeader('الخدمات المُقدمة')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
              {services.map((s: any, idx: number) => (
                <div
                  key={s?.id ?? idx}
                  style={{
                    background: '#ffffff',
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
                    {s?.description && <p style={{ color: '#6b7280', lineHeight: 1.8, marginBottom: '20px' }}>{s.description}</p>}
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
          <section id="testimonials" style={{ padding: '80px 10%', background: '#ffffff' }}>
            {sectionHeader('آراء العملاء')}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
              {testimonials.map((t: any, idx: number) => (
                <div key={t?.id ?? idx} style={{ background: '#f8f6fc', borderRadius: '16px', padding: '32px', border: `1px solid ${accent}22` }}>
                  <i className="fas fa-quote-right" style={{ color: accent, fontSize: '1.5rem', marginBottom: '12px' }} />
                  <p style={{ color: '#4b5563', fontStyle: 'italic', marginBottom: '16px' }}>"{t?.body}"</p>
                  <div>
                    <p style={{ fontWeight: 700, color: '#1f2937' }}>{t?.author}</p>
                    {t?.role && <p style={{ color: '#6b7280', fontSize: '0.85rem' }}>{t.role}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )

      case 'contact':
        return (
          <footer id="contact" style={{ background: accent, color: '#fff', textAlign: 'center', padding: '48px 10%' }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>تواصل معي</h2>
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
            <p style={{ marginBottom: '6px' }}>© {new Date().getFullYear()} {displayName} — جميع الحقوق محفوظة</p>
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
    <div dir="rtl" style={{ fontFamily: "'Cairo', sans-serif", background: '#fff', color: '#333' }}>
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
        body { background: #fff; font-family: 'Cairo', sans-serif; }
        @keyframes fillSkill { from { width: 0; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>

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
            {sectionLabel(key)}
          </button>
        ))}
      </nav>

      {visibleSections.map((key) => <Fragment key={key}>{render(key)}</Fragment>)}
    </div>
  )
}
