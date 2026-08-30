import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { statFaClass } from '@/lib/statIcons'
import { normalizeContactUrl } from '@/lib/contact'
import { ProjectCard } from '@/components/profile/ProjectCard'
import type { ProjectItem } from '@/lib/portfolio'
import type { ReactNode } from 'react'
import { PasswordGate } from './PasswordGate'

export const dynamic = 'force-dynamic'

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

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const cleanUsername = (username || '').toLowerCase().trim()

  const profileRow = await prisma.userProfile.findUnique({
    where: { username: cleanUsername },
    include: {
      user: {
        select: {
          id: true,
          subscriptions: {
            where: { status: 'active', deletedAt: null },
            include: { plan: true },
            orderBy: { startedAt: 'desc' },
            take: 1,
          },
        },
      },
      portfolioItems: {
        orderBy: { sortOrder: 'asc' },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              caption: true,
              mediaUrls: true,
              platform: true,
              deletedAt: true,
            },
          },
        },
      },
      testimonials: { orderBy: { sortOrder: 'asc' } },
      services: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!profileRow) {
    return notFound()
  }

  const appearance = (profileRow.appearance as Record<string, any>) || {}
  const isPublic = appearance.isPublic !== false

  if (!isPublic) {
    return notFound()
  }

  // Check Pro plan status
  const activeSub = profileRow.user?.subscriptions?.[0]
  const isPro = activeSub?.plan?.name?.toLowerCase() === 'pro'

  // Check password protection
  const passwordHash = appearance.passwordHash as string | undefined
  if (passwordHash) {
    const cookieStore = await cookies()
    const unlocked = cookieStore.get(`portfolio_unlocked_${cleanUsername}`)?.value === '1'
    if (!unlocked) {
      return <PasswordGate username={cleanUsername} accentColor={appearance.accent || '#38bdf8'} />
    }
  }

  const accentColor = appearance.accent || '#38bdf8'
  const hideBadge = appearance.hideBadge === true && isPro
  const displayName = profileRow.displayName || profileRow.username
  const initials = getInitials(profileRow.displayName, profileRow.username)
  const contactLinks = (profileRow.contactLinks as Array<{ label: string; url: string }>) || []
  const safeContacts = contactLinks
    .map((c) => ({ ...c, url: normalizeContactUrl(c) }))
    .filter((c) => c.url)
  const hasContact = safeContacts.length > 0
  const contactEmail = (safeContacts.find((c) => (c.label || '').toLowerCase().includes('email'))?.url || '')
    .replace(/^mailto:/i, '')
    .trim()
  const skills = profileRow.skills || []
  // Render only references whose content still exists and is not soft-deleted.
  const portfolioItems = (profileRow.portfolioItems || []).filter(
    (item: any) => item.content && item.content.deletedAt == null,
  )

  const realProjects: ProjectItem[] = ((profileRow.projects as Array<Record<string, unknown>>) || [])
    .filter((p) => p && typeof p === 'object')
    .map((p) => ({
      id: String(p.id ?? ''),
      title: String(p.title ?? ''),
      imageUrl: p.imageUrl ? String(p.imageUrl) : null,
      description: String(p.description ?? ''),
      projectLink: String(p.projectLink ?? ''),
      tags: Array.isArray(p.tags) ? (p.tags as unknown[]).map((t) => String(t)) : [],
    }))
  const testimonials = profileRow.testimonials || []
  const services = profileRow.services || []

  const professionalTitle = profileRow.professionalTitle || null
  const location = profileRow.location || null
  const realExperience = (profileRow.experience as Array<{
    id?: string
    jobTitle?: string
    company?: string
    location?: string
    startDate?: string
    endDate?: string
    current?: boolean
    description?: string
  }>) || []
  const realEducation = (profileRow.education as Array<{
    id?: string
    degree?: string
    institution?: string
    fieldOfStudy?: string
    location?: string
    startDate?: string
    endDate?: string
    current?: boolean
    description?: string
  }>) || []

  const stats: Array<{ number: string; label: string; icon?: string }> =
  appearance.stats && appearance.stats.length > 0 ? appearance.stats : []

  const hasBio = Boolean(profileRow.bio)
  const hasStats = stats.length > 0
  const hasSkills = (profileRow.skills ?? []).some((s: string) => String(s ?? '').trim())
  const hasProjects = realProjects.length > 0 || portfolioItems.length > 0

  const experiences: Array<{ title: string; company: string; location: string; period: string; description: string }> =
    realExperience.length > 0
      ? realExperience.map((e) => ({
          title: e.jobTitle || '',
          company: e.company || '',
          location: e.location || '',
          period: [e.startDate, e.current ? 'حالياً' : e.endDate].filter(Boolean).join(' - '),
          description: e.description || '',
        }))
      : appearance.experiences && appearance.experiences.length > 0
        ? appearance.experiences
        : []

  const DEFAULT_SECTION_ORDER = [
    'hero',
    'about',
    'skills',
    'projects',
    'experience',
    'education',
    'testimonials',
    'services',
    'contact',
  ]

  const savedSections = Array.isArray(appearance.sections)
    ? (appearance.sections as Array<{ key?: unknown; visible?: unknown }>)
        .filter(
          (s) =>
            !!s && typeof s === 'object' && typeof s.key === 'string' && s.visible === true,
        )
        .map((s) => s.key as string)
    : null

  const visibleSections: string[] = savedSections
    ? [
        'hero',
        ...savedSections.filter((k) => k !== 'hero' && k !== 'contact'),
        'contact',
        ...(testimonials.length > 0 && !savedSections.includes('testimonials') ? ['testimonials'] : []),
        ...(services.length > 0 && !savedSections.includes('services') ? ['services'] : []),
      ]
    : DEFAULT_SECTION_ORDER

  const renderSection = (key: string): ReactNode => {
    switch (key) {
      case 'hero':
        return (
          <header id="about">
            <div className="container">
              <div className="profile-img-container">
                {profileRow.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profileRow.avatarUrl}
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
               {profileRow.bio && <p>{profileRow.bio}</p>}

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
        return (hasBio || hasStats) && (
          <section className="section">
            <div className="container">
              <div className="section-header">
                <h2>About Me / أرقام وإنجازات</h2>
              </div>
              <div className="about-grid">
                {hasBio && (
                  <div>
                    <p className="text-lg text-gray-200 leading-relaxed mb-4">{profileRow.bio}</p>
                  </div>
                )}
                {hasStats && (
                  <div className="stats-grid">
                    {stats.map((st, idx) => (
                      <div key={idx} className="stat-card">
                        <i className={`${statFaClass(st.icon)} mb-2 text-2xl`} style={{ color: accentColor }}></i>
                        <div className="stat-number">{st.number}</div>
                        <div className="stat-label">{st.label}</div>
                      </div>
                    ))}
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
                    <ProjectCard key={p.id} project={p} variant="public" />
                  ))}
                </div>
              ) : (
                <div className="projects-grid">
                  {portfolioItems.map((item: any) => {
                    const content = item.content
                    const mediaUrl = content?.mediaUrls?.[0]
                    const platformIcon = getPlatformIconClass(content?.platform)

                    return (
                      <div key={item.id} className="project-card">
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
                {testimonials.map((t: any) => (
                  <div key={t.id} className="project-card p-6">
                    <i
                      className="fas fa-quote-left mb-4 text-2xl"
                      style={{ color: accentColor }}
                    ></i>
                    <p className="mb-4 text-sm text-gray-200 leading-relaxed italic">
                      "{t.body}"
                    </p>
                    <div>
                      <h4 className="font-bold text-gray-100">{t.author}</h4>
                      {t.role && (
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
                {services.map((s: any) => (
                  <div key={s.id} className="project-card p-6 flex flex-col justify-between">
                    <div>
                      <h3 className="mb-3 text-xl font-bold" style={{ color: accentColor }}>
                        {s.title}
                      </h3>
                      {s.description && (
                        <p className="mb-6 text-sm text-gray-300 leading-relaxed">
                          {s.description}
                        </p>
                      )}
                    </div>

                    {s.price && (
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
      {/* CDN Fonts & Icons */}
      <link
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&family=Cairo:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
      />

      {/* Dynamic CSS Variables & Template Styles */}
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

        /* Navigation */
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

        /* Header Section */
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

        /* Section Rules */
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

        /* About & Stats Section (Matches Screenshots 2 & 3) */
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

        /* Experience Section (Matches Screenshot 5) */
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

        /* Skills Section */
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

        /* Projects / Portfolio Section */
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

        /* Footer & Social Links */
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

      {/* Navigation */}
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

      {visibleSections.map((key) => renderSection(key))}


      {/* Script for Smooth Scroll */}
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
