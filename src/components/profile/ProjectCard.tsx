import { ImageOff } from 'lucide-react'
import { normalizeContactUrl } from '@/lib/contact'
import { SafeImage } from './standalone/SafeImage'
import type { ProjectItem, Lang } from '@/lib/portfolio'
import { pickLString } from '@/lib/portfolio'

function safeProjectLink(link?: string): string {
  if (!link || !link.trim()) return ''
  return normalizeContactUrl({ label: '', url: link })
}

function ProjectLink({ href }: { href: string }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="project-tag mt-2 inline-block" style={{ textDecoration: 'none' }}>
      عرض المشروع ↗
    </a>
  )
}

function ProjectInlineLink({ href }: { href: string }) {
  if (!href) return null
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline">
      عرض المشروع ↗
    </a>
  )
}

export function ProjectCard({
  project,
  variant = 'app',
  lang = 'ar',
}: {
  project: ProjectItem
  variant?: 'app' | 'public'
  lang?: Lang
}) {
  const link = safeProjectLink(project.projectLink)
  const title = pickLString(lang, project.title)
  const description = pickLString(lang, project.description)
  if (variant === 'public') {
    return (
      <div className="project-card">
        <div className="project-image-container">
          <SafeImage
            src={project.imageUrl}
            alt={title}
            className="h-full w-full object-cover"
            fallback={
              <div
                className="flex h-full w-full items-center justify-center text-4xl text-white/80"
                style={{ backgroundColor: 'var(--accent-color)' }}
              >
                <i className="fas fa-folder-open"></i>
              </div>
            }
          />
        </div>
        <div className="project-content">
          <h3 className="project-title">
            <i className="fas fa-folder-open"></i>
            {title}
          </h3>
          {description && (
            <p className="project-description text-sm line-clamp-2">{description}</p>
          )}
          <ProjectLink href={link} />
          {project.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {project.tags.map((t) => (
                <span key={t} className="project-tag">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] transition-shadow hover:shadow-[var(--shadow-md)]">
      <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--color-surface-secondary)]">
        <SafeImage
          src={project.imageUrl}
          alt={title}
          className="h-full w-full object-cover"
          fallback={
            <div className="flex h-full w-full items-center justify-center text-3xl text-[var(--color-text-muted)]">
              <ImageOff className="h-8 w-8" />
            </div>
          }
        />
      </div>
      <div className="p-4">
        <h4 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h4>
        {description && (
          <p className="mt-1 text-xs text-[var(--color-text-secondary)] line-clamp-3">{description}</p>
        )}
        {project.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {project.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[11px] text-[var(--color-text-secondary)]"
              >
                {t}
              </span>
            ))}
          </div>
        )}
        <ProjectInlineLink href={link} />
      </div>
    </div>
  )
}
