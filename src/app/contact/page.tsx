import type { Metadata } from 'next'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { ContactContent } from './ContactContent'
import { getAppUrl } from '@/lib/urls'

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
      <ContactContent />
      <Footer />
    </div>
  )
}
