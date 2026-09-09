/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Moon, Sun, Globe, Mail, Phone, ExternalLink, ArrowRight, Code, Layout, Palette, Database, PenTool, CheckCircle, Briefcase, User as UserIcon } from 'lucide-react'

// Helper to lighten/darken a hex color
function adjustColor(color: string, amount: number) {
  return '#' + color.replace(/^#/, '').replace(/../g, color => ('0'+Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2));
}

export function ClassicTemplate({ profile }: { profile: any }) {
  const appearance = profile.appearance || {}
  const localized = profile.localized || {}
  const contactLinks = profile.contactLinks || []
  
  const defaultLangMode = appearance.defaultLanguage || 'en'
  const defaultColorMode = appearance.colorMode || 'light'

  const [lang, setLang] = useState<'ar' | 'en'>(defaultLangMode === 'ar' ? 'ar' : 'en')
  const [theme, setTheme] = useState<'light' | 'dark'>(defaultColorMode)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    setLang(defaultLangMode === 'ar' ? 'ar' : 'en')
    setTheme(defaultColorMode)
  }, [defaultLangMode, defaultColorMode])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Intersection Observer for animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-in')
            if (entry.target.classList.contains('skill-bar')) {
              const width = entry.target.getAttribute('data-width')
              if (width) (entry.target as HTMLElement).style.width = width
            }
          }
        })
      },
      { threshold: 0.1 }
    )

    document.querySelectorAll('.fade-up, .skill-bar').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  
  const displayName = localized.displayName?.[lang] || profile.displayName || profile.username
  const title = localized.professionalTitle?.[lang] || ''
  const bio = localized.bio?.[lang] || ''
  const sections = profile.pages?.[0]?.sections || []

  // Derived colors
  const primary = appearance.primaryColor || '#60a5fa'
  const primaryLight = adjustColor(primary, 40)
  
  const bgLight = appearance.bgColorLight || '#f9fafb'
  const bgDark = appearance.bgColorDark || '#111827'
  
  const currentBg = theme === 'dark' ? bgDark : bgLight
  const currentText = theme === 'dark' ? '#f3f4f6' : '#1f2937'
  const currentCard = theme === 'dark' ? adjustColor(bgDark, 15) : adjustColor(bgLight, -5)
  const currentBorder = theme === 'dark' ? '#374151' : '#e5e7eb'
  
  const fontFam = appearance.font || 'Inter'
  const fontLink = `https://fonts.googleapis.com/css2?family=${fontFam.replace(' ', '+')}:wght@400;500;600;700&display=swap`

  const style = {
    '--color-primary': primary,
    '--color-primary-light': primaryLight,
    '--color-bg': currentBg,
    '--color-text': currentText,
    '--color-card': currentCard,
    '--color-border': currentBorder,
    fontFamily: `"${fontFam}", system-ui, sans-serif`,
  } as React.CSSProperties

  const visibleSections = sections.filter((s: any) => s.settings?.isVisible)

  const getContactIcon = (label: string) => {
    const l = label.toLowerCase()
    if (l.includes('email') || l.includes('mail')) return <Mail className="h-5 w-5" />
    if (l.includes('whatsapp') || l.includes('phone')) return <Phone className="h-5 w-5" />
    if (l.includes('linkedin')) return <Briefcase className="h-5 w-5" />
    return <Globe className="h-5 w-5" />
  }

  // Dummy stats for the About section as per design requirements
  const stats = [
    { label: lang === 'ar' ? 'مشاريع مكتملة' : 'Projects Completed', value: '50+' },
    { label: lang === 'ar' ? 'سنوات الخبرة' : 'Years Experience', value: '5+' },
    { label: lang === 'ar' ? 'عملاء سعداء' : 'Happy Clients', value: '30+' },
    { label: lang === 'ar' ? 'جوائز' : 'Awards', value: '3' },
  ]

  const renderSection = (section: any, index: number) => {
    const c = section.content || {}
    const sectionBg = index % 2 === 1 ? 'var(--color-bg)' : 'var(--color-card)'

    switch (section.sectionType) {
      case 'about':
        return (
          <section id="about" key={section.id} className="py-[100px]" style={{ backgroundColor: sectionBg }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0">
              <h2 className="text-3xl font-bold mb-12 text-[var(--color-text)] flex items-center gap-3">
                <UserIcon className="text-[var(--color-primary)]" />
                {c.title?.[lang] || (lang === 'ar' ? 'نبذة عني' : 'About Me')}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                <div className="text-[var(--color-text)] opacity-80 leading-relaxed whitespace-pre-wrap text-lg">
                  {c.text?.[lang] || (lang === 'ar' ? 'لا يوجد نص' : 'No about text provided.')}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {stats.map((stat, i) => (
                    <div key={i} className="bg-[var(--color-bg)] rounded-[10px] p-6 text-center border border-[var(--color-border)] hover:-translate-y-1 transition-transform duration-300 shadow-sm">
                      <div className="text-3xl font-bold text-[var(--color-primary)] mb-2">{stat.value}</div>
                      <div className="text-sm text-[var(--color-text)] opacity-70 font-medium">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )
      case 'skills':
        // Generate skill categories dynamically or fall back to generic
        const allSkills = c.skills || []
        const categories = [
          { title: lang === 'ar' ? 'مهارات تقنية' : 'Technical Skills', icon: <Code className="text-[var(--color-primary)]" />, items: allSkills.slice(0, Math.ceil(allSkills.length/2)) },
          { title: lang === 'ar' ? 'مهارات أخرى' : 'Other Skills', icon: <PenTool className="text-[var(--color-primary)]" />, items: allSkills.slice(Math.ceil(allSkills.length/2)) }
        ].filter(cat => cat.items.length > 0)

        if (allSkills.length === 0) categories.push({ title: 'Skills', icon: <CheckCircle className="text-[var(--color-primary)]" />, items: ['HTML', 'CSS', 'JavaScript'] }) // dummy fallback

        return (
          <section id="skills" key={section.id} className="py-[100px]" style={{ backgroundColor: sectionBg }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0">
              <h2 className="text-3xl font-bold mb-12 text-[var(--color-text)] flex items-center gap-3">
                <Layout className="text-[var(--color-primary)]" />
                {c.title?.[lang] || (lang === 'ar' ? 'المهارات' : 'Skills & Expertise')}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {categories.map((cat, i) => (
                  <div key={i} className="rounded-[15px] border border-[var(--color-border)] p-[30px] bg-[var(--color-card)] shadow-sm">
                    <h3 className="text-xl font-bold mb-6 text-[var(--color-text)] flex items-center gap-2">
                      {cat.icon} {cat.title}
                    </h3>
                    <div className="space-y-6">
                      {cat.items.map((skill: string, j: number) => {
                        const randomPercentage = 70 + ((skill.length * 7 + j * 13) % 30) // Deterministic 70-99%
                        return (
                          <div key={j}>
                            <div className="flex justify-between text-sm font-medium text-[var(--color-text)] mb-2">
                              <span>{skill}</span>
                              <span className="opacity-70">{randomPercentage}%</span>
                            </div>
                            <div className="h-2 w-full bg-[var(--color-border)] rounded-full overflow-hidden">
                              <div 
                                className="skill-bar h-full rounded-full w-0 transition-all duration-1000 ease-out" 
                                style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-primary-light))' }}
                                data-width={`${randomPercentage}%`}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )
      case 'services':
        return (
          <section id="services" key={section.id} className="py-[100px]" style={{ backgroundColor: sectionBg }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0">
              <h2 className="text-3xl font-bold mb-12 text-[var(--color-text)] flex items-center gap-3">
                <Database className="text-[var(--color-primary)]" />
                {c.title?.[lang] || (lang === 'ar' ? 'الخدمات' : 'Services')}
              </h2>
              <p className="text-[var(--color-text)] opacity-70">{lang === 'ar' ? 'سيتم إضافة الخدمات قريباً' : 'Services coming soon.'}</p>
            </div>
          </section>
        )
      case 'projects':
        const projects = profile.projectPages || []
        return (
          <section id="projects" key={section.id} className="py-[100px]" style={{ backgroundColor: sectionBg }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0">
              <h2 className="text-3xl font-bold mb-12 text-[var(--color-text)] flex items-center gap-3">
                <Palette className="text-[var(--color-primary)]" />
                {c.title?.[lang] || (lang === 'ar' ? 'المشاريع' : 'Featured Projects')}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                {projects.map((proj: any) => (
                  <div key={proj.id} className="group rounded-[15px] border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 flex flex-col">
                    {proj.coverImage ? (
                      <div className="h-[200px] w-full overflow-hidden bg-[var(--color-bg)] shrink-0">
                        <img src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      </div>
                    ) : (
                      <div className="h-[200px] w-full bg-[var(--color-bg)] flex items-center justify-center border-b border-[var(--color-border)]">
                        <Code className="h-12 w-12 text-[var(--color-border)]" />
                      </div>
                    )}
                    <div className="p-6 flex flex-col flex-1">
                      <h3 className="text-xl font-bold text-[var(--color-text)] mb-3">{proj.title}</h3>
                      {proj.description && <p className="text-[var(--color-text)] opacity-70 text-sm mb-4 line-clamp-3">{proj.description}</p>}
                      
                      {proj.tags && proj.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-6">
                          {proj.tags.map((tag: string, i: number) => (
                            <span key={i} className="text-xs font-medium text-[var(--color-text)] bg-[var(--color-primary)]/10 px-3 py-1 rounded-full hover:-translate-y-0.5 transition-transform">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      
                      <div className="mt-auto flex items-center gap-3 pt-4 border-t border-[var(--color-border)]">
                        {proj.items?.map((item: any, i: number) => (
                          <a 
                            key={i} 
                            href={item.externalUrl || '#'} 
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-semibold flex items-center gap-1 text-[var(--color-primary)] hover:opacity-80 transition-opacity"
                          >
                            <ExternalLink className="h-4 w-4" />
                            {lang === 'ar' ? 'عرض المشروع' : 'View Project'}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
                {projects.length === 0 && (
                  <p className="text-[var(--color-text)] opacity-70 col-span-full">{lang === 'ar' ? 'لا توجد مشاريع مضافة' : 'No projects added yet.'}</p>
                )}
              </div>
            </div>
          </section>
        )
      case 'contact':
        return (
          <section id="contact" key={section.id} className="py-[100px]" style={{ backgroundColor: sectionBg }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0 text-center">
              <h2 className="text-4xl font-bold mb-6 text-[var(--color-text)]">
                {c.title?.[lang] || (lang === 'ar' ? 'تواصل معي' : 'Get In Touch')}
              </h2>
              <p className="text-[var(--color-text)] opacity-70 mb-12 max-w-2xl mx-auto text-lg">
                {lang === 'ar' ? 'مهتم بالعمل معاً؟ تواصل معي لنتحدث عن مشروعك القادم ونبني شيئاً رائعاً.' : 'Interested in working together? Reach out and let\'s discuss your next project.'}
              </p>
              
              <div className="flex flex-wrap justify-center gap-6 mb-12">
                {contactLinks.map((link: any, i: number) => (
                  <a 
                    key={i} 
                    href={link.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="group flex items-center gap-4 p-4 pr-6 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] hover:bg-[var(--color-bg)] hover:-translate-y-1 hover:shadow-md transition-all duration-300"
                  >
                    <div className="h-10 w-10 rounded-full flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-light))' }}>
                      {getContactIcon(link.label)}
                    </div>
                    <div className="text-left" dir="ltr">
                      <div className="text-xs text-[var(--color-text)] opacity-50 uppercase tracking-wider font-semibold">{link.label}</div>
                      <div className="text-sm font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors">{link.url.replace(/^https?:\/\//, '').replace(/^mailto:/, '')}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )
      default:
        return null
    }
  }

  const initial = displayName.substring(0, 2).toUpperCase()

  return (
    <>
      <link rel="stylesheet" href={fontLink} />
      <style dangerouslySetInnerHTML={{__html: `
        html { scroll-behavior: smooth; }
      `}} />
      
      <div className="min-h-screen w-full transition-colors duration-300" style={style}>
        <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] relative" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          
          {/* Navigation Bar */}
          <nav className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${isScrolled ? 'py-3 shadow-sm' : 'py-5'}`} style={{ backgroundColor: 'color-mix(in srgb, var(--color-bg) 85%, transparent)', backdropFilter: 'blur(10px)' }}>
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12 flex items-center justify-between">
              <a href="#" className="text-2xl font-black text-[var(--color-primary)] tracking-tight">
                {initial}
              </a>
              <ul className="hidden md:flex items-center gap-8 font-medium">
                {visibleSections.map((s: any) => {
                  if (s.sectionType === 'hero') return null
                  const label = s.content?.title?.[lang] || s.sectionType
                  return (
                    <li key={s.id}>
                      <a href={`#${s.sectionType}`} className="capitalize text-[var(--color-text)] opacity-80 hover:opacity-100 hover:text-[var(--color-primary)] transition-colors relative group">
                        {label}
                        <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[var(--color-primary)] transition-all duration-300 group-hover:w-full"></span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          {/* Floating controls for visitor (Theme/Lang toggle) */}
          <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-11 w-11 flex items-center justify-center rounded-full bg-[var(--color-card)] border border-[var(--color-border)] shadow-lg hover:scale-110 transition-transform text-[var(--color-text)]"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            
            {defaultLangMode === 'both' && (
              <button 
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                className="h-11 w-11 flex items-center justify-center rounded-full bg-[var(--color-card)] border border-[var(--color-border)] shadow-lg hover:scale-110 transition-transform text-[var(--color-text)] text-xs font-bold uppercase"
                title="Switch language"
              >
                {lang === 'en' ? 'AR' : 'EN'}
              </button>
            )}
          </div>

          <main>
            {/* HERO SECTION */}
            {visibleSections.find((s:any) => s.sectionType === 'hero') && (
              <section 
                id="hero" 
                className="relative flex items-center justify-center min-h-[90vh]"
                style={{ 
                  background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-light))',
                  clipPath: 'polygon(0 0, 100% 0, 100% 85%, 0 100%)',
                  paddingTop: '120px',
                  paddingBottom: '60px'
                }}
              >
                <div className="max-w-[1200px] mx-auto px-6 sm:px-12 flex flex-col items-center text-center z-10 fade-up opacity-0 translate-y-5 transition-all duration-700 ease-out [&.animate-in]:opacity-100 [&.animate-in]:translate-y-0">
                  {profile.avatarUrl && (
                    <div className="w-[200px] h-[200px] rounded-full overflow-hidden border-[5px] border-white shadow-2xl mb-8 hover:scale-105 transition-transform duration-500 bg-white">
                      <img src={profile.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <h1 className="text-[3rem] font-bold text-white mb-4" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
                    {displayName}
                  </h1>
                  <p className="text-[1.4rem] text-white opacity-90 max-w-2xl leading-relaxed mb-10 font-medium">
                    {title || visibleSections.find((s:any) => s.sectionType === 'hero')?.content?.subtitle?.[lang]}
                  </p>
                  <div className="flex flex-wrap justify-center gap-4">
                    <a 
                      href="#projects" 
                      className="px-8 py-4 rounded-[25px] bg-white text-[var(--color-primary)] font-bold hover:-translate-y-[3px] transition-transform shadow-lg"
                    >
                      {lang === 'ar' ? 'شاهد أعمالي' : 'View My Work'}
                    </a>
                    <a 
                      href="#contact" 
                      className="px-8 py-4 rounded-[25px] border-2 border-white text-white font-bold hover:bg-white/10 hover:-translate-y-[3px] transition-all"
                    >
                      {lang === 'ar' ? 'تواصل معي' : 'Contact Me'}
                    </a>
                  </div>
                </div>
              </section>
            )}

            {/* OTHER SECTIONS */}
            {visibleSections.map((s: any, i: number) => {
              if (s.sectionType === 'hero') return null
              return renderSection(s, i)
            })}
          </main>
          
          <footer className="bg-[#0f172a] text-slate-400 py-16">
            <div className="max-w-[1200px] mx-auto px-6 sm:px-12">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
                <div>
                  <h4 className="text-white text-xl font-bold mb-4">{displayName}</h4>
                  <p className="opacity-70 leading-relaxed max-w-sm">{title}</p>
                </div>
                <div>
                  <h4 className="text-white text-lg font-bold mb-4">{lang === 'ar' ? 'روابط سريعة' : 'Quick Links'}</h4>
                  <ul className="space-y-2">
                    {visibleSections.map((s: any) => {
                      if (s.sectionType === 'hero') return null
                      const label = s.content?.title?.[lang] || s.sectionType
                      return (
                        <li key={s.id}>
                          <a href={`#${s.sectionType}`} className="hover:text-white capitalize transition-colors">{label}</a>
                        </li>
                      )
                    })}
                  </ul>
                </div>
                <div>
                  <h4 className="text-white text-lg font-bold mb-4">{lang === 'ar' ? 'تواصل' : 'Connect'}</h4>
                  <div className="flex gap-4">
                    {contactLinks.map((link: any, i: number) => (
                      <a 
                        key={i} 
                        href={link.url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-[var(--color-primary)] hover:text-white hover:-translate-y-1 transition-all"
                      >
                        {getContactIcon(link.label)}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
              <div className="text-center pt-8 border-t border-slate-800 text-sm opacity-60">
                © {new Date().getFullYear()} {displayName}. {lang === 'ar' ? 'تم الإنشاء بواسطة PortfolioHub.' : 'Built with PortfolioHub.'}
              </div>
            </div>
          </footer>
        </div>
      </div>
    </>
  )
}
