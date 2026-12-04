import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk, Cairo } from 'next/font/google'
import { ThemeProvider } from '@/components/ThemeProvider'
import { ToastProvider, Toaster } from '@/components/ui/Toast'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { PlatformProvider } from '@/components/PlatformProvider'
import { I18nProvider } from '@/components/I18nProvider'
import { ConfirmProvider } from '@/components/ui/ConfirmProvider'
import { getPlatformName } from '@/lib/platform'
import { getServerLang } from '@/lib/i18n/server'
import { getAppUrl } from '@/lib/urls'
import { BRAND_DESCRIPTION } from '@/lib/brand'
import './globals.css'
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar'
import { StaleVersionGuard } from '@/components/StaleVersionGuard'


const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
})

const display = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
})

// Self-hosted at build time by next/font (served from our own domain, no
// request to Google from visitors' browsers). Plain Cairo, not Cairo Play:
// Cairo Play is a COLRv1 color font whose diacritic/dot layers paint in a red
// accent palette, which made Arabic text look broken.
const arabic = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '600', '700', '900'],
  variable: '--font-cairo-play',
})

export async function generateMetadata(): Promise<Metadata> {
  const name = await getPlatformName()
  const lang = await getServerLang()
  const tagline = 'Marketing Workspace for Content Creators'
  const title = `${name} — ${tagline}`
  // One approved description for every surface (meta, OG, Twitter, JSON-LD,
  // llms.txt, email footer). See src/lib/brand.ts.
  const description = BRAND_DESCRIPTION[lang]

  return {
    metadataBase: new URL(getAppUrl()),
    manifest: '/manifest.webmanifest?v=3',
    icons: {
      // Sizes are declared explicitly: Google's favicon crawler only picks up an
      // icon it can size, and it wants a multiple of 48px. The 512 entry is what
      // Android and search surfaces scale from.
      icon: [
        { url: '/favicon.ico?v=4', sizes: '16x16 32x32 48x48', type: 'image/x-icon' },
        { url: '/icons/icon-32x32.png?v=4', sizes: '32x32', type: 'image/png' },
        { url: '/favicon.png?v=4', sizes: '192x192', type: 'image/png' },
        { url: '/icons/icon-512x512.png?v=4', sizes: '512x512', type: 'image/png' },
      ],
      apple: [{ url: '/apple-touch-icon.png?v=4', sizes: '180x180', type: 'image/png' }],
      shortcut: ['/favicon.ico?v=4'],
    },
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: name },
    title: {
      default: title,
      template: `%s | ${name}`,
    },
    description,
    openGraph: {
      title,
      description,
      url: getAppUrl(),
      siteName: name,
      type: 'website',
      locale: lang === 'en' ? 'en_US' : 'ar_EG',
      images: [{ url: '/opengraph.png', width: 1200, height: 630, alt: `${name} — ${tagline}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: '/opengraph.png',
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#0066cc',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const platformName = await getPlatformName()
  const initialLang = await getServerLang()
  const initialDir = initialLang === 'ar' ? 'rtl' : 'ltr'

  return (
    <html
      lang={initialLang}
      dir={initialDir}
      className={`${inter.variable} ${display.variable} ${arabic.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var l=localStorage.getItem('marketos-lang');if(l==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr';document.cookie='marketos-lang=en; path=/; max-age=31536000; samesite=lax'}else{document.documentElement.lang='ar';document.documentElement.dir='rtl';document.cookie='marketos-lang=ar; path=/; max-age=31536000; samesite=lax'}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] font-sans">
        <ThemeProvider>
          <ToastProvider position="top-center" visibleToasts={1} duration={3000}>
            <ServiceWorkerRegistrar />
            <Toaster position="top-center" visibleToasts={1} duration={3000} />
            <ErrorBoundary>
              <I18nProvider initialLang={initialLang}>
                <ConfirmProvider>
                  <PlatformProvider name={platformName}>{children}</PlatformProvider>
                </ConfirmProvider>
                <StaleVersionGuard />
              </I18nProvider>
            </ErrorBoundary>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
