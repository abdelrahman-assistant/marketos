import type { Metadata } from 'next'
import { Mail, FileText, Info } from 'lucide-react'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { DataDeletionFaq } from '@/components/marketing/DataDeletionFaq'
import { getAppUrl } from '@/lib/urls'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

const SECTIONS = [
  {
    id: 'how-to-request',
    icon: <Mail className="h-4 w-4 text-[var(--color-primary)]" />,
    title: 'How to Request Data Deletion',
    paragraphs: [
      'To request deletion of your account or personal data, send an email to:',
    ],
    mailto: true,
  },
  {
    id: 'required-information',
    icon: <FileText className="h-4 w-4 text-[var(--color-primary)]" />,
    title: 'Required Information',
    paragraphs: [
      'To help us locate and verify your account, please include the following in your request:',
    ],
    list: [
      'Full name',
      'Email address associated with the account',
      'Any additional details that help identify the account (such as your workspace name)',
    ],
  },
  {
    id: 'processing-time',
    icon: <Info className="h-4 w-4 text-[var(--color-primary)]" />,
    title: 'Processing Time',
    paragraphs: [
      'We will review your request and process your data deletion request within a reasonable timeframe. Once completed, your personal data will be permanently removed from our systems unless retention is required by law.',
    ],
  },
  {
    id: 'social-platform-token-revocation',
    icon: <Info className="h-4 w-4 text-[var(--color-primary)]" />,
    title: 'Social Platform Token Revocation',
    paragraphs: [
      'If you connected a Facebook or Instagram account to publish content, you can revoke PortfolioHub\'s access directly through Meta — this takes effect immediately and does not require a deletion request. To revoke access:',
    ],
    list: [
      'Facebook: Visit Settings & Privacy → Settings → Apps and websites (or Business Integrations), find PortfolioHub, and remove it.',
      'Instagram: Visit Settings → Apps and websites (or Permissions → Apps and websites), find PortfolioHub, and remove it.',
      'Alternatively, use the Meta Accounts Center (accountscenter.facebook.com) → Apps and websites → remove PortfolioHub.',
    ],
  },
]

export function generateMetadata(): Metadata {
  const url = `${getAppUrl()}/data-deletion`

  return {
    title: { absolute: 'Data Deletion Instructions | Marktos' },
    description: 'Learn how to request deletion of your personal data from Marktos.',
    alternates: { canonical: url },
    openGraph: {
      title: 'Data Deletion Instructions | Marktos',
      description: 'Learn how to request deletion of your personal data from Marktos.',
      url,
      siteName: 'Marktos',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Data Deletion Instructions | Marktos',
      description: 'Learn how to request deletion of your personal data from Marktos.',
    },
  }
}

export default async function DataDeletionPage() {
  const lang = await getServerLang()
  const t = makeServerT(lang)

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/4_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/4_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]" />
          <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-20 sm:px-6 sm:pt-24">
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-4 py-1.5 text-xs font-medium text-[var(--color-primary)]">
              {t('Privacy & Data')}
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              {t('Data Deletion Instructions')}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {t(
                'At Marktos, we respect your privacy and give you control over your personal data. If you want to delete your account or remove your personal data from our systems, you can submit a deletion request.',
              )}
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          {SECTIONS.map((section, i) => (
            <div key={section.id} className={i === 0 ? '' : 'mt-12'}>
              <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {section.icon}
                {t(section.title)}
              </h2>
              <div className="mt-4 space-y-4">
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t(p)}
                  </p>
                ))}
                {section.list && (
                  <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {section.list.map((item) => (
                      <li key={item}>{t(item)}</li>
                    ))}
                  </ul>
                )}
                {section.mailto && (
                  <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    <a
                      href="mailto:support@marktos.online?subject=Data%20Deletion%20Request"
                      className="font-medium text-[var(--color-primary)] hover:underline"
                    >
                      support@marktos.online
                    </a>
                  </p>
                )}
              </div>
            </div>
          ))}

          <div className="mt-12">
            <h2 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
              <Mail className="h-4 w-4 text-[var(--color-primary)]" />
              {t('Contact Us')}
            </h2>
            <div className="mt-4 flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Email')}</p>
                <a
                  href="mailto:support@marktos.online"
                  className="mt-1 block break-all text-sm text-[var(--color-primary)] hover:underline"
                >
                  support@marktos.online
                </a>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {t('We typically respond within one business day.')}
              </p>
            </div>
          </div>

          <DataDeletionFaq />
        </section>
      </main>
      <Footer />
    </div>
  )
}
