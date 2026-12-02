import { redirectIfAuthenticated } from '@/lib/guards'
import { getPlatformName } from '@/lib/platform'
import Link from 'next/link'
import Image from 'next/image'
import { LanguageToggle } from '@/components/marketing/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AuthPanel } from './AuthPanel'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await redirectIfAuthenticated()
  const platformName = await getPlatformName()

  return (
    <div className="relative flex min-h-[100dvh] overflow-hidden bg-[var(--color-page)]">
      <AuthPanel />
      <div className="relative flex min-w-0 flex-1 flex-col lg:max-w-[48%] xl:max-w-[44%]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-[var(--color-primary)] opacity-10 blur-[100px] lg:hidden"
        />
        <header className="relative z-10 flex w-full items-center justify-between px-4 py-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/logo-mark.png"
              alt={platformName}
              width={36}
              height={36}
              priority
              className="h-9 w-9 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)]"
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

        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  )
}
