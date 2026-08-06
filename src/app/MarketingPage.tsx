import { Navbar } from '@/components/marketing/Navbar'
import { Hero, TrustBar } from '@/components/marketing/Hero'
import { WorkflowComparison } from '@/components/marketing/WorkflowComparison'
import { Pipeline } from '@/components/marketing/Pipeline'
import { Features } from '@/components/marketing/Features'
import { Showcase } from '@/components/marketing/Showcase'
import { ComparisonTable } from '@/components/marketing/ComparisonTable'
import { Testimonials } from '@/components/marketing/Testimonials'
import { Pricing } from '@/components/marketing/Pricing'
import { Faq } from '@/components/marketing/Faq'
import { FinalCta } from '@/components/marketing/FinalCta'
import { Footer } from '@/components/marketing/Footer'

export function MarketingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <TrustBar />
        <WorkflowComparison />
        <Pipeline />
        <Features />
        <Showcase />
        <ComparisonTable />
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}