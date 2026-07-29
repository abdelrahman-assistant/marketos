import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://marketos.com'),
  title: {
    default: 'MarketOS — Marketing Workspace for Content Creators',
    template: '%s | MarketOS',
  },
  description: 'Plan, write, schedule, and publish social media content with AI-powered tools. The operating system for marketing teams.',
  openGraph: {
    title: 'MarketOS — Marketing Workspace for Content Creators',
    description: 'Plan, write, schedule, and publish social media content with AI-powered tools.',
    url: 'https://marketos.com',
    siteName: 'MarketOS',
    type: 'website',
    images: '/opengraph-image',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MarketOS — Marketing Workspace for Content Creators',
    description: 'Plan, write, schedule, and publish social media content with AI-powered tools.',
    images: '/opengraph-image',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] font-sans">
        <ThemeProvider>
          <ToastProvider>
            <ErrorBoundary>{children}</ErrorBoundary>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
