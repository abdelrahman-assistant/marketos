import Link from 'next/link'
import {
  MapPin,
  Briefcase,
  GraduationCap,
  FolderOpen,
  ExternalLink,
  Mail,
  AtSign,
  Globe,
  Link2,
  Send,
} from 'lucide-react'
import type { ProfileFormState } from './types'
import { SOCIAL_FIELDS, EMAIL_LABEL, getSocialLink } from './social'
import { normalizeContactUrl } from '@/lib/contact'
import { statLucide } from './stats'
import { ProjectCard } from '../ProjectCard'
import { SafeImage } from './SafeImage'
import { pickLString, pickLStringArray } from './i18n'
import type { Lang } from './i18n'

function contactLucide(label: string) {
  const l = label.trim().toLowerCase()
  switch (l) {
    case 'email':
      return Mail
    case 'website':
      return Globe
    case 'linkedin':
    case 'facebook':
    case 'instagram':
    case 'tiktok':
    case 'twitter':
    case 'x':
    case 'github':
      return AtSign
    default:
      return Link2
  }
}

export function ProfilePreview({
  state,
  device,
  lang = 'ar',
}: {
  state: ProfileFormState
  device: 'desktop' | 'tablet' | 'mobile'
  lang?: Lang
}) {
  const isMobile = device === 'mobile'
  const isEn = lang === 'en'
  const displayName = pickLString(lang, state.displayName)
  const professionalTitle = pickLString(lang, state.professionalTitle)
  const location = pickLString(lang, state.location)
  const bio = pickLString(lang, state.bio)
  const skills = pickLStringArray(lang, state.skills)
  const initials = (displayName || state.username || '?')
    .trim()
    .split(/\s+/)
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="flex h-full w-full justify-center overflow-y-auto">
      <div
        className={`w-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-md)] ${
          isMobile ? 'mx-auto max-w-[390px]' : device === 'tablet' ? 'mx-auto max-w-[768px]' : 'max-w-full'
        }`}
      >
        {/* Cover */}
        <div className="relative h-28 w-full bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-hover)] sm:h-32">
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px)] [background-size:18px_18px]" />
        </div>

        <div className="px-5 pb-6">
          {/* Avatar + name */}
          <div className="-mt-10 flex items-end gap-3">
            <div className="relative h-20 w-20">
              <SafeImage
                src={state.avatarUrl}
                alt={displayName}
                className="h-20 w-20 rounded-full border-4 border-[var(--color-surface)] object-cover shadow-sm"
                fallback={
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[var(--color-surface)] bg-[var(--color-surface-secondary)] text-2xl font-bold text-[var(--color-text-secondary)] shadow-sm">
                    {initials}
                  </div>
                }
              />
            </div>
          </div>

          <div className="mt-3">
            <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
              {displayName || (isEn ? 'Your full name' : 'اسمك الكامل')}
            </h3>
            {professionalTitle && (
              <p className="text-sm font-medium text-[var(--color-primary)]">{professionalTitle}</p>
            )}
            {location && (
              <p className="mt-1 flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                <MapPin className="h-3.5 w-3.5" />
                {location}
              </p>
            )}
          </div>

          {bio && (
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">{bio}</p>
          )}

          <HeroSocials state={state} lang={lang} />

          {/* About + Stats */}
          {(() => {
            const stats = state.appearance?.stats ?? []
            if (!bio && stats.length === 0) return null
            return (
              <div className="mt-5">
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {isEn ? 'About Me' : 'نبذة عني'}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {bio || (isEn ? 'Write a short bio about yourself here...' : 'اكتب نبذة تعريفية عنك هنا...')}
                    </p>
                  </div>
                  {stats.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                        {isEn ? 'Stats' : 'الإحصائيات'}
                      </p>
                      <div className="space-y-2">
                        {stats.map((st, i) => {
                          const Icon = statLucide(st.icon)
                          return (
                            <div
                              key={i}
                              className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2"
                            >
                              <Icon className="h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[var(--color-primary)]">{st.number}</p>
                                <p className="truncate text-xs text-[var(--color-text-muted)]">{st.label}</p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })()}

          {/* Projects */}
          {state.projects.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <FolderOpen className="h-3.5 w-3.5" />
                {isEn ? 'Projects' : 'المشاريع'}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {state.projects.map((p) => (
                  <ProjectCard key={p.id} project={p} variant="app" lang={lang} />
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {skills.filter((s) => s.trim()).length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                {isEn ? 'Skills' : 'المهارات'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {skills
                  .filter((s) => s.trim())
                  .map((s, i) => (
                    <span
                      key={`${s}-${i}`}
                      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-center text-xs font-medium text-[var(--color-text-primary)]"
                    >
                      {s}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {/* Experience */}
          {state.experience.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Briefcase className="h-3.5 w-3.5" />
                {isEn ? 'Experience' : 'الخبرات'}
              </p>
              <div className="space-y-3">
                {state.experience.map((exp) => {
                  const jobTitle = pickLString(lang, exp.jobTitle)
                  const company = pickLString(lang, exp.company)
                  const expLocation = pickLString(lang, exp.location)
                  const description = pickLString(lang, exp.description)
                  return (
                    <div key={exp.id} className="border-r-2 border-[var(--color-border)] pr-3">
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {jobTitle || (isEn ? 'Job title' : 'المسمى الوظيفي')}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {company}
                        {company && (expLocation || exp.startDate || exp.endDate || exp.current) ? ' · ' : ''}
                        {expLocation && (
                          <>
                            {expLocation}
                            {(exp.startDate || exp.endDate || exp.current) ? ' · ' : ''}
                          </>
                        )}
                        {[exp.startDate, exp.current ? (isEn ? 'Present' : 'حالياً') : exp.endDate].filter(Boolean).join(' - ')}
                      </p>
                      {description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-muted)]">{description}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Education */}
          {state.education.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <GraduationCap className="h-3.5 w-3.5" />
                {isEn ? 'Education' : 'التعليم'}
              </p>
              <div className="space-y-3">
                {state.education.map((edu) => {
                  const degree = pickLString(lang, edu.degree)
                  const institution = pickLString(lang, edu.institution)
                  const fieldOfStudy = pickLString(lang, edu.fieldOfStudy)
                  const eduLocation = pickLString(lang, edu.location)
                  const description = pickLString(lang, edu.description)
                  return (
                    <div key={edu.id} className="border-r-2 border-[var(--color-border)] pr-3">
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {degree || (isEn ? 'Degree' : 'الدرجة العلمية')}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {institution}
                        {institution && fieldOfStudy ? ' · ' : ''}
                        {fieldOfStudy}
                      </p>
                      {eduLocation && (
                        <p className="text-xs text-[var(--color-text-muted)]">{eduLocation}</p>
                      )}
                      {[edu.startDate, edu.current ? (isEn ? 'Present' : 'حالياً') : edu.endDate].filter(Boolean).length > 0 && (
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {[edu.startDate, edu.current ? (isEn ? 'Present' : 'حالياً') : edu.endDate].filter(Boolean).join(' - ')}
                        </p>
                      )}
                      {description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-muted)]">{description}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Contact */}
          {state.contactLinks.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Send className="h-3.5 w-3.5" />
                {isEn ? 'Contact Me' : 'تواصل معي'}
              </p>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {state.contactLinks.map((c, i) => {
                    const url = normalizeContactUrl(c)
                    if (!url) return null
                    const Icon = contactLucide(c.label)
                    const isEmail = c.label.trim().toLowerCase() === EMAIL_LABEL.toLowerCase()
                    return (
                      <a
                        key={`${c.label}-${i}`}
                        href={url}
                        title={c.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                        {...(isEmail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {c.label || (isEn ? 'link' : 'رابط')}
                      </a>
                    )
                  })}
                </div>
                {(() => {
                  const email = getSocialLink(state.contactLinks, EMAIL_LABEL).replace(/^mailto:/i, '')
                  if (!email) return null
                  return (
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
                    >
                      <Mail className="h-4 w-4" />
                      {isEn ? 'Have a project or an opportunity? Contact me' : 'هل لديك مشروع أو فرصة عمل؟ راسلني'}
                    </a>
                  )
                })()}
              </div>
            </div>
          )}

          {state.username && (
            <div className="mt-6 border-t border-[var(--color-border)] pt-4">
              <Link
                href={`/u/${state.username}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
              >
                {isEn ? 'View profile' : 'عرض البروفايل'}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function HeroSocials({ state, lang = 'ar' }: { state: ProfileFormState; lang?: Lang }) {
  const isEn = lang === 'en'
  const email = getSocialLink(state.contactLinks, EMAIL_LABEL).replace(/^mailto:/i, '')
  const socials = SOCIAL_FIELDS.map((f) => ({
    ...f,
    url: normalizeContactUrl({ label: f.label, url: getSocialLink(state.contactLinks, f.label) }),
  })).filter((s) => s.url)

  if (socials.length === 0 && !email) return null

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {socials.map((s) => (
        <a
          key={s.key}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {s.label}
        </a>
      ))}
      {email && (
        <a
          href={`mailto:${email}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--color-primary-hover)]"
        >
          <Mail className="h-3.5 w-3.5" />
          {isEn ? 'Contact me' : 'تواصل معي'}
        </a>
      )}
    </div>
  )
}
