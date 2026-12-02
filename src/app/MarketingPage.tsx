import { Navbar } from '@/components/marketing/Navbar'
import { Hero, TrustBar, ProductPreview } from '@/components/marketing/Hero'
import { WorkflowComparison } from '@/components/marketing/WorkflowComparison'
import { Pipeline } from '@/components/marketing/Pipeline'
import { Showcase } from '@/components/marketing/Showcase'
import { Features } from '@/components/marketing/Features'
import { ComparisonTable } from '@/components/marketing/ComparisonTable'
import { Testimonials } from '@/components/marketing/Testimonials'
import { Pricing } from '@/components/marketing/Pricing'
import { Download } from '@/components/marketing/Download'
import { Faq } from '@/components/marketing/Faq'
import { FinalCta } from '@/components/marketing/FinalCta'
import { Footer } from '@/components/marketing/Footer'
import type { SubscriptionSettings } from '@/lib/subscription-settings-defaults'

interface MarketingPageProps {
  isLoggedIn?: boolean
  subscriptionSettings?: SubscriptionSettings
  userName?: string
  userEmail?: string
}

/**
 * Public marketing homepage (logged-out `/`).
 * Narrative: value → problem → pipeline → solution tour →
 * benefits → differentiation → trust → pricing → objections → CTA.
 * All sections reuse the design-system tokens (light/dark + RTL aware).
 */
export function MarketingPage({
  isLoggedIn = false,
  subscriptionSettings,
  userName,
  userEmail,
}: MarketingPageProps = {}) {
  return (
    <div className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[60] focus:rounded-[var(--radius-md)] focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <TrustBar />
        <ProductPreview />
        <WorkflowComparison />
        <Pipeline />
        <Showcase />
        <Features />
        <ComparisonTable />
        <Testimonials />
        <Pricing
          isLoggedIn={isLoggedIn}
          subscriptionSettings={subscriptionSettings}
          userName={userName}
          userEmail={userEmail}
        />
        <Download />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
