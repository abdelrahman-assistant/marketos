import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PlatformProvider } from '@/components/PlatformProvider'
import { getPlatformName } from '@/lib/platform'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

export async function generateMetadata(): Promise<Metadata> {
  const name = await getPlatformName()
  const tagline = 'Marketing Workspace for Content Creators'
  const title = `${name} — ${tagline}`
  const description =
    'Plan, write, schedule, and publish social media content with AI-powered tools. The operating system for marketing teams.'

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'),
    title: {
      default: title,
      template: `%s | ${name}`,
    },
    description,
    openGraph: {
      title,
      description,
      url: 'https://marketos.com',
      siteName: name,
      type: 'website',
      images: '/opengraph-image',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: '/opengraph-image',
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const platformName = await getPlatformName()

  return (
    <html
      lang="en"
      className={`${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] font-sans">
        <ThemeProvider>
          <ToastProvider>
            <ErrorBoundary>
              <PlatformProvider name={platformName}>{children}</PlatformProvider>
            </ErrorBoundary>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
