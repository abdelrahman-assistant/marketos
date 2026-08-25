import type { Metadata } from 'next'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { getAppUrl } from '@/lib/urls'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

const SECTIONS = [
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    paragraphs: [
      'These Terms of Service ("Terms") govern your access to and use of PortfolioHub, a marketing workspace platform operated by PortfolioHub ("we", "us", or "our"). By creating an account, accessing, or using the platform, you agree to be bound by these Terms. If you do not agree, you may not use the service.',
      'We may update these Terms from time to time. Material changes will be announced in the application, and your continued use of the platform after the changes take effect constitutes acceptance of the revised Terms.',
    ],
  },
  {
    id: 'accounts',
    title: 'User Accounts',
    paragraphs: [
      'You must provide a valid email address to create an account and must keep your account credentials confidential. You are responsible for all activity that occurs under your account, whether performed by you or by others you have authorized.',
      'You must be at least 16 years old (or the age of digital consent in your jurisdiction) to use PortfolioHub. Accounts are non-transferable, and you may not share access to a paid account beyond the team members you invite.',
      'When you invite team members, you are responsible for their actions within your workspace and for assigning appropriate roles and permissions.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use',
    paragraphs: [
      'You agree not to misuse the platform, including (without limitation): attempting to access another user\'s account or data; using the service to distribute malware, spam, or unlawful content; violating the rights of others, including privacy and intellectual property rights; interfering with the operation, availability, or security of the platform; or using automated means to access the service other than through our published interfaces.',
      'We may suspend or terminate access for conduct we determine, in our reasonable judgment, violates these Terms.',
    ],
  },
  {
    id: 'connected-accounts',
    title: 'Connected Social Accounts & Publishing Permissions',
    paragraphs: [
      'PortfolioHub lets you connect accounts on third-party social platforms (including Facebook, Instagram, LinkedIn, and X/Twitter) to plan and publish content. By connecting an account, you confirm that you own it or are authorized to manage it, and you grant PortfolioHub the limited permission to access and post to it as authorized by the platform\'s own authentication flow.',
      'We publish content only when you initiate it and only to the accounts you designate. You are solely responsible for the content you publish and for ensuring it complies with the terms and policies of each social platform.',
      'You can revoke access to any connected account at any time from your workspace settings. Revoking access does not remove content already published to the platform.',
    ],
  },
  {
    id: 'publishing-responsibilities',
    title: 'Publishing Responsibilities & Platform Compliance',
    paragraphs: [
      'You are solely responsible for the content you create, schedule, and publish through PortfolioHub, including its accuracy, legality, and compliance with the terms, policies, and community guidelines of each social platform you publish to. You retain all rights in your content, and you grant PortfolioHub the limited permission to transmit it to the platforms you authorize.',
      'You agree not to publish content that infringes intellectual property rights, contains false or misleading claims, violates applicable advertising laws, or would reasonably be rejected by a platform\'s policies. We do not review or approve content before publishing and are not responsible for platform actions taken against you or your accounts, including content takedowns or account restrictions.',
      'Access tokens we store on your behalf are encrypted and used only to perform the publishing operations you initiate. You may revoke our access to any platform at any time, after which we stop accessing that account.',
    ],
  },
  {
    id: 'x-terms',
    title: 'X Platform Terms',
    paragraphs: [
      'Connecting an X (Twitter) account to PortfolioHub is subject to X\'s Developer Agreement and Policy and X\'s Terms of Service. By connecting an X account, you confirm you have the authority to authorize third-party access to that account.',
      'PortfolioHub uses X OAuth 2.0 with the minimum scopes required for publishing (posting tweets, reading your profile, and refreshing access). We do not sell or misuse X Data, and we do not transfer X Data to third parties except as required to provide the publishing service you request or as you otherwise direct.',
      'If X takes action against your account (for example, restricting posting or revoking app access), PortfolioHub is not responsible for resulting publishing failures. You can disconnect your X account at any time from your workspace settings; disconnecting revokes PortfolioHub\'s access to your X account.',
    ],
  },
  {
    id: 'tiktok-terms',
    title: 'TikTok Platform Terms',
    paragraphs: [
      'Connecting a TikTok account to PortfolioHub is subject to TikTok\'s Platform Terms and TikTok\'s Terms of Service. By connecting a TikTok account, you confirm you have the authority to authorize third-party access to that account, and that the account is eligible to receive content through the TikTok Content Posting API.',
      'TikTok publishing is asynchronous: PortfolioHub uploads the video you schedule and TikTok processes it before it goes live, which can take time. Videos you publish must comply with TikTok\'s Community Guidelines, including its rules on copyright, music, and prohibited content.',
      'TikTok may restrict publishing — for example, until the PortfolioHub application passes TikTok\'s app review, or if your account or content violates TikTok\'s policies. PortfolioHub is not responsible for resulting publishing failures. You can disconnect your TikTok account at any time from your workspace settings; disconnecting revokes PortfolioHub\'s access to your TikTok account.',
    ],
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property',
    paragraphs: [
      'Your content — the strategies, plans, posts, and media you create and upload — remains yours. You grant PortfolioHub a limited, non-exclusive license to store, process, and transmit that content solely to provide the service.',
      'The PortfolioHub software, design, trademarks, and branding are owned by PortfolioHub and protected by intellectual property laws. You may not copy, modify, distribute, reverse engineer, or create derivative works of the platform.',
    ],
  },
  {
    id: 'subscriptions',
    title: 'Subscriptions & Billing',
    paragraphs: [
      'PortfolioHub offers free and paid plans. Paid plans are billed in advance on the recurring interval you select, and payment is processed securely by our payment provider. All fees are non-refundable except where required by law.',
      'You may upgrade, downgrade, or cancel your subscription at any time. Cancellation takes effect at the end of the current billing period, and you retain access to paid features until then. Unpaid invoices may result in suspension of your account.',
      'We may change prices for future billing periods, with notice before the change takes effect.',
    ],
  },
  {
    id: 'refund-policy',
    title: 'Refund Policy',
    paragraphs: [
      'Subscription fees are generally non-refundable, including unused portions of a billing period, except where required by applicable law. If a service outage materially prevents you from using the platform for an extended period, we may, at our discretion, offer a prorated refund or credit.',
      'To request a refund where permitted by law, contact us at the details below within thirty (30) days of the relevant charge.',
    ],
  },
  {
    id: 'limitation-of-liability',
    title: 'Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by law, PortfolioHub shall not be liable for any indirect, incidental, special, consequential, or punitive damages — including lost profits, lost data, or business interruption — arising from or relating to your use of the platform.',
      'Our total aggregate liability for all claims relating to the service shall not exceed the amount you paid us in the twelve (12) months preceding the claim.',
      'The platform is provided "as is" and "as available", without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. We do not guarantee that the service will be uninterrupted or error-free, nor do we guarantee that publishing to third-party platforms will always succeed, as those platforms are outside our control.',
    ],
  },
  {
    id: 'termination',
    title: 'Account Termination',
    paragraphs: [
      'You may delete your account at any time. Upon deletion, your data is removed or anonymized in accordance with our Privacy Policy.',
      'We may suspend or terminate your account — with or without notice — if we believe you have violated these Terms, the law, or the rights of others. Upon termination, your right to use the platform ceases immediately, and we may delete your data after a reasonable period.',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    paragraphs: [
      'Your privacy matters to us. Our Privacy Policy explains what data we collect, how we use it, and the rights you have over it. By using PortfolioHub, you agree to the practices described in the',
    ],
    privacyLink: true,
  },
  {
    id: 'governing-law',
    title: 'Governing Law',
    paragraphs: [
      'These Terms are governed by and construed in accordance with the laws of the Arab Republic of Egypt, without regard to its conflict-of-law principles. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction of the courts of Egypt.',
      'If any provision of these Terms is found to be unenforceable, the remaining provisions remain in full force and effect.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [
      'Questions about these Terms? Contact us at:',
    ],
    contact: true,
  },
]

