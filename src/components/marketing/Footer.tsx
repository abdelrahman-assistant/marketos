import Link from 'next/link'

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#workflow', label: 'Workflow' },
  { href: '#showcase', label: 'Product' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

const LEGAL_LINKS = [
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/contact', label: 'Contact Us' },
  { href: '/data-deletion', label: 'Data Deletion' },
]

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:items-start">
          <div className="flex flex-col items-center gap-3 text-center md:items-start md:text-left">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
                M
              </div>
              <span className="text-base font-bold tracking-tight text-[var(--color-text-primary)]">PortfolioHub</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-[var(--color-text-muted)]">
              The Operating System for Content Teams. Strategy, planning, creation and publishing in one workspace.
            </p>
          </div>

          <div className="flex gap-12">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">Product</h4>
              <ul className="mt-4 space-y-2.5">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">Account</h4>
              <ul className="mt-4 space-y-2.5">
                <li>
                  <Link href="/register" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                    Get started
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                    Log in
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">Legal</h4>
              <ul className="mt-4 space-y-2.5">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--color-border)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--color-text-muted)]">
            © {new Date().getFullYear()} PortfolioHub. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              X
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              Instagram
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]">
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}