interface GlassCardProps {
  children: React.ReactNode
  className?: string
  padding?: boolean
  hover?: boolean
  onClick?: () => void
}

export function GlassCard({ children, className = '', padding = true, hover = false, onClick }: GlassCardProps) {
  const Component = onClick ? 'button' : 'div'
  return (
    <Component
      onClick={onClick}
      className={[
        'rounded-[18px] bg-[var(--color-card)] border border-[var(--color-border)]/40',
        'shadow-[0_1px_3px_0_rgba(0,0,0,0.06),0_1px_2px_-1px_rgba(0,0,0,0.06)]',
        'backdrop-blur-[2px]',
        padding ? 'p-6' : '',
        hover ? 'transition-all duration-200 hover:shadow-[0_4px_12px_0_rgba(0,0,0,0.08),0_2px_4px_-2px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 cursor-pointer' : '',
        className,
      ].join(' ')}
    >
      {children}
    </Component>
  )
}
