interface OwnerPageHeaderProps {
  title: string
  description?: string
}

export function OwnerPageHeader({ title, description }: OwnerPageHeaderProps) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{title}</h1>
      {description && (
        <p className="text-sm text-[var(--color-text-muted)] mt-1">{description}</p>
      )}
    </div>
  )
}
