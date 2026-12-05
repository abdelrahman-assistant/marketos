import type { Metadata } from 'next'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

const BULLETS = [
  'You can ask for a refund within 7 days of any payment, for any reason.',
  'The refund covers the unused part of the paid period, counted by days. If you paid for 30 days and used 5, we refund the remaining 25 days.',
  'After 7 days from the payment, that payment cannot be refunded.',
  'When a refund is issued, the subscription ends right away and the account goes back to the free plan. Your account and your workspaces stay, and your content is kept.',
  'You can cancel your subscription at any time; until the end of the paid period your account stays active.',
] as const

const CONTACT_EMAIL = 'abdulrhmanhassanisc@gmail.com'

export const metadata: Metadata = {
  title: 'Refund Policy - MarketOS',
  description: 'MarketOS refund policy for subscriptions.',
}

export default async function RefundPage() {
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
              {t('Refund Policy')}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[var(--color-text-secondary)]">
              {t('Last updated:')} {t('December 5, 2026')}
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          <ul className="list-disc space-y-4 ps-6 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {BULLETS.map((b) => (
              <li key={b}>{t(b)}</li>
            ))}
            <li>
              {t('To request a refund, contact us at')}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-primary)] hover:underline" dir="ltr">
                {CONTACT_EMAIL}
              </a>{' '}
              {t('and we will refund the amount to the original payment method.')}
            </li>
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  )
}
