import type { Metadata } from 'next'
import Link from 'next/link'
import { Navbar } from '@/components/marketing/Navbar'
import { Footer } from '@/components/marketing/Footer'
import { getAppUrl } from '@/lib/urls'
import { getServerLang } from '@/lib/i18n/server'
import type { Lang } from '@/lib/i18n/dictionary'
import {
  BRAND_DESCRIPTION,
  BRAND_DISAMBIGUATION,
  BRAND_NAME,
  CHANNEL_PRICE_EGP,
  FREE_PLAN_WORKSPACES,
  PRICING_LINE,
} from '@/lib/brand'
import { aboutGraph, faqItems } from '@/lib/seo/structured-data'

const L = (lang: Lang, ar: string, en: string) => (lang === 'en' ? en : ar)

function resolveLang(value?: string | string[]): Lang | null {
  const v = Array.isArray(value) ? value[0] : value
  return v === 'en' ? 'en' : v === 'ar' ? 'ar' : null
}

function copy(lang: Lang) {
  const ar = lang === 'ar'
  return {
    eyebrow: ar ? 'عن المنصة' : 'About the product',
    title: ar ? 'ما هو MarketOS؟' : 'What is MarketOS?',
    lead: BRAND_DESCRIPTION[lang],
    whatTitle: ar ? 'اللي بتعمله المنصة' : 'What it does',
    what: ar
      ? [
          'مساحة عمل لكل عميل، فيها الخطة والمحتوى والتقويم في مكان واحد.',
          'جدولة ونشر تلقائي على قنوات السوشيال المتصلة، بمواعيد انت اللي بتحددها.',
          'فريق بصلاحيات: كل عضو بيشوف ويعمل اللي يخصه بس، مع موافقات قبل النشر.',
          'معاينة لكل منصة قبل النشر، ومكتبة وسائط وتحليلات للأداء.',
          'روابط مشاركة للعميل يشوف بيها الشغل من غير حساب ولا دخول للمنصة.',
        ]
      : [
          'One workspace per client, with the plan, the content and the calendar in one place.',
          'Scheduling and automatic publishing to connected social channels, at times you set.',
          'A team with permissions: each member sees and does only their part, with approvals before publishing.',
          'A preview for each platform before publishing, plus a media library and performance analytics.',
          'Client share links, so a client can review the work without an account or platform access.',
        ],
    whoTitle: ar ? 'لمين' : "Who it's for",
    who: ar
      ? 'وكالات وفريلانسرز في مصر بيديروا محتوى سوشيال ميديا لأكتر من عميل في نفس الوقت.'
      : 'Agencies and freelancers in Egypt running social media content for more than one client at a time.',
    priceTitle: ar ? 'السعر' : 'Pricing',
    price: PRICING_LINE[lang],
    priceNote: ar
      ? `كل قناة متصلة ليها باس لوحدها بـ ${CHANNEL_PRICE_EGP} جنيه في الشهر، ومفيش رسوم على مساحات العمل الإضافية في الخطة المجانية (${FREE_PLAN_WORKSPACES} مساحات).`
      : `Each connected channel has its own pass at EGP ${CHANNEL_PRICE_EGP} per month. There is no charge for extra workspaces beyond the ${FREE_PLAN_WORKSPACES} in the free plan.`,
    notTitle: ar ? 'مش نفس المنتج اللي بنفس الاسم' : 'Not the same as the other products with this name',
    notBody: BRAND_DISAMBIGUATION[lang],
    notMore: ar
      ? 'MarketOS بيتبني وبيتشغل من مصر، والمنتج موجود بس على marktos.online. أي منتج أو نظام تشغيل تاني اسمه MarketOS مالوش علاقة بينا.'
      : 'MarketOS is built and operated from Egypt, and the product exists only at marktos.online. Any other product or operating system called MarketOS is unrelated to us.',
    faqTitle: ar ? 'أسئلة شائعة' : 'Frequently asked questions',
    cta: ar ? 'ابدأ مجانًا' : 'Start free',
    otherLang: ar ? 'English' : 'العربية',
    otherLangHref: ar ? '/what-is-marketos?lang=en' : '/what-is-marketos',
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ lang?: string | string[] }>
}): Promise<Metadata> {
  const params = searchParams ? await searchParams : undefined
  const lang = resolveLang(params?.lang) ?? (await getServerLang())
  const base = getAppUrl()
  const url = lang === 'en' ? `${base}/what-is-marketos?lang=en` : `${base}/what-is-marketos`
  const title = lang === 'en' ? 'What is MarketOS?' : 'ما هو MarketOS؟'
  const description = BRAND_DESCRIPTION[lang]

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        ar: `${base}/what-is-marketos`,
        en: `${base}/what-is-marketos?lang=en`,
        'x-default': `${base}/what-is-marketos`,
      },
    },
    openGraph: {
      title: `${title} | ${BRAND_NAME}`,
      description,
      url,
      siteName: BRAND_NAME,
      type: 'article',
      locale: lang === 'en' ? 'en_US' : 'ar_EG',
      images: [{ url: '/opengraph.png', width: 1200, height: 630, alt: `${BRAND_NAME} — ${title}` }],
    },
    twitter: { card: 'summary_large_image', title: `${title} | ${BRAND_NAME}`, description, images: '/opengraph.png' },
  }
}

export default async function WhatIsMarketosPage({
  searchParams,
}: {
  searchParams?: Promise<{ lang?: string | string[] }>
}) {
  const params = searchParams ? await searchParams : undefined
  const lang = resolveLang(params?.lang) ?? (await getServerLang())
  const c = copy(lang)
  const faqs = faqItems(lang)
  const graph = aboutGraph(getAppUrl(), lang)

  return (
    <div className="min-h-screen" dir={lang === 'en' ? 'ltr' : 'rtl'} lang={lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)/4_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)/4_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_0%,black,transparent)]" />
          <div className="relative mx-auto max-w-3xl px-4 pb-14 pt-20 sm:px-6 sm:pt-24">
            <div className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-4 py-1.5 text-xs font-medium text-[var(--color-primary)]">
                {c.eyebrow}
              </span>
              <Link
                href={c.otherLangHref}
                className="text-xs font-medium text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-primary)] hover:underline"
              >
                {c.otherLang}
              </Link>
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight text-[var(--color-text-primary)] sm:text-5xl">
              {c.title}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[var(--color-text-secondary)]">{c.lead}</p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-6 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{c.whatTitle}</h2>
          <ul className="mt-4 list-disc space-y-2.5 ps-5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {c.what.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2 className="mt-12 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{c.whoTitle}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{c.who}</p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{c.priceTitle}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{c.price}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-muted)]">{c.priceNote}</p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{c.notTitle}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{c.notBody}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-muted)]">{c.notMore}</p>

          <h2 className="mt-12 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{c.faqTitle}</h2>
          <div className="mt-4 space-y-6">
            {faqs.map((item) => (
              <div key={item.question}>
                <h3 className="text-[15px] font-semibold text-[var(--color-text-primary)]">{item.question}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{item.answer}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-3 border-t border-[var(--color-border)] pt-8">
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              {c.cta}
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] px-5 py-3 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-primary)]"
            >
              {L(lang, 'تسجيل الدخول', 'Log in')}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
