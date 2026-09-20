import { redirectIfAuthenticated } from '@/lib/guards'
import { getPlatformName } from '@/lib/platform'
import Link from 'next/link'
import Image from 'next/image'
import { LanguageToggle } from '@/components/marketing/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  const platformName = await getPlatformName()

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[var(--color-page)]">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-[var(--color-primary)] opacity-10 blur-[100px]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo-mark.png"
            alt={platformName}
            width={32}
            height={32}
            priority
            className="h-8 w-8 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)]"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-[var(--color-text-primary)]">
            {platformName}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
