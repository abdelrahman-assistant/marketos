import type { Metadata } from 'next'
import { Mail, Clock, Globe } from 'lucide-react'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { ContactForm } from '@/components/marketing/ContactForm'
import { Card } from '@/components/ui/Card'
import { getAppUrl } from '@/lib/urls'

const WHATSAPP_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
)

export function generateMetadata(): Metadata {
  const url = `${getAppUrl()}/contact`

  return {
    title: 'Contact Us',
    description:
      'Need help with PortfolioHub? Reach our support team by email, WhatsApp, or the contact form. We are here to assist you.',
    alternates: { canonical: url },
    openGraph: {
      title: 'Contact Us | PortfolioHub',
      description:
        'Need help with PortfolioHub? Reach our support team by email, WhatsApp, or the contact form. We are here to assist you.',
      url,
      siteName: 'PortfolioHub',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Contact Us | PortfolioHub',
      description:
        'Need help with PortfolioHub? Reach our support team by email, WhatsApp, or the contact form. We are here to assist you.',
    },
  }
}

export default function ContactPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/4_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/4_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]" />
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-24">
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              Contact <span className="text-[var(--color-primary)]">PortfolioHub</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-[var(--color-text-secondary)]">
              Need help? Our team is here to assist you.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-6">
              <Card className="p-8">
                <h2 className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
                  Get in touch
                </h2>
                <div className="mt-6 space-y-6">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)]">
                      <Mail className="h-4 w-4 text-[var(--color-primary)]" />
                      Support Email
                    </div>
                    <a
                      href="mailto:support@marktos.online"
                      className="mt-2 block break-all text-sm text-[var(--color-primary)] hover:underline"
                    >
                      support@marktos.online
                    </a>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)]">
                      <Clock className="h-4 w-4 text-[var(--color-primary)]" />
                      Business Hours
                    </div>
                    <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                      Sunday – Thursday
                    </p>
                    <p className="text-sm text-[var(--color-text-muted)]">9:00 AM – 6:00 PM</p>
                  </div>
                </div>
              </Card>

              <a
                href="https://wa.me/201098453187"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)] transition-all duration-150 ease-out hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[#25D366]">
                  {WHATSAPP_ICON}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--color-text-primary)]">WhatsApp</p>
                  <p className="text-xs text-[var(--color-text-muted)]">Business Support</p>
                  <p className="mt-1 text-sm font-medium text-[var(--color-primary)]">
                    +20 109 845 3187
                  </p>
                </div>
              </a>

              <Card className="p-8">
                <h2 className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
                  PortfolioHub
                </h2>
                <p className="mt-1 text-sm text-[var(--color-text-muted)]">Marketing Workspace Platform</p>
                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)]">
                      <Globe className="h-4 w-4 text-[var(--color-primary)]" />
                      Website
                    </div>
                    <a
                      href="https://www.marktos.online"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block break-all text-sm text-[var(--color-primary)] hover:underline"
                    >
                      https://www.marktos.online
                    </a>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)]">
                      <Mail className="h-4 w-4 text-[var(--color-primary)]" />
                      Support
                    </div>
                    <a
                      href="mailto:support@marktos.online"
                      className="mt-1 block break-all text-sm text-[var(--color-primary)] hover:underline"
                    >
                      support@marktos.online
                    </a>
                  </div>
                </div>
              </Card>
            </div>

            <Card className="p-8">
              <h2 className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
                Send us a message
              </h2>
              <div className="mt-6">
                <ContactForm />
              </div>
            </Card>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}