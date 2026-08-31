import { Fragment, type ReactNode } from 'react'
import type { TemplateProps } from './types'
import { normalizeContactUrl } from '@/lib/contact'

interface ProjectLike {
  id: string
  title: string
  imageUrl: string | null
  description: string
  projectLink: string
  tags: string[]
}

interface ExperienceLike {
  title: string
  company: string
  location: string
  period: string
  description: string
}

interface EducationLike {
  degree: string
  institution: string
  fieldOfStudy?: string
  location?: string
  startDate?: string
  endDate?: string
  current?: boolean
  description?: string
}

type RawExp = Record<string, unknown>

interface PortfolioContentItem {
  id?: string
  content?: {
    title?: string
    caption?: string
    mediaUrls?: string[]
    platform?: string
  }
}

interface TestimonialData {
  id?: string
  author?: string
  role?: string
  body?: string
}

interface ServiceData {
  id?: string
  title?: string
  description?: string
  price?: string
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

export default function ClassicDarkTemplate({
  profile,
  appearance,
  isPro,
  visibleSections,
}: TemplateProps) {
  const accentColor = appearance.accentColor || '#38bdf8'
  const displayName = profile.displayName || profile.username
  const initials = getInitials(profile.displayName, profile.username)
  const hideBadge = appearance.hideBadge === true && isPro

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

  const skills = profile.skills || []
  const portfolioItems = (Array.isArray(profile.portfolioItems) ? profile.portfolioItems : []) as PortfolioContentItem[]

  const realProjects: ProjectLike[] = (Array.isArray(profile.projects) ? profile.projects : [])
    .filter((p) => p && typeof p === 'object')
    .map((p) => {
      const raw = p as Record<string, unknown>
      return {
        id: String(raw.id ?? ''),
        title: String(raw.title ?? ''),
        imageUrl: raw.imageUrl ? String(raw.imageUrl) : null,
        description: String(raw.description ?? ''),
        projectLink: String(raw.projectLink ?? ''),
        tags: Array.isArray(raw.tags) ? (raw.tags as unknown[]).map((t) => String(t)) : [],
      }
    })

  const testimonials = (Array.isArray(profile.testimonials) ? profile.testimonials : []) as TestimonialData[]
  const services = (Array.isArray(profile.services) ? profile.services : []) as ServiceData[]

  const professionalTitle = profile.professionalTitle || null
  const location = profile.location || null

  const rawExperience: RawExp[] = Array.isArray(profile.experience)
    ? (profile.experience as unknown[]).filter((e) => e && typeof e === 'object') as RawExp[]
    : []
  const rawEducation: RawExp[] = Array.isArray(profile.education)
    ? (profile.education as unknown[]).filter((e) => e && typeof e === 'object') as RawExp[]
    : []

  const experiences: ExperienceLike[] =
    rawExperience.length > 0
      ? rawExperience.map((e) => ({
          title: String(e.jobTitle ?? ''),
          company: String(e.company ?? ''),
          location: String(e.location ?? ''),
          period: [e.startDate, e.current ? 'حالياً' : e.endDate].filter(Boolean).join(' - '),
          description: String(e.description ?? ''),
        }))
      : (Array.isArray(profile.experience) ? profile.experience : []) as unknown as ExperienceLike[]

  const realEducation: EducationLike[] = rawEducation.map((e) => ({
    degree: String(e.degree ?? ''),
    institution: String(e.institution ?? ''),
    fieldOfStudy: String(e.fieldOfStudy ?? ''),
    location: String(e.location ?? ''),
    startDate: String(e.startDate ?? ''),
    endDate: String(e.endDate ?? ''),
    current: Boolean(e.current ?? false),
    description: String(e.description ?? ''),
  }))

  const hasBio = Boolean(profile.bio)
  const hasSkills = (profile.skills ?? []).some((s: string) => String(s ?? '').trim())
  const hasProjects = realProjects.length > 0 || portfolioItems.length > 0

  const renderSection = (key: string): ReactNode => {
    switch (key) {
      case 'hero':
        return (
          <header id="about">
            <div className="container">
              <div className="profile-img-container">
                {profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatarUrl}
                    alt={displayName}
                    className="profile-img"
                  />
                ) : (
                  <div
                    className="profile-img flex items-center justify-center text-5xl font-bold text-white mx-auto"
                    style={{ backgroundColor: accentColor }}
                  >
                    {initials}
                  </div>
                )}
              </div>
               <h1>{displayName}</h1>
               {professionalTitle && (
                 <p className="text-xl font-medium" style={{ color: 'rgba(255,255,255,0.95)' }}>
                   {professionalTitle}
                 </p>
               )}
               {location && (
                 <p className="mt-1 flex items-center justify-center gap-1.5 text-sm" style={{ color: 'rgba(255,255,255,0.8)' }}>
                   <i className="fas fa-map-marker-alt"></i>
                   {location}
                 </p>
               )}
               {profile.bio && <p>{profile.bio}</p>}

              <div className="cta-buttons">
                {hasProjects && (
                  <a href="#projects" className="cta-btn primary-btn">
                    شوف أعمالي
                  </a>
                )}
                {contactEmail && (
                  <a href={`mailto:${contactEmail}`} className="cta-btn secondary-btn">
                    تواصل معي
                  </a>
                )}
              </div>
            </div>
          </header>
        )

      case 'about':
        return hasBio && (
          <section className="section">
            <div className="container">
              <div className="section-header">
                <h2>About Me / أرقام وإنجازات</h2>
              </div>
              <div className="about-grid">
                {hasBio && (
                  <div>
                    <p className="text-lg text-gray-200 leading-relaxed mb-4">{profile.bio}</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )

      case 'experience':
        return experiences.length > 0 && (
          <section id="experience" className="section">
            <div className="container">
              <div className="section-header">
                <h2>الخبرة المهنية (Professional Experience)</h2>
              </div>
              <div className="experience-grid">
                {experiences.map((exp, idx) => (
                  <div key={idx} className="experience-card">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                        <i className="fas fa-briefcase text-xs" style={{ color: accentColor }}></i>
                        {exp.title}
                      </h3>
                      <p className="text-sm font-semibold mb-2" style={{ color: accentColor }}>
                        {exp.company}
                      </p>
                      {(exp.location || exp.period) && (
                        <p className="text-xs text-gray-400 mb-3">
                          {[exp.location, exp.period].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {exp.description && (
                        <p className="text-sm text-gray-300 leading-relaxed">{exp.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'education':
        return realEducation.length > 0 && (
          <section id="education" className="section">
            <div className="container">
              <div className="section-header">
                <h2>التعليم (Education)</h2>
              </div>
              <div className="experience-grid">
                {realEducation.map((edu, idx) => (
                  <div key={idx} className="experience-card">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                        <i className="fas fa-graduation-cap text-xs" style={{ color: accentColor }}></i>
                        {edu.degree}
                      </h3>
                      <p className="text-sm font-semibold mb-2" style={{ color: accentColor }}>
                        {edu.institution}
                        {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                      </p>
                      {edu.location && (
                        <p className="text-xs text-gray-400 mb-1">{edu.location}</p>
                      )}
                      {(edu.startDate || edu.endDate || edu.current) && (
                        <p className="text-xs text-gray-400 mb-3">
                          {[edu.startDate, edu.current ? 'حالياً' : edu.endDate].filter(Boolean).join(' - ')}
                        </p>
                      )}
                      {edu.description && (
                        <p className="text-sm text-gray-300 leading-relaxed">{edu.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'skills':
        return hasSkills && (
          <section id="skills" className="section">
            <div className="container">
              <div className="section-header">
                <h2>المهارات والتخصصات</h2>
              </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {skills
                    .filter((skill: string) => skill.trim())
                    .map((skill: string, index: number) => (
                      <span key={index} className="project-tag" style={{ textAlign: 'center' }}>
                        {skill}
                      </span>
                    ))}
                </div>
            </div>
          </section>
        )

      case 'projects':
        return hasProjects && (
          <section id="projects" className="section">
            <div className="container">
              <div className="section-header">
                <h2>معرض الأعمال</h2>
              </div>

              {realProjects.length > 0 ? (
                <div className="projects-grid">
                  {realProjects.map((p) => (
                    <a key={p.id} href={p.projectLink || '#'} target="_blank" rel="noopener noreferrer" className="project-card block">
                      <div className="project-image-container">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.imageUrl}
                            alt={p.title || 'عمل'}
                            className="project-image"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center text-4xl text-white/80"
                            style={{ backgroundColor: accentColor }}
                          >
                            <i className="fas fa-folder-open"></i>
                          </div>
                        )}
                      </div>
                      <div className="project-content">
                        <h3 className="project-title">{p.title}</h3>
                        {p.description && (
                          <p className="project-description text-sm line-clamp-2">{p.description}</p>
                        )}
                        {p.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {p.tags.map((tag) => (
                              <span key={tag} className="project-tag">{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="projects-grid">
                  {portfolioItems.map((item, idx: number) => {
                    const content = item?.content
                    const mediaUrl = content?.mediaUrls?.[0]
                    const platformIcon = getPlatformIconClass(content?.platform)

                    return (
                      <div key={item?.id ?? idx} className="project-card">
                        <div className="project-image-container">
                          {mediaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={mediaUrl}
                              alt={content?.title || 'عمل'}
                              className="project-image"
                            />
                          ) : (
                            <div
                              className="flex h-full w-full items-center justify-center text-4xl text-white/80"
                              style={{ backgroundColor: accentColor }}
                            >
                              <i className={platformIcon}></i>
                            </div>
                          )}
                        </div>

                        <div className="project-content">
                          <h3 className="project-title">
                            <i className={platformIcon}></i>
                            {content?.title}
                          </h3>

                          {content?.caption && (
                            <p className="project-description text-sm line-clamp-2">
                              {content.caption}
                            </p>
                          )}

                          {content?.platform && (
                            <span className="project-tag">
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
          <section id="testimonials" className="section">
            <div className="container">
              <div className="section-header">
                <h2>آراء العملاء والتوصيات</h2>
              </div>
              <div className="projects-grid">
                {testimonials.map((t, idx: number) => (
                  <div key={t?.id ?? idx} className="project-card p-6">
                    <i
                      className="fas fa-quote-left mb-4 text-2xl"
                      style={{ color: accentColor }}
                    ></i>
                    <p className="mb-4 text-sm text-gray-200 leading-relaxed italic">
                      {'"' + (t?.body ?? '') + '"'}
                    </p>
                    <div>
                      <h4 className="font-bold text-gray-100">{t?.author}</h4>
                      {t?.role && (
                        <p className="text-xs text-gray-400">{t.role}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'services':
        return services.length > 0 && (
          <section id="services" className="section">
            <div className="container">
              <div className="section-header">
                <h2>الخدمات المُقدمة</h2>
              </div>
              <div className="projects-grid">
                {services.map((s, idx: number) => (
                  <div key={s?.id ?? idx} className="project-card p-6 flex flex-col justify-between">
                    <div>
                      <h3 className="mb-3 text-xl font-bold" style={{ color: accentColor }}>
                        {s?.title}
                      </h3>
                      {s?.description && (
                        <p className="mb-6 text-sm text-gray-300 leading-relaxed">
                          {s.description}
                        </p>
                      )}
                    </div>

                    {s?.price && (
                      <div>
                        <span className="project-tag font-bold">
                          {s.price}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )

      case 'contact':
        return (
          <footer id="footer">
            <div className="container">
              <div className="section-header" style={{ marginBottom: '40px' }}>
                <h2>تواصل معي</h2>
              </div>

              {hasContact && (
                <div className="social-links">
                  {safeContacts.map((link: { label: string; url: string }, idx: number) => {
                    const iconClass = getContactIconClass(link.label)
                    const isMailto = link.url.startsWith('mailto:')
                    return (
                      <a
                        key={idx}
                        href={link.url}
                        title={link.label}
                        className="social-link"
                        {...(isMailto ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                      >
                        <i className={iconClass}></i>
                      </a>
                    )
                  })}
                </div>
              )}

              <div className="footer-bottom">
                <p className="mb-2">
                  © {new Date().getFullYear()} {displayName}. All Rights Reserved.
                </p>

                {!hideBadge && (
                  <a
                    href="/"
                    className="text-xs transition-colors hover:underline"
                    style={{ color: 'var(--border-color)' }}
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

  return (
    <div dir="rtl" className="min-h-screen bg-[#111827] text-[#e5e7eb] font-sans antialiased">
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Cairo:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
      />

      <style>{`
        :root {
          --primary-color: #60a5fa;
          --secondary-color: #93c5fd;
          --accent-color: ${accentColor};
          --dark-color: #111827;
          --light-color: #1f2937;
          --text-color: #e5e7eb;
          --card-bg: #374151;
          --nav-bg: rgba(17, 24, 39, 0.95);
          --border-color: #4b5563;
        }

        html {
          scroll-behavior: smooth;
          font-family: 'Cairo', 'Poppins', sans-serif;
        }

        body {
          line-height: 1.6;
          color: var(--text-color);
          background-color: var(--dark-color);
        }

        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 20px;
        }

        nav {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          background-color: var(--nav-bg);
          padding: 1rem 0;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
          z-index: 1000;
          backdrop-filter: blur(10px);
        }

        .nav-container {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .logo {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--accent-color);
          text-decoration: none;
        }

        .nav-links {
          display: flex;
          gap: 2rem;
          list-style: none;
        }

        .nav-links a {
          text-decoration: none;
          color: var(--text-color);
          font-weight: 500;
          transition: color 0.3s ease;
          position: relative;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .nav-links a::after {
          content: '';
          position: absolute;
          bottom: -5px;
          left: 0;
          width: 0;
          height: 2px;
          background-color: var(--primary-color);
          transition: width 0.3s ease;
        }

        .nav-links a:hover::after {
          width: 100%;
        }

        .nav-links i {
          font-size: 1.1rem;
          color: var(--accent-color);
        }

        .nav-links a:hover i {
          transform: translateY(-2px);
          transition: transform 0.3s ease;
        }

        header {
          background: linear-gradient(135deg, ${accentColor}, #60a5fa);
          color: white;
          padding: 120px 0 70px;
          text-align: center;
          clip-path: polygon(0 0, 100% 0, 100% 85%, 0 100%);
        }

        .profile-img-container {
          position: relative;
          display: inline-block;
          margin-bottom: 20px;
        }

        .profile-img {
          width: 200px;
          height: 200px;
          border-radius: 50%;
          object-fit: cover;
          object-position: center top;
          margin-bottom: 20px;
          border: 5px solid white;
          box-shadow: 0 0 20px rgba(0, 0, 0, 0.2);
          transition: transform 0.3s ease;
          filter: brightness(1.1) contrast(1.1);
        }

        .profile-img:hover {
          transform: scale(1.05);
        }

        header h1 {
          font-size: 3rem;
          margin-bottom: 10px;
          text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
        }

        header p {
          font-size: 1.4rem;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 30px;
        }

        .cta-buttons {
          display: flex;
          gap: 20px;
          justify-content: center;
          margin-top: 30px;
        }

        .cta-btn {
          padding: 12px 30px;
          border-radius: 25px;
          text-decoration: none;
          font-weight: 500;
          transition: all 0.3s ease;
        }

        .primary-btn {
          background-color: var(--accent-color);
          color: var(--dark-color);
        }

        .secondary-btn {
          border: 2px solid white;
          color: white;
        }

        .cta-btn:hover {
          transform: translateY(-3px);
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
        }

        .primary-btn:hover {
          background-color: var(--secondary-color);
        }

        .secondary-btn:hover {
          background-color: var(--accent-color);
          border-color: var(--accent-color);
        }

        .section {
          padding: 90px 0;
          background-color: var(--dark-color);
        }

        .section:nth-child(even) {
          background-color: var(--light-color);
        }

        .section-header {
          text-align: center;
          margin-bottom: 50px;
        }

        .section h2 {
          font-size: 2.5rem;
          color: var(--text-color);
          margin-bottom: 20px;
          position: relative;
          display: inline-block;
        }

        .section h2::after {
          content: '';
          position: absolute;
          bottom: -10px;
          left: 50%;
          transform: translateX(-50%);
          width: 50px;
          height: 3px;
          background-color: var(--accent-color);
        }

        .about-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          align-items: center;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .stat-card {
          background-color: var(--card-bg);
          padding: 25px 20px;
          border-radius: 15px;
          text-align: center;
          border: 1px solid var(--border-color);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          transition: transform 0.3s ease;
        }

        .stat-card:hover {
          transform: translateY(-5px);
        }

        .stat-number {
          font-size: 2.5rem;
          font-weight: 800;
          color: var(--accent-color);
          margin-bottom: 5px;
        }

        .stat-label {
          font-size: 0.9rem;
          color: var(--text-color);
          font-weight: 500;
        }

        .experience-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 24px;
        }

        .experience-card {
          background-color: var(--card-bg);
          border-radius: 15px;
          padding: 25px;
          border: 1px solid var(--border-color);
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.08);
          transition: transform 0.3s ease;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .experience-card:hover {
          transform: translateY(-6px);
        }

        .skills-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 30px;
        }

        .skill-category {
          background-color: var(--card-bg);
          padding: 30px;
          border-radius: 15px;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.05);
          border: 1px solid var(--border-color);
        }

        .skill-category h3 {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 25px;
          color: var(--accent-color);
        }

        .skill-item {
          margin-bottom: 15px;
        }

        .skill-info {
          display: flex;
          justify-content: space-between;
          margin-bottom: 5px;
        }

        .skill-bar {
          height: 8px;
          background-color: var(--border-color);
          border-radius: 4px;
          overflow: hidden;
        }

        .skill-progress {
          height: 100%;
          background: linear-gradient(90deg, var(--accent-color), var(--secondary-color));
          border-radius: 4px;
          transition: width 1s ease;
        }

        .projects-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 30px;
          padding: 20px 0;
        }

        .project-card {
          background-color: var(--card-bg);
          border-radius: 15px;
          overflow: hidden;
          box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
          transition: transform 0.3s ease;
          border: 1px solid var(--border-color);
        }

        .project-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
        }

        .project-image-container {
          height: 200px;
          overflow: hidden;
          display: flex;
          justify-content: center;
          align-items: center;
          background-color: #000;
        }

        .project-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .project-card:hover .project-image {
          transform: scale(1.05);
        }

        .project-content {
          padding: 20px;
        }

        .project-title {
          font-size: 1.4rem;
          color: var(--text-color);
          margin-bottom: 15px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .project-title i {
          color: var(--accent-color);
        }

        .project-description {
          color: var(--text-color);
          margin-bottom: 20px;
          line-height: 1.6;
        }

        .project-tag {
          background-color: var(--accent-color);
          color: var(--dark-color);
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.85rem;
          transition: all 0.3s ease;
          display: inline-block;
        }

        footer {
          background-color: var(--light-color);
          color: white;
          padding: 50px 0 20px;
          border-top: 1px solid var(--border-color);
        }

        .social-links {
          display: flex;
          gap: 15px;
          justify-content: center;
          margin-bottom: 30px;
        }

        .social-link {
          width: 44px;
          height: 44px;
          background-color: var(--card-bg);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-color);
          text-decoration: none;
          transition: all 0.3s ease;
          font-size: 1.2rem;
        }

        .social-link:hover {
          background-color: var(--accent-color);
          color: var(--dark-color);
          transform: translateY(-3px);
        }

        .footer-bottom {
          text-align: center;
          padding-top: 20px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }

        @media (max-width: 768px) {
          .nav-links {
            display: none;
          }
          header h1 {
            font-size: 2rem;
          }
          .profile-img {
            width: 150px;
            height: 150px;
          }
          .about-grid {
            grid-template-columns: 1fr;
          }
          .projects-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <nav>
        <div className="container nav-container">
          <a href="#about" className="logo">
            {initials}
          </a>
          <ul className="nav-links">
            <li>
              <a href="#about">
                <i className="fas fa-user"></i>
                نبذة
              </a>
            </li>
            {experiences.length > 0 && (
              <li>
                <a href="#experience">
                  <i className="fas fa-briefcase"></i>
                  الخبرة
                </a>
              </li>
            )}
            {realEducation.length > 0 && (
              <li>
                <a href="#education">
                  <i className="fas fa-graduation-cap"></i>
                  التعليم
                </a>
              </li>
            )}
            {hasSkills && (
              <li>
                <a href="#skills">
                  <i className="fas fa-code"></i>
                  المهارات
                </a>
              </li>
            )}
            {hasProjects && (
              <li>
                <a href="#projects">
                  <i className="fas fa-folder-open"></i>
                  الأعمال
                </a>
              </li>
            )}
            {testimonials.length > 0 && (
              <li>
                <a href="#testimonials">
                  <i className="fas fa-quote-left"></i>
                  التوصيات
                </a>
              </li>
            )}
            {services.length > 0 && (
              <li>
                <a href="#services">
                  <i className="fas fa-concierge-bell"></i>
                  الخدمات
                </a>
              </li>
            )}
            {hasContact && (
              <li>
                <a href="#footer">
                  <i className="fas fa-envelope"></i>
                  التواصل
                </a>
              </li>
            )}
          </ul>
        </div>
      </nav>

      {visibleSections.map((key) => <Fragment key={key}>{renderSection(key)}</Fragment>)}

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
