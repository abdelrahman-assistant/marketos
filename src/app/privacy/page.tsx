import type { Metadata } from 'next'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { getAppUrl } from '@/lib/urls'

const SECTIONS = [
  {
    id: 'information-we-collect',
    title: 'Information We Collect',
    paragraphs: [
      'We collect information you provide directly to us when you create an account, connect social accounts, upload content, or contact our support team. This includes your name, email address, and password (stored only as a secure, hashed credential managed by our authentication provider).',
      'When you use MarketOS, we collect data about how you use the platform, including the workspaces you create, the people you invite, and the features you use. We do not sell your personal data.',
    ],
  },
  {
    id: 'authentication-data',
    title: 'Authentication Data',
    paragraphs: [
      'Sign-in is handled securely through Supabase Auth. We support email-and-password accounts, password recovery, email verification, and sign-in with third-party identity providers including Google, LinkedIn, and X (Twitter) via OAuth.',
      'When you sign in with a third-party provider, we receive only the identity information that provider shares with us — such as your name, email address, and provider account identifier — and we use it solely to create and secure your MarketOS account.',
    ],
  },
  {
    id: 'connected-social-accounts',
    title: 'Connected Social Accounts',
    paragraphs: [
      'To publish content on your behalf, you can connect business accounts on Meta platforms (Facebook and Instagram), and other supported networks such as LinkedIn and X (Twitter). We store the access tokens and page or profile identifiers needed to perform the publishing operations you request.',
      'We only publish content when you initiate it, and we never post to your connected accounts without your explicit action. Connected accounts can be disconnected at any time from your workspace settings, after which we stop accessing them.',
    ],
  },
  {
    id: 'published-content',
    title: 'Published Content',
    paragraphs: [
      'Content you create in MarketOS — including posts, captions, images, strategies, plans, and publishing schedules — is stored in your workspace and belongs to you. We process this content only to provide the service: saving your drafts, rendering previews, and transmitting approved posts to the platforms you authorize.',
    ],
  },
  {
    id: 'uploaded-media',
    title: 'Uploaded Media',
    paragraphs: [
      'Images, videos, and other media you upload are stored through our cloud infrastructure provider and delivered to publishing platforms only when you approve a post. Media shared to a platform becomes subject to that platform\'s own terms and privacy policy.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies',
    paragraphs: [
      'We use cookies and similar technologies to keep you signed in, remember your preferences (such as your chosen theme), and understand how the product is used. Session cookies are required for the service to function; preference and analytics cookies are used only to improve your experience.',
      'You can control or delete cookies through your browser settings, but disabling essential cookies may prevent you from signing in to the platform.',
    ],
  },
  {
    id: 'analytics',
    title: 'Analytics',
    paragraphs: [
      'We collect aggregated, non-identifying usage data — such as page views, feature usage, and error reports — to diagnose issues, measure performance, and improve the product. Analytics data is processed in an aggregated form and is not used to identify individual users.',
    ],
  },
  {
    id: 'security',
    title: 'Security',
    paragraphs: [
      'We take the security of your data seriously. All traffic is served over HTTPS, passwords are stored as one-way hashes, access tokens are encrypted, and the platform runs on infrastructure monitored for threats 24/7 (Cloudflare). Access to your data is restricted to the minimum required to operate the service, and we never access your content except to provide support or maintain the platform.',
      'You are responsible for keeping your password confidential and for notifying us immediately of any unauthorized use of your account.',
    ],
  },
  {
    id: 'data-retention',
    title: 'Data Retention',
    paragraphs: [
      'We retain your data for as long as your account is active, so the service can operate. When you delete content, it is removed from the platform within a reasonable period. When an account is deleted, we delete or anonymize your personal data, subject to legal or regulatory requirements that may require retention for a limited period.',
      'Connected-account access tokens are removed when you disconnect a platform or when the account is deleted.',
    ],
  },
  {
    id: 'user-rights',
    title: 'Your Rights',
    paragraphs: [
      'Depending on your jurisdiction (including GDPR and CCPA), you may have the right to access, correct, export, or delete the personal data we hold about you. You may also object to or restrict certain processing, and withdraw consent at any time.',
      'To exercise any of these rights, contact us at the details below and we will respond within a reasonable time (typically within 30 days).',
    ],
  },
  {
    id: 'childrens-privacy',
    title: "Children's Privacy",
    paragraphs: [
      'MarketOS is not intended for, and does not knowingly collect personal information from, users under the age of 16 (or the minimum age of digital consent in your jurisdiction). We do not knowingly collect, use, or store data from children.',
      'If you believe a child under the applicable minimum age has provided us with personal information, please contact us at the details below and we will take steps to delete the information promptly.',
    ],
  },
  {
    id: 'third-party-services',
    title: 'Third-Party Services',
    paragraphs: [
      'MarketOS relies on trusted third-party providers to operate. Each provider processes data under its own privacy policy:',
    ],
    list: [
      { name: 'Meta (Facebook & Instagram)', url: 'https://www.facebook.com/privacy/policy' },
      { name: 'Google', url: 'https://policies.google.com/privacy' },
      { name: 'LinkedIn', url: 'https://www.linkedin.com/legal/privacy-policy' },
      { name: 'X (Twitter)', url: 'https://x.com/privacy' },
      { name: 'Cloudflare', url: 'https://www.cloudflare.com/privacypolicy/' },
      { name: 'Supabase', url: 'https://supabase.com/privacy' },
      { name: 'Resend', url: 'https://resend.com/privacy' },
    ],
  },
  {
    id: 'changes',
    title: 'Changes to This Policy',
    paragraphs: [
      'We may update this Privacy Policy from time to time to reflect changes in the service, legal requirements, or security practices. When we make material changes, we will notify you in the application and update the "Last updated" date below. Continued use of the platform after changes take effect constitutes acceptance of the revised policy.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    paragraphs: [
      'If you have questions about this Privacy Policy or your data, contact us at:',
    ],
    contact: true,
  },
]

export function generateMetadata(): Metadata {
  const url = `${getAppUrl()}/privacy`

  return {
    title: 'Privacy Policy',
    description:
      'How MarketOS collects, uses, stores, and protects your data — authentication, connected social accounts, published content, cookies, analytics, and your rights.',
    alternates: { canonical: url },
    openGraph: {
      title: 'Privacy Policy | MarketOS',
      description:
        'How MarketOS collects, uses, stores, and protects your data — authentication, connected social accounts, published content, cookies, analytics, and your rights.',
      url,
      siteName: 'MarketOS',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Privacy Policy | MarketOS',
      description:
        'How MarketOS collects, uses, stores, and protects your data — authentication, connected social accounts, published content, cookies, analytics, and your rights.',
    },
  }
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/4_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/4_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]" />
          <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-20 sm:px-6 sm:pt-24">
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-4 py-1.5 text-xs font-medium text-[var(--color-primary)]">
              Legal
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              Privacy Policy
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--color-text-secondary)]">
              Last updated: August 6, 2026
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          {SECTIONS.map((section, i) => (
            <div key={section.id} className={i === 0 ? '' : 'mt-12'}>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {i + 1}. {section.title}
              </h2>
              <div className="mt-4 space-y-4">
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {p}
                  </p>
                ))}
                {section.list && (
                  <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {section.list.map((item) => (
                      <li key={item.name}>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[var(--color-primary)] hover:underline"
                        >
                          {item.name}
                        </a>{' '}
                        <span className="text-[var(--color-text-muted)]">— {item.url}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.contact && (
                  <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    Support Email:{' '}
                    <a
                      href="mailto:support@marktos.online"
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      support@marktos.online
                    </a>
                  </p>
                )}
              </div>
            </div>
          ))}
        </section>
      </main>
      <Footer />
    </div>
  )
}