export function generateMetadata(): Metadata {
  const url = `${getAppUrl()}/terms`

  return {
    title: 'Terms of Service',
    description:
      'The Terms of Service governing your use of PortfolioHub — accounts, acceptable use, connected social accounts, publishing permissions, subscriptions, liability, and termination.',
    alternates: { canonical: url },
    openGraph: {
      title: 'Terms of Service | PortfolioHub',
      description:
        'The Terms of Service governing your use of PortfolioHub — accounts, acceptable use, connected social accounts, publishing permissions, subscriptions, liability, and termination.',
      url,
      siteName: 'PortfolioHub',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Terms of Service | PortfolioHub',
      description:
        'The Terms of Service governing your use of PortfolioHub — accounts, acceptable use, connected social accounts, publishing permissions, subscriptions, liability, and termination.',
    },
  }
}

export default async function TermsPage() {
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
              {t('Legal')}
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              {t('Terms of Service')}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {t('Last updated:')} August 6, 2026
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          {SECTIONS.map((section, i) => (
            <div key={section.id} className={i === 0 ? '' : 'mt-12'}>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {i + 1}. {t(section.title)}
              </h2>
              <div className="mt-4 space-y-4">
                {section.paragraphs.map((p) => (
                  <p key={p} className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t(p)}
                  </p>
                ))}
                {section.privacyLink && (
                  <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    <a href="/privacy" className="text-[var(--color-primary)] hover:underline">
                      {t('Privacy Policy')}
                    </a>
                    .
                  </p>
                )}
                {section.contact && (
                  <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                    {t('Support Email:')}{' '}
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
